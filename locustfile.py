import os
from itertools import count

from locust import HttpUser, task, between
from locust.exception import StopUser


_user_counter = count(1)
TOTAL_TEST_USERS = 50


class JobTrackerUser(HttpUser):
    wait_time = between(1, 3)

    def on_start(self):
        user_number = next(_user_counter)

        if user_number > TOTAL_TEST_USERS:
            print("Only 50 dedicated Locust accounts are available.")
            raise StopUser()

        email = (
            f"locust_user_{user_number:02d}"
            "@loadtest.example.test"
        )
        password = os.getenv("LOCUST_PASSWORD")

        if not password:
            print("Set LOCUST_PASSWORD first.")
            raise StopUser()

        response = self.client.post(
            "/api/auth/login",
            json={
                "email": email,
                "password": password,
            },
            name="/api/auth/login",
        )

        if response.status_code != 200:
            print(
                f"Login failed for test user {user_number}: "
                f"{response.status_code}"
            )
            raise StopUser()

        token = response.json().get("access_token")

        if not token:
            print("Access token missing from login response.")
            raise StopUser()

        self.client.headers.update({
            "Authorization": f"Bearer {token}"
        })

    @task(5)
    def health_check(self):
        self.client.get("/api/health")

    @task(4)
    def list_applications(self):
        self.client.get(
            "/applications?page=1&per_page=10"
        )

    @task(3)
    def application_stats(self):
        self.client.get("/applications/stats")

    @task(3)
    def analytics(self):
        self.client.get("/api/analytics")

    @task(2)
    def applications_v1(self):
        self.client.get(
            "/api/v1/applications?page=1&per_page=10"
        )

    @task(2)
    def applications_v2(self):
        self.client.get(
            "/api/v2/applications?page=1&per_page=10&format=summary"
        )
