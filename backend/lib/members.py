"""Membership domain logic shared by routers: tiers, member IDs, activation, points."""
from datetime import datetime, timedelta, timezone

from pymongo import ReturnDocument

from lib.auth import ADMIN_ROLES, aware, effective_status, is_member
from lib.db import db
from models.schemas import Me, MemberRow

TIERS = [(3001, "Legendary Mentor"), (1501, "Commander"), (501, "Elite Warrior"), (0, "Recruit")]
FOUNDING = "Founding Member"


def tier_for(points: int) -> str:
    return next(name for floor, name in TIERS if points >= floor)


def now() -> datetime:
    return datetime.now(timezone.utc)


def add_months(dt: datetime, months: int) -> datetime:
    m = dt.month - 1 + months
    y, m = dt.year + m // 12, m % 12 + 1
    days = [31, 29 if y % 4 == 0 and (y % 100 or y % 400 == 0) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
    return dt.replace(year=y, month=m, day=min(dt.day, days))


def to_me(u: dict) -> Me:
    return Me(
        id=u["id"], email=u["email"], name=u["name"], role=u.get("role", "PENDING"),
        subscription_status=effective_status(u), plan_id=u.get("plan_id"),
        started_at=aware(u.get("started_at")), expires_at=aware(u.get("expires_at")),
        member_id=u.get("member_id"), badges=u.get("badges", []), points=u.get("points", 0),
        tier=tier_for(u.get("points", 0)), avatar=u.get("avatar", "senang"), has_photo=bool(u.get("photo_path")),
        whatsapp=u.get("whatsapp"), telegram_linked=bool(u.get("telegram_chat_id")),
        is_member=is_member(u), is_admin=u.get("role") in ADMIN_ROLES, created_at=aware(u.get("created_at")),
    )


def to_row(u: dict) -> MemberRow:
    return MemberRow(
        id=u["id"], name=u["name"], email=u["email"], whatsapp=u.get("whatsapp"), role=u.get("role", "PENDING"),
        subscription_status=effective_status(u), plan_id=u.get("plan_id"), started_at=aware(u.get("started_at")),
        expires_at=aware(u.get("expires_at")), member_id=u.get("member_id"), badges=u.get("badges", []),
        points=u.get("points", 0), disabled=bool(u.get("disabled")), invite_pending=bool(u.get("invite_token")),
        created_at=aware(u.get("created_at")),
    )


async def _next(name: str) -> int:
    doc = await db.counters.find_one_and_update(
        {"id": name}, {"$inc": {"seq": 1}}, upsert=True, return_document=ReturnDocument.AFTER
    )
    return doc["seq"]


async def ensure_member_id(u: dict) -> str:
    if u.get("member_id"):
        return u["member_id"]
    role = u.get("role")
    if role == "SUPER_ADMIN":
        mid = f"MPT-F-{await _next('founder'):03d}"
    elif role == "ADMIN":
        mid = f"MPT-M-{await _next('mentor'):03d}"
    else:
        yy = now().strftime("%y")
        mid = f"MPT-{yy}-{await _next('member-' + yy):04d}"
    await db.users.update_one({"id": u["id"]}, {"$set": {"member_id": mid}})
    u["member_id"] = mid
    return mid


async def activate(u: dict, plan: dict) -> dict:
    """Apply a paid/granted plan: extends from current expiry when still active, auto-builds the card ID."""
    months = plan.get("months")
    if effective_status(u) == "lifetime":
        await ensure_member_id(u)
        return u  # lifetime never changes plan or dates (protects legacy/founding members)
    update: dict = {"plan_id": plan["id"], "reminder_sent_for": None}
    if u.get("role") not in ADMIN_ROLES and u.get("role") != "FOUNDER":
        update["role"] = "WARRIOR"
    if not u.get("started_at") or effective_status(u) not in ("active", "lifetime"):
        update["started_at"] = now()
    if effective_status(u) == "lifetime":
        pass  # lifetime never downgrades
    elif months is None:
        update["subscription_status"] = "lifetime"
        update["expires_at"] = None
    else:
        base = aware(u.get("expires_at"))
        start = base if effective_status(u) == "active" and base and base > now() else now()
        update["subscription_status"] = "active"
        update["expires_at"] = add_months(start, months)
    await db.users.update_one({"id": u["id"]}, {"$set": update})
    u.update(update)
    await ensure_member_id(u)
    return u


async def award(user_id: str, pts: int) -> None:
    await db.users.update_one({"id": user_id}, {"$inc": {"points": pts}})


def expiring_window(days: int = 3) -> tuple[datetime, datetime]:
    return now(), now() + timedelta(days=days)
