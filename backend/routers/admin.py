import secrets
import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from lib.auth import ADMIN_ROLES, admin_user, effective_status, super_admin_user
from lib.db import db
from lib.members import FOUNDING, activate, add_months, ensure_member_id, now, to_row
from lib.notify import app_url, email_wrap, send_email
from lib.reminders import run_reminders
from lib.uploads import save_image
from models.schemas import (AdminSettings, AdminStats, BadgeIn, InviteIn, InviteOut, MemberAction, MemberRow, OkOut,
                            SettingsIn)
from routers.public import get_settings

router = APIRouter(prefix="/admin")


@router.get("/stats", response_model=AdminStats)
async def stats(_: dict = Depends(admin_user)):
    users = await db.users.find({"disabled": {"$ne": True}}, {"_id": 0}).to_list(5000)
    st = [(u, effective_status(u)) for u in users if u.get("role") not in ADMIN_ROLES]
    month_start = now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    rev = 0
    async for p in db.payments.find({"status": "approved", "reviewed_at": {"$gte": month_start}}, {"amount": 1}):
        rev += p.get("amount", 0)
    soon = [u for u, s in st if s == "active" and u.get("expires_at") and u["expires_at"] <= (now() + timedelta(days=7)).replace(tzinfo=None)]
    return AdminStats(
        active_members=sum(1 for _, s in st if s in ("active", "lifetime")),
        lifetime_members=sum(1 for _, s in st if s == "lifetime"),
        free_accounts=sum(1 for _, s in st if s in ("none", "pending_verification")),
        pending_payments=await db.payments.count_documents({"status": "pending"}),
        revenue_this_month=rev, expiring_soon=[to_row(u) for u in soon[:20]],
        pending_essays=await db.essays.count_documents({"status": {"$ne": "reviewed"}}),
    )


@router.get("/members", response_model=list[MemberRow])
async def members(q: str = "", _: dict = Depends(admin_user)):
    flt = {"$or": [{"name": {"$regex": q, "$options": "i"}}, {"email": {"$regex": q, "$options": "i"}},
                   {"member_id": {"$regex": q, "$options": "i"}}]} if q else {}
    return [to_row(u) async for u in db.users.find(flt, {"_id": 0}).sort("created_at", -1).limit(500)]


@router.post("/members/{uid}/action", response_model=MemberRow)
async def member_action(uid: str, body: MemberAction, a: dict = Depends(admin_user)):
    u = await db.users.find_one({"id": uid}, {"_id": 0})
    if not u:
        raise HTTPException(404, "Member tidak ditemukan")
    if u.get("role") == "SUPER_ADMIN" and a["role"] != "SUPER_ADMIN":
        raise HTTPException(403, "Tidak dapat mengubah Super Admin")
    upd: dict = {}
    if body.action == "extend":
        await activate(u, {"id": u.get("plan_id") or f"manual-{body.months or 1}m", "months": body.months or 1})
    elif body.action == "set_lifetime":
        await activate(u, {"id": "lifetime", "months": None})
    elif body.action == "suspend":
        upd = {"subscription_status": "suspended"}
    elif body.action == "activate":
        if u.get("subscription_status") == "suspended":
            exp = u.get("expires_at")
            upd = {"subscription_status": "lifetime" if u.get("plan_id") == "lifetime" else ("active" if exp else "none")}
        upd["disabled"] = False
    elif body.action == "deactivate":
        upd = {"disabled": True}
    elif body.action == "set_role":
        if a["role"] != "SUPER_ADMIN":
            raise HTTPException(403, "Hanya Super Admin yang dapat mengubah peran")
        if not body.role:
            raise HTTPException(400, "Peran wajib diisi")
        upd = {"role": body.role}
    if upd:
        await db.users.update_one({"id": uid}, {"$set": upd})
    return to_row(await db.users.find_one({"id": uid}, {"_id": 0}))


@router.post("/members/{uid}/badges", response_model=MemberRow)
async def add_badge(uid: str, body: BadgeIn, _: dict = Depends(admin_user)):
    r = await db.users.find_one_and_update({"id": uid}, {"$addToSet": {"badges": body.badge.strip()}}, projection={"_id": 0}, return_document=True)
    if not r:
        raise HTTPException(404, "Member tidak ditemukan")
    return to_row(r)


