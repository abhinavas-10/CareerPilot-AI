from collections import OrderedDict, deque
from datetime import UTC, datetime, timedelta
from threading import Lock
from time import monotonic
from typing import Annotated
from uuid import UUID

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .database import DB, settings
from .models import User
from .schemas import Login, Profile, Register

router = APIRouter(prefix="/auth")
hasher = PasswordHasher()
dummy_hash = hasher.hash("unusable verification reference")
COOKIE = "cp_session"
MAX_AGE = 8 * 60 * 60
buckets = OrderedDict()
lock = Lock()


def limit(key: str, maximum: int, window: int = 60):
    now = monotonic()
    with lock:
        hits = buckets.setdefault(key, deque())
        buckets.move_to_end(key)
        if len(buckets) > 10000:
            buckets.popitem(last=False)
        while hits and hits[0] <= now - window:
            hits.popleft()
        if len(hits) >= maximum:
            raise HTTPException(
                429,
                "Too many requests. Please try again later.",
                headers={"Retry-After": str(window)},
            )
        hits.append(now)


def issue(user: User, response: Response):
    now = datetime.now(UTC)
    token = jwt.encode(
        {
            "sub": str(user.id),
            "v": user.version,
            "iat": now,
            "exp": now + timedelta(seconds=MAX_AGE),
            "aud": "careerpilot",
        },
        settings.jwt_secret.get_secret_value(),
        algorithm="HS256",
    )
    response.set_cookie(
        COOKIE,
        token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="strict",
        max_age=MAX_AGE,
        path="/api",
    )
    return user


def authenticated(request: Request, db: DB):
    try:
        claims = jwt.decode(
            request.cookies.get(COOKIE, ""),
            settings.jwt_secret.get_secret_value(),
            algorithms=["HS256"],
            audience="careerpilot",
            options={"require": ["exp", "iat", "sub", "v"]},
        )
        user = db.get(User, UUID(claims["sub"]))
        if user and claims["v"] == user.version:
            return user
    except (jwt.InvalidTokenError, ValueError, TypeError):
        pass
    raise HTTPException(401, "Sign in to access your workspace.")


Current = Annotated[User, Depends(authenticated)]


def throttle(request: Request):
    limit("auth:" + (request.client.host if request.client else "unknown"), 20)


@router.post(
    "/register",
    status_code=201,
    response_model=Profile,
    dependencies=[Depends(throttle)],
)
def register(data: Register, response: Response, db: DB):
    user = User(
        name=data.name,
        email=data.email.lower(),
        password_hash=hasher.hash(data.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Unable to register this address. Try signing in.")
    return issue(user, response)


@router.post("/login", response_model=Profile, dependencies=[Depends(throttle)])
def login(data: Login, response: Response, db: DB):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    try:
        valid = hasher.verify(user.password_hash if user else dummy_hash, data.password)
    except VerificationError:
        valid = False
    if not valid or not user:
        raise HTTPException(401, "Incorrect email or password.")
    return issue(user, response)


@router.post("/logout", status_code=204)
def logout(user: Current, response: Response, db: DB):
    user.version += 1
    db.commit()
    response.delete_cookie(
        COOKIE,
        path="/api",
        secure=settings.cookie_secure,
        httponly=True,
        samesite="strict",
    )


@router.delete("/account", status_code=204)
def delete_account(user: Current, response: Response, db: DB):
    db.delete(user)
    db.commit()
    response.delete_cookie(
        COOKIE,
        path="/api",
        secure=settings.cookie_secure,
        httponly=True,
        samesite="strict",
    )
