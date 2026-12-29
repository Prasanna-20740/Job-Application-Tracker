import hashlib
import hmac
import ipaddress
import json
import logging
import os
import socket
from datetime import datetime, timedelta
from urllib.parse import urlparse

import requests


logger = logging.getLogger(__name__)

MAX_WEBHOOK_RETRIES = 3
WEBHOOK_TIMEOUT = 5
BLOCKED_METADATA_HOSTS = {
    "metadata.google.internal",
    "metadata.azure.com",
    "metadata",
}


def _is_forbidden_ip(ip_obj):
    """Return True if an IPv4/IPv6 address must be blocked for outbound webhooks."""
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_unspecified
        or ip_obj.is_multicast
        or ip_obj.is_reserved
    )


def validate_outbound_webhook_url(url, resolve_dns=True):
    """Validate an outbound webhook URL against SSRF targets (IPv4 & IPv6)."""
    if not isinstance(url, str) or not url.strip():
        raise ValueError("Webhook URL must be a non-empty string")

    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https"):
        raise ValueError("Webhook URL must use http or https scheme")

    hostname = (parsed.hostname or "").strip().lower().rstrip(".")
    if not hostname:
        raise ValueError("Webhook URL must include a valid hostname")

    if hostname in BLOCKED_METADATA_HOSTS or hostname == "localhost":
        raise ValueError("Webhook URL destination is not allowed")

    try:
        ip_literal = ipaddress.ip_address(hostname)
    except ValueError:
        ip_literal = None

    if ip_literal is not None:
        if _is_forbidden_ip(ip_literal):
            raise ValueError("Webhook URL IP address is not allowed")
        return url.strip()

    if resolve_dns:
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        try:
            addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
        except socket.gaierror as exc:
            raise ValueError("Webhook URL hostname could not be resolved") from exc

        resolved_ips = {entry[4][0] for entry in addr_info if entry and entry[4]}
        if not resolved_ips:
            raise ValueError("Webhook URL hostname did not resolve to any address")

        for raw_ip in resolved_ips:
            ip_obj = ipaddress.ip_address(raw_ip)
            if _is_forbidden_ip(ip_obj):
                raise ValueError("Webhook URL resolves to a disallowed IP address")

    return url.strip()


def generate_webhook_signature(payload, secret):
    """Generate HMAC-SHA256 signature for webhook payload."""

    body = json.dumps(
        payload,
        separators=(",", ":"),
        sort_keys=True
    ).encode("utf-8")

    signature = hmac.new(
        secret.encode("utf-8"),
        body,
        hashlib.sha256
    ).hexdigest()

    return body, f"sha256={signature}"


def verify_webhook_signature(payload_body, signature, secret):
    """Verify an incoming webhook HMAC signature."""

    if not isinstance(signature, str):
        return False

    expected_signature = hmac.new(
        secret.encode("utf-8"),
        payload_body,
        hashlib.sha256
    ).hexdigest()

    expected_header = f"sha256={expected_signature}"

    return hmac.compare_digest(expected_header, signature)


def queue_application_status_change(
    db,
    WebhookDelivery,
    application,
    old_status,
    new_status
):
    """Queue outbound webhook and per-user Slack notification."""

    if old_status == new_status:
        return 0

    payload = {
        "event": "application.status_changed",
        "application": {
            "id": application.id,
            "company": application.company,
            "role": application.role,
            "old_status": old_status.value,
            "new_status": new_status.value
        },
        "created_at": datetime.utcnow().isoformat()
    }

    deliveries_created = 0

    # Queue general outbound webhook.
    webhook_url = os.getenv("WEBHOOK_URL")

    if webhook_url:
        delivery = WebhookDelivery(
            event_type="application.status_changed",
            payload=payload,
            target_url=webhook_url,
            status="PENDING",
            attempt_count=0
        )

        db.session.add(delivery)
        deliveries_created += 1

    # Queue Slack notification using the application owner's
    # encrypted, per-user webhook URL.
    if new_status.value == "OFFER":

        user = application.user if application.user_id else None

        encrypted_slack_url = (
            user.slack_webhook_encrypted
            if user else None
        )

        if encrypted_slack_url:
            slack_payload = {
                "text": (
                    ":tada: Job Offer Received!\n"
                    f"Company: {application.company}\n"
                    f"Role: {application.role}\n"
                    f"Status: {new_status.value}"
                )
            }

            slack_delivery = WebhookDelivery(
                event_type="slack.offer_notification",
                payload=slack_payload,
                target_url=encrypted_slack_url,
                status="PENDING",
                attempt_count=0
            )

            db.session.add(slack_delivery)
            deliveries_created += 1

            logger.info(
                "Slack offer notification queued for application ID %s",
                application.id
            )

    return deliveries_created