@router.delete("/members/{uid}/badges/{badge}", response_model=MemberRow)
async def remove_badge(uid: str, badge: str, a: dict = Depends(admin_user)):
    if badge == FOUNDING and a["role"] != "SUPER_ADMIN":
        raise HTTPException(403, "Badge Founding Member hanya bisa dicabut Super Admin")
    r = await db.users.find_one_and_update({"id": uid}, {"$pull": {"badges": badge}}, projection={"_id": 0}, return_document=True)
    if not r:
        raise HTTPException(404, "Member tidak ditemukan")
    return to_row(r)


@router.post("/invite", response_model=InviteOut)
async def invite(body: InviteIn, a: dict = Depends(admin_user)):
    email = body.email.lower()
    s = await get_settings()
    plan = next((p for p in s.get("plans", []) if p["id"] == body.plan_id), None)
    if not plan:
        raise HTTPException(400, "Paket tidak ditemukan")
    token = secrets.token_urlsafe(24)
    u = await db.users.find_one({"email": email}, {"_id": 0})
    if not u:
        u = {"id": str(uuid.uuid4()), "email": email, "name": body.name.strip(), "role": "PENDING",
             "subscription_status": "none", "badges": [], "points": 0, "avatar": "senang", "created_at": now()}
        await db.users.insert_one(dict(u))
        await db.users.update_one({"id": u["id"]}, {"$set": {"invite_token": token}})
    else:
        if u.get("role") in ADMIN_ROLES:
            raise HTTPException(400, "Email ini milik akun admin/mentor dan tidak bisa diundang ulang")
        token = u.get("invite_token") or ""
    extra: dict = {"invited_by": a["name"], "legacy_member": True}
    if body.founding_member:
        extra["role"] = "FOUNDER"
        await db.users.update_one({"id": u["id"]}, {"$addToSet": {"badges": FOUNDING}})
        u["role"] = "FOUNDER"
    await db.users.update_one({"id": u["id"]}, {"$set": extra})
    await activate(u, plan)
    await ensure_member_id(u)
    url = app_url(f"/undangan/{token}") if token else app_url("/login")
    sent = await send_email(email, "Undangan MPT Warrior v2", email_wrap(
        "Kamu diundang kembali, Warrior!",
        f"<p>Halo {body.name}, akses <b>{plan['name']}</b> sudah aktif untukmu"
        f"{' beserta badge <b>Founding Member</b>' if body.founding_member else ''}. Buat password untuk mulai.</p>",
        ("Aktifkan akun", url)))
    return InviteOut(user_id=u["id"], invite_url=url, email_sent=sent)


@router.get("/settings", response_model=AdminSettings)
async def get_admin_settings(_: dict = Depends(admin_user)):
    s = await get_settings()
    return AdminSettings(plans=s.get("plans", []), banks=s.get("banks", []), maintenance=s.get("maintenance") or {},
                         group_links=s.get("group_links") or {})


@router.put("/settings", response_model=AdminSettings)
async def put_settings(body: SettingsIn, _: dict = Depends(super_admin_user)):
    await db.settings.update_one({"id": "main"}, {"$set": body.model_dump()}, upsert=True)
    return AdminSettings(**body.model_dump())


@router.post("/qris", response_model=OkOut)
async def upload_qris(file: UploadFile = File(...), _: dict = Depends(super_admin_user)):
    rel = await save_image(file, "qris")
    await db.settings.update_one({"id": "main"}, {"$set": {"qris_path": rel, "qris_version": int(now().timestamp())}}, upsert=True)
    return OkOut(message="Gambar QRIS diperbarui")


@router.delete("/qris", response_model=OkOut)
async def remove_qris(_: dict = Depends(super_admin_user)):
    await db.settings.update_one({"id": "main"}, {"$unset": {"qris_path": "", "qris_version": ""}})
    return OkOut(message="QRIS dinonaktifkan")


@router.post("/reminders/run", response_model=OkOut)
async def reminders_now(_: dict = Depends(admin_user)):
    n = await run_reminders()
    return OkOut(message=f"{n} pengingat dikirim")


_ = add_months  # re-exported helper kept for scripts
