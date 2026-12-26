import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse

from lib.auth import active_user, admin_user, effective_status
from lib.db import db
from lib.members import activate, award, now
from lib.notify import app_url, email_wrap, send_email, telegram_admin, telegram_send
from lib.uploads import resolve, save_image
from models.schemas import Payment, RejectIn
from routers.public import get_settings

router = APIRouter()


def _pay(p: dict) -> Payment:
    return Payment(**{k: p.get(k) for k in Payment.model_fields})


@router.post("/payments", response_model=Payment)
async def create_payment(plan_id: str = Form(...), note: str = Form(""), method: str = Form("transfer"), file: UploadFile = File(...),
                         u: dict = Depends(active_user)):
    s = await get_settings()
    plan = next((p for p in s.get("plans", []) if p["id"] == plan_id), None)
    if not plan:
        raise HTTPException(400, "Paket tidak ditemukan")
    if effective_status(u) == "lifetime":
        raise HTTPException(400, "Akun kamu sudah Lifetime")
    if await db.payments.find_one({"user_id": u["id"], "status": "pending"}):
        raise HTTPException(409, "Masih ada bukti pembayaran yang menunggu verifikasi")
    rel = await save_image(file, "proofs")
    p = {"id": str(uuid.uuid4()), "user_id": u["id"], "user_name": u["name"], "user_email": u["email"],
         "plan_id": plan["id"], "plan_name": plan["name"], "amount": plan["price"], "status": "pending",
         "method": "qris" if method == "qris" else "transfer",
         "note": note[:300], "proof_path": rel, "created_at": now()}
    await db.payments.insert_one(dict(p))
    if effective_status(u) in ("none", "expired"):
        await db.users.update_one({"id": u["id"]}, {"$set": {"subscription_status": "pending_verification"}})
    await telegram_admin(
        f"💰 <b>Bukti pembayaran baru</b>\n{u['name']} ({u['email']})\nPaket: {plan['name']} — Rp{plan['price']:,} via {'QRIS' if method == 'qris' else 'transfer'}".replace(",", "."),
        ("Buka antrean verifikasi", app_url("/admin/pembayaran")),
    )
    return _pay(p)


@router.get("/payments/mine", response_model=list[Payment])
async def my_payments(u: dict = Depends(active_user)):
    return [_pay(p) async for p in db.payments.find({"user_id": u["id"]}, {"_id": 0}).sort("created_at", -1)]


@router.get("/admin/payments", response_model=list[Payment])
async def admin_payments(status: str = "pending", _: dict = Depends(admin_user)):
    q = {} if status == "all" else {"status": status}
    return [_pay(p) async for p in db.payments.find(q, {"_id": 0}).sort("created_at", -1).limit(300)]


@router.get("/admin/payments/{pid}/proof")
async def proof(pid: str, _: dict = Depends(admin_user)):
    p = await db.payments.find_one({"id": pid}, {"_id": 0, "proof_path": 1})
    if not p:
        raise HTTPException(404, "Tidak ditemukan")
    return FileResponse(resolve(p["proof_path"]))


@router.post("/admin/payments/{pid}/approve", response_model=Payment)
async def approve(pid: str, a: dict = Depends(admin_user)):
    p = await db.payments.find_one({"id": pid, "status": "pending"}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Pembayaran tidak ditemukan atau sudah diproses")
    u = await db.users.find_one({"id": p["user_id"]}, {"_id": 0})
    s = await get_settings()
    plan = next((x for x in s.get("plans", []) if x["id"] == p["plan_id"]), None)
    if not u or not plan:
        raise HTTPException(400, "Data pengguna/paket tidak valid")
    u = await activate(u, plan)
    upd = {"status": "approved", "reviewed_at": now(), "reviewed_by": a["name"]}
    await db.payments.update_one({"id": pid}, {"$set": upd})
    p.update(upd)
    if not await db.payments.find_one({"user_id": u["id"], "status": "approved", "id": {"$ne": pid}}):
        await award(u["id"], 100)
    exp = u.get("expires_at")
    until = "Seumur Hidup" if exp is None else exp.strftime("%d-%m-%Y")
    body = (f"<p>Halo {u['name']}, pembayaran paket <b>{plan['name']}</b> disetujui.</p>"
            f"<p>ID Warrior: <b>{u['member_id']}</b><br>Berlaku sampai: <b>{until}</b></p>")
    await send_email(u["email"], "Pembayaran disetujui — Selamat datang, Warrior!", email_wrap("Akses member aktif", body, ("Buka dashboard", app_url("/member"))))
    await telegram_send(u.get("telegram_chat_id"), f"✅ Pembayaran {plan['name']} disetujui. Berlaku sampai {until}.")
    return _pay(p)


@router.post("/admin/payments/{pid}/reject", response_model=Payment)
async def reject(pid: str, body: RejectIn, a: dict = Depends(admin_user)):
    p = await db.payments.find_one({"id": pid, "status": "pending"}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Pembayaran tidak ditemukan atau sudah diproses")
    upd = {"status": "rejected", "reason": body.reason, "reviewed_at": now(), "reviewed_by": a["name"]}
    await db.payments.update_one({"id": pid}, {"$set": upd})
    p.update(upd)
    u = await db.users.find_one({"id": p["user_id"]}, {"_id": 0})
    if u and u.get("subscription_status") == "pending_verification":
        await db.users.update_one({"id": u["id"]}, {"$set": {"subscription_status": "none"}})
    if u:
        await send_email(u["email"], "Bukti pembayaran ditolak", email_wrap(
            "Bukti pembayaran ditolak", f"<p>Alasan: {body.reason}</p><p>Silakan unggah ulang bukti yang benar.</p>",
            ("Unggah ulang", app_url("/member/upgrade"))))
        await telegram_send(u.get("telegram_chat_id"), f"❌ Bukti pembayaran ditolak: {body.reason}")
    return _pay(p)
