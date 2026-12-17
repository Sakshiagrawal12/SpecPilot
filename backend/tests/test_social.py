"""Run from repository root with PYTHONPATH=backend python -m unittest discover -s backend/tests."""
import os
import unittest
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

os.environ.setdefault("JWT_SECRET_KEY", "test-only-social-auth-secret-not-for-production")
from app.database import Base, get_db
from app.models import SocialIdentity, User
from app.routers import social


class SocialTest(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
        Base.metadata.create_all(engine, tables=[User.__table__, SocialIdentity.__table__])
        self.db = Session(engine)
        self.addCleanup(engine.dispose)
        self.addCleanup(self.db.close)
        app = FastAPI()
        app.include_router(social.router)
        app.dependency_overrides[get_db] = lambda: self.db
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        config = patch.dict(os.environ, GOOGLE_CLIENT_ID="google-test", GOOGLE_CLIENT_SECRET="secret-one",
                            GITHUB_CLIENT_ID="github-test", GITHUB_CLIENT_SECRET="secret-two")
        config.start()
        self.addCleanup(config.stop)
        self.email = "test@example.org"
        self.verified = True
        self.subject = "google1"
        self.hosted_domain = None

    def provider(self, request):
        if request.method == "POST":
            self.assertIn(b"code_verifier=" + b"v" * 43, request.content)
            return httpx.Response(200, json={"access_token": "provider-token"})
        self.assertEqual(request.headers["authorization"], "Bearer provider-token")
        if request.url.path == "/v1/userinfo":
            return httpx.Response(200, json={
                "sub": self.subject, "email": self.email, "email_verified": self.verified,
                "hd": self.hosted_domain,
            })
        if request.url.path == "/user/emails":
            return httpx.Response(200, json=[{"primary": True, "verified": self.verified, "email": self.email}])
        self.assertEqual(request.url.path, "/user")
        return httpx.Response(200, json={"id": 42, "login": "octocat"})

    def exchange(self, provider):
        client = httpx.Client(transport=httpx.MockTransport(self.provider))
        with patch.object(social.httpx, "Client", return_value=client):
            return self.client.post(f"/auth/social/{provider}/exchange", json={"code": "example", "verifier": "v"*43})

    def test_start(self):
        for provider in ["google", "github"]:
            result = self.client.post(f"/auth/social/{provider}/start", json={"state": "s"*43, "challenge": "c"*43})
            url = result.json()["url"]
            self.assertNotIn("secret", url)
            query = parse_qs(urlsplit(url).query)
            self.assertEqual(query["code_challenge_method"], ["S256"])
            self.assertEqual(query["state"], ["s"*43])
        with patch.dict(os.environ, GOOGLE_CLIENT_SECRET=""):
            self.assertEqual(self.client.post("/auth/social/google/start",
                             json={"state": "s"*43, "challenge": "c"*43}).status_code, 503)

    def test_local_callback_and_client_file(self):
        callback = "http://localhost:5500/frontend/social-callback.html"
        body = {"state": "s"*43, "challenge": "c"*43, "redirect_uri": callback}
        url = "/auth/social/google/start"
        self.assertEqual(self.client.post(url, json=body).status_code, 400)
        with TestClient(self.client.app, base_url="http://127.0.0.1:8000",
                        client=("127.0.0.1", 1234)) as local:
            with patch.dict(os.environ, GOOGLE_CLIENT_SECRET=""), patch.object(
                social.Path, "read_text", return_value=social.json.dumps({"web": {
                    "client_id": "dev", "client_secret": "private", "redirect_uris": [callback]
                }})
            ):
                body["redirect_uri"] = "http://127.0.0.1:5500/social-callback.html"
                result = local.post(url, json=body).json()["url"]
                self.assertNotIn("private", result)
                self.assertEqual(parse_qs(urlsplit(result).query)["redirect_uri"], [callback])
            body["redirect_uri"] = "https://example.org/social-callback.html"
            self.assertEqual(local.post(url, json=body).status_code, 400)

    def test_verified_accounts_only(self):
        self.verified = False
        for provider in ["google", "github"]:
            self.assertEqual(self.exchange(provider).status_code, 403)
        self.assertEqual(self.db.query(User).count(), 0)

    def test_new_google_user_goes_straight_to_dashboard_session(self):
        data = self.exchange("google").json()
        self.assertIn("access_token", data)
        self.assertEqual(data["user"]["email"], self.email)
        self.assertEqual(self.exchange("google").json()["user"], data["user"])
        self.assertEqual(self.db.query(User).count(), 1)

    def test_google_hosted_email_reuses_existing_account(self):
        for email, domain in [("person@gmail.com", None), ("staff@example.org", "example.org")]:
            self.email, self.hosted_domain = email, domain
            self.subject = "original-" + email
            user = User(name="Owner", email=email, password_hash="unused")
            self.db.add(user)
            self.db.commit()
            data = self.exchange("google").json()
            self.assertIn("access_token", data)
            self.assertEqual(data["user"]["id"], user.id)
            self.subject = "replacement-" + email
            self.assertNotIn("access_token", self.exchange("google").json())
        self.assertEqual(self.db.query(User).count(), 2)

    def test_identity_and_linking(self):
        first = self.exchange("github").json()
        self.assertIn("access_token", first)
        self.assertNotIn("provider-token", str(first))
        self.assertEqual(self.exchange("github").json()["user"], first["user"])
        pending = self.exchange("google").json()
        self.assertNotIn("access_token", pending)
        proof = {"proof": pending["link"]}
        url = "/auth/social/link"
        self.assertEqual(self.client.post(url, json=proof, headers={
            "Authorization": "Bearer " + pending["link"]}).status_code, 401)
        auth = {"Authorization": "Bearer " + first["access_token"]}
        self.assertEqual(self.client.post(url, json={"proof": first["access_token"]}, headers=auth).status_code, 401)
        self.assertEqual(self.client.post(url, json=proof, headers=auth).status_code, 200)
        self.email = "updated@example.org"
        self.assertEqual(self.exchange("google").json()["user"], first["user"])
        self.assertEqual(self.db.query(User).count(), 1)
