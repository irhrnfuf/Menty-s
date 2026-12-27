from locust import HttpUser, task, between


class MentyPortalUser(HttpUser):
    """
    Simulates realistic Menty Academic Portal traffic across Student, Mentor & Dean views.
    Each virtual user waits 1–3 seconds between requests (realistic human think-time).
    """

    wait_time = between(1, 3)

    @task(4)
    def load_health(self):
        self.client.get("/api/health", name="GET /api/health")

    @task(3)
    def load_app_shell(self):
        self.client.get("/", name="GET / (SPA shell)")

    @task(2)
    def load_students(self):
        with self.client.get("/api/students", name="GET /api/students", catch_response=True) as res:
            if res.status_code in (200, 401, 429):
                res.success()

    @task(1)
    def load_meetings(self):
        with self.client.get("/api/meetings", name="GET /api/meetings", catch_response=True) as res:
            if res.status_code in (200, 401, 429):
                res.success()
