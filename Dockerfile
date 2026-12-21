FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements-prod.txt .
COPY .docker-wheelhouse/ /wheelhouse/

RUN pip install --no-index --find-links=/wheelhouse --no-cache-dir -r requirements-prod.txt \
    && rm -rf /wheelhouse

COPY . .

RUN mkdir -p /app/uploads /home/appuser \
    && printf 'appuser:x:1000:1000:Application user:/home/appuser:/usr/sbin/nologin\n' >> /etc/passwd \
    && printf 'appuser:x:1000:\n' >> /etc/group \
    && chown -R 1000:1000 /app /home/appuser

USER appuser

EXPOSE 5000

CMD ["gunicorn", "--worker-class", "gthread", "--workers", "2", "--threads", "4", "--timeout", "60", "--bind", "0.0.0.0:5000", "app:app"]