def deliver_pending_webhooks():
    """
    Process pending webhook deliveries.

    Initial attempt + maximum 3 retries = 4 attempts.
    Must run inside Flask application context.
    """

    from app import db, WebhookDelivery, decrypt_webhook_url

    now = datetime.utcnow()

    deliveries = WebhookDelivery.query.filter(
        WebhookDelivery.status == "PENDING",
        db.or_(
            WebhookDelivery.next_retry_at.is_(None),
            WebhookDelivery.next_retry_at <= now
        ),
        WebhookDelivery.attempt_count < MAX_WEBHOOK_RETRIES + 1
    ).order_by(
        WebhookDelivery.created_at.asc()
    ).limit(50).all()

    for delivery in deliveries:

        delivery_id = delivery.id
        event_type = delivery.event_type
        is_slack = event_type == "slack.offer_notification"

        try:
            delivery.attempt_count += 1
            delivery.status = "PROCESSING"

            db.session.commit()

            headers = {
                "Content-Type": "application/json"
            }

            body = json.dumps(
                delivery.payload,
                separators=(",", ":"),
                sort_keys=True
            ).encode("utf-8")

            if is_slack:
                # Decrypt only immediately before sending.
                target_url = decrypt_webhook_url(
                    delivery.target_url
                )
            else:
                target_url = delivery.target_url

                secret = os.getenv("WEBHOOK_SECRET")

                if not secret:
                    raise ValueError(
                        "WEBHOOK_SECRET is not configured"
                    )

                body, signature = generate_webhook_signature(
                    delivery.payload,
                    secret
                )

                headers["X-Webhook-Signature"] = signature

            validate_outbound_webhook_url(target_url)

            response = requests.post(
                target_url,
                data=body,
                headers=headers,
                timeout=WEBHOOK_TIMEOUT,
                allow_redirects=False
            )

            response.raise_for_status()

            delivery.status = "DELIVERED"
            delivery.delivered_at = datetime.utcnow()
            delivery.next_retry_at = None
            delivery.last_error = None

            db.session.commit()

            logger.info(
                "Webhook delivery successful: ID %s, event %s",
                delivery_id,
                event_type
            )

        except Exception as error:

            db.session.rollback()

            delivery = db.session.get(
                WebhookDelivery,
                delivery_id
            )

            if delivery is None:
                logger.error(
                    "Webhook delivery record not found: ID %s",
                    delivery_id
                )
                continue

            # Never persist request exception text for Slack:
            # it may contain the secret webhook URL.
            if is_slack:
                delivery.last_error = (
                    f"Slack delivery failed: {type(error).__name__}"
                )
            else:
                delivery.last_error = (
                    f"{type(error).__name__}: {str(error)}"
                )[:1000]

            if delivery.attempt_count <= MAX_WEBHOOK_RETRIES:

                retry_delay = 2 ** delivery.attempt_count

                delivery.status = "PENDING"
                delivery.next_retry_at = (
                    datetime.utcnow()
                    + timedelta(seconds=retry_delay)
                )

            else:
                delivery.status = "FAILED"
                delivery.next_retry_at = None

            db.session.commit()

            logger.warning(
                "Webhook delivery failed: ID %s, attempt %s, status %s",
                delivery_id,
                delivery.attempt_count,
                delivery.status
            )
