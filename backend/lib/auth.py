"""Password hashing, JWT cookie sessions and role guards (server-side protection for every route)."""
import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, Response

from lib.db import db

COOKIE = "mpt_session"
ADMIN_ROLES = {"SUPER_ADMIN", "ADMIN"}


def _secret() -> str:
    return os.environ["JWT_SECRET"]


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode()[:72], bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str | None) -> bool:
    if not hashed:
        return False
    try:
        return bcrypt.checkpw(pw.encode()[:72], hashed.encode())
    except ValueError:
        return False


def set_session(resp: Response, user_id: str) -> None:
    days = int(os.environ.get("SESSION_DAYS", "14"))
    token = jwt.encode(
        {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=days)}, _secret(), algorithm="HS256"
    )
    resp.set_cookie(
        COOKIE, token, httponly=True, samesite="lax", max_age=days * 86400, path="/",
        secure=os.environ.get("COOKIE_SECURE", "true").lower() == "true",
    )


def clear_session(resp: Response) -> None:
    resp.delete_cookie(COOKIE, path="/")


def aware(dt):
    """Motor returns naive UTC datetimes; normalise before comparing."""
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def effective_status(u: dict) -> str:
    """Subscription status computed at read time, so expiry needs no cron to take effect."""
    st = u.get("subscription_status", "none")
    if u.get("role") in ADMIN_ROLES:
        return "lifetime"
    if st == "active":
        exp = aware(u.get("expires_at"))
        if exp and exp < datetime.now(timezone.utc):
            return "expired"
    return st


def is_member(u: dict) -> bool:
    if u.get("disabled"):
        return False
    if u.get("role") in ADMIN_ROLES:
        return True
    return effective_status(u) in ("active", "lifetime")


async def optional_user(request: Request) -> dict | None:
    token = request.cookies.get(COOKIE)
    if not token:
        return None
    try:
        payload = jwt.decode(token, _secret(), algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    u = await db.users.find_one({"id": payload.get("sub")}, {"_id": 0})
    if not u or u.get("disabled"):
        return None
    return u


async def current_user(u: dict | None = Depends(optional_user)) -> dict:
    if not u:
        raise HTTPException(401, "Silakan login terlebih dahulu")
    return u


async def _maintenance_on() -> bool:
    s = await db.settings.find_one({"id": "main"}, {"_id": 0, "maintenance": 1})
    return bool(s and (s.get("maintenance") or {}).get("enabled"))


async def active_user(u: dict = Depends(current_user)) -> dict:
    """Logged-in user, blocked while maintenance mode is on (admins pass)."""
    if u.get("role") not in ADMIN_ROLES and await _maintenance_on():
        raise HTTPException(503, "Website sedang dalam mode maintenance")
    return u


async def member_user(u: dict = Depends(active_user)) -> dict:
    if not is_member(u):
        raise HTTPException(403, "Fitur khusus member. Upgrade paket untuk membuka akses.")
    return u


async def admin_user(u: dict = Depends(current_user)) -> dict:
    if u.get("role") not in ADMIN_ROLES:
        raise HTTPException(403, "Khusus admin")
    return u


async def super_admin_user(u: dict = Depends(current_user)) -> dict:
    if u.get("role") != "SUPER_ADMIN":
        raise HTTPException(403, "Khusus Super Admin")
    return u
