"""Browser sign-in. Provider credentials and provider access tokens stay on the server."""
import json
import os
from pathlib import Path
import secrets
import time
from typing import Literal
from urllib.parse import urlencode

import bcrypt
import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from jose import JWTError, jwt
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import ALGORITHM, SECRET_KEY, create_access_token, get_current_user
from app.database import get_db
from app.models import SocialIdentity, User

router = APIRouter(prefix="/auth/social", tags=["Authentication"])
Provider = Literal["google", "github"]
PROVIDERS = {
    "google": ("https://accounts.google.com/o/oauth2/v2/auth",
               "https://oauth2.googleapis.com/token", "openid email profile"),
    "github": ("https://github.com/login/oauth/authorize",
               "https://github.com/login/oauth/access_token", "read:user user:email"),
}
NO_STORE = {"Cache-Control": "no-store"}


LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}
LOCAL_CALLBACKS = {
    f"http://{host}:5500/{folder}social-callback.html"
    for host in ("localhost", "127.0.0.1") for folder in ("", "frontend/")
}


def settings(provider, request, callback):
    local = (request.client is not None and request.client.host in LOCAL_HOSTS
             and request.url.hostname in LOCAL_HOSTS)
    redirect = os.getenv("SOCIAL_REDIRECT_URI", "https://specpilot.com/social-callback.html")
    if local and callback in LOCAL_CALLBACKS:
        redirect = callback
    elif callback and callback != redirect:
        raise HTTPException(400, "This sign-in address is not configured on the server.")
    prefix = provider.upper()
    client_id = os.getenv(prefix + "_CLIENT_ID")
    secret = os.getenv(prefix + "_CLIENT_SECRET")
    if local and provider == "google" and not (client_id and secret):
        # Never place a client secret inside the directory served on port 5500.
        path = Path.home() / ".config" / "specpilot" / "google-client.json"
        try:
            client = json.loads(path.read_text())["web"]
            client_id = client["client_id"]
            secret = client["client_secret"]
            registered = [uri for uri in client.get("redirect_uris", []) if uri in LOCAL_CALLBACKS]
            if registered and redirect not in registered:
                redirect = registered[0]
        except (OSError, ValueError, TypeError, KeyError):
            raise HTTPException(503, "Google sign-in needs a Google OAuth Web client. "
                                "Save its JSON as ~/.config/specpilot/google-client.json.")
    if not client_id or not secret:
        raise HTTPException(503, "This sign-in provider has not been configured yet.")
    return {
        "client_id": client_id,
        "client_secret": secret,
        "redirect_uri": redirect,
    }


class Start(BaseModel):
    redirect_uri: str | None = None
    state: str = Field(pattern=r"^[A-Za-z0-9_-]{43}$")
    challenge: str = Field(pattern=r"^[A-Za-z0-9_-]{43}$")


@router.post("/{provider}/start")
def start(provider: Provider, body: Start, request: Request):
    config = settings(provider, request, body.redirect_uri)
    authorize, _, scope = PROVIDERS[provider]
    query = urlencode({
        "client_id": config["client_id"], "redirect_uri": config["redirect_uri"],
        "response_type": "code", "scope": scope, "state": body.state,
        "code_challenge_method": "S256", "code_challenge": body.challenge,
    })
    return {"url": authorize + "?" + query}


class Exchange(BaseModel):
    redirect_uri: str | None = None
    code: str = Field(min_length=1, max_length=2048)
    verifier: str = Field(pattern=r"^[A-Za-z0-9_-]{43}$")


def provider_profile(provider, body, request):
    config = settings(provider, request, body.redirect_uri)
    try:
        with httpx.Client(timeout=15, headers={"Accept": "application/json"}) as client:
            response = client.post(PROVIDERS[provider][1], data={
                **config, "code": body.code, "code_verifier": body.verifier,
                "grant_type": "authorization_code",
            })
            response.raise_for_status()
            token = response.json().get("access_token")
            if not token:
                raise HTTPException(401, "Authorization expired. Start sign-in again.")
            client.headers["Authorization"] = "Bearer " + token
            if provider == "google":
                profile = client.get("https://openidconnect.googleapis.com/v1/userinfo").raise_for_status().json()
                subject = profile["sub"]
                email = profile.get("email") if profile.get("email_verified") is True else None
            else:
                profile = client.get("https://api.github.com/user").raise_for_status().json()
                subject = profile["id"]
                emails = client.get("https://api.github.com/user/emails").raise_for_status().json()
                email = next((e["email"] for e in emails if e.get("primary") and e.get("verified")), None)
    except (httpx.HTTPError, KeyError, ValueError, TypeError, AttributeError) as exc:
        raise HTTPException(502, "Could not verify your account. Please sign in again.") from exc
    if not subject or not email or len(email) > 150:
        raise HTTPException(403, "A verified primary email is required for sign-in.")
    name = profile.get("name") or profile.get("login") or email.split("@")[0]
    email = email.strip().lower()
    # Google verifies ownership of Gmail and hosted Workspace addresses.
    # A Google account using a third-party mailbox may have verified it long ago.
    google_hosted = provider == "google" and (
        email.endswith("@gmail.com") or bool(profile.get("hd"))
    )
    return str(subject), email, name[:100], google_hosted


def commit_identity(db, user, provider, subject):
    try:
        db.flush()
        db.add(SocialIdentity(provider=provider, subject=subject, user_id=user.id))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Account changed. Please sign in again.")


@router.post("/{provider}/exchange")
def exchange(provider: Provider, body: Exchange, request: Request, db: Session = Depends(get_db)):
    subject, email, name, google_hosted = provider_profile(provider, body, request)
    identity = db.get(SocialIdentity, (provider, subject))
    if identity:
        user = db.get(User, identity.user_id)
        if not user:
            raise HTTPException(403, "Account unavailable.")
    else:
        user = db.query(User).filter_by(email=email).first()
        if user is None:
            password = bcrypt.hashpw(secrets.token_bytes(32), bcrypt.gensalt()).decode()
            user = User(email=email, name=name, password_hash=password)
            db.add(user)
        elif not google_hosted or db.query(SocialIdentity).filter_by(
            user_id=user.id, provider=provider
        ).first():
            # A different Google subject must not inherit a reassigned mailbox's workspace.
            proof = jwt.encode({
                "aud": "social-link", "provider": provider, "identity": subject,
                "email": email, "exp": int(time.time()) + 600,
            }, SECRET_KEY, algorithm=ALGORITHM)
            return JSONResponse({"link": proof, "email": email}, headers=NO_STORE)
        commit_identity(db, user, provider, subject)
    return JSONResponse({
        "access_token": create_access_token(user.id), "token_type": "bearer",
        "user_id": user.id, "user": {"id": user.id, "name": user.name, "email": user.email},
    }, headers=NO_STORE)


class Link(BaseModel):
    proof: str


@router.post("/link")
def link(body: Link, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        claim = jwt.decode(body.proof, SECRET_KEY, algorithms=[ALGORITHM], audience="social-link",
                           options={"require_aud": True, "require_exp": True})
    except JWTError:
        raise HTTPException(401, "Link expired. Start sign-in again.")
    if claim["email"] != user.email:
        raise HTTPException(403, "Sign in with the matching SpecPilot account.")
    commit_identity(db, user, claim["provider"], claim["identity"])
    return {"linked": True}
