import os
import secrets
import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse

from lib.auth import clear_session, current_user, hash_password, set_session, verify_password
from lib.db import db
from lib.members import now, to_me
from lib.notify import app_url, email_wrap, send_email, telegram_send
from lib.uploads import resolve, save_image
from models.schemas import (EmailIn, LoginIn, Me, OkOut, PasswordChange, ProfileUpdate, RegisterIn,
                            TelegramLink, TokenPasswordIn)

router = APIRouter()
AVATARS = {"senang", "netral", "khawatir", "kaget", "bingung", "tenang", "semangat", "waspada"}


@router.post("/auth/register", response_model=Me)
async def register(body: RegisterIn, resp: Response):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(409, "Email sudah terdaftar. Silakan login.")
    u = {
        "id": str(uuid.uuid4()), "email": email, "name": body.name.strip(), "whatsapp": body.whatsapp,
        "password_hash": hash_password(body.password), "role": "PENDING", "subscription_status": "none",
        "badges": [], "points": 0, "avatar": "senang", "created_at": now(),
    }
    await db.users.insert_one(dict(u))
    set_session(resp, u["id"])
    return to_me(u)


@router.post("/auth/login", response_model=Me)
async def login(body: LoginIn, resp: Response):
    u = await db.users.find_one({"email": body.email.lower()}, {"_id": 0})
    if not u or not verify_password(body.password, u.get("password_hash")):
        raise HTTPException(401, "Email atau password salah")
    if u.get("disabled"):
        raise HTTPException(403, "Akun dinonaktifkan. Hubungi admin.")
    set_session(resp, u["id"])
    return to_me(u)


@router.post("/auth/logout", response_model=OkOut)
async def logout(resp: Response):
    clear_session(resp)
    return OkOut()


@router.get("/auth/me", response_model=Me)
async def me(u: dict = Depends(current_user)):
    return to_me(u)


@router.patch("/me", response_model=Me)
async def update_profile(body: ProfileUpdate, u: dict = Depends(current_user)):
    data = body.model_dump(exclude_none=True)
    if "avatar" in data and data["avatar"] not in AVATARS:
        raise HTTPException(400, "Avatar tidak dikenal")
    if data:
        await db.users.update_one({"id": u["id"]}, {"$set": data})
        u.update(data)
    return to_me(u)


@router.post("/me/password", response_model=OkOut)
async def change_password(body: PasswordChange, u: dict = Depends(current_user)):
    if not verify_password(body.old_password, u.get("password_hash")):
        raise HTTPException(400, "Password lama salah")
    await db.users.update_one({"id": u["id"]}, {"$set": {"password_hash": hash_password(body.new_password)}})
    return OkOut(message="Password diperbarui")


@router.post("/me/photo", response_model=Me)
async def upload_photo(file: UploadFile = File(...), u: dict = Depends(current_user)):
    rel = await save_image(file, "photos")
    await db.users.update_one({"id": u["id"]}, {"$set": {"photo_path": rel}})
    u["photo_path"] = rel
    return to_me(u)


@router.get("/me/photo")
async def get_photo(u: dict = Depends(current_user)):
    if not u.get("photo_path"):
        raise HTTPException(404, "Belum ada foto")
    return FileResponse(resolve(u["photo_path"]))


async def _make_token(user_id: str, kind: str, hours: int) -> str:
    token = secrets.token_urlsafe(32)
    await db.tokens.insert_one({"token": token, "user_id": user_id, "kind": kind, "expires_at": now() + timedelta(hours=hours)})
    return token


@router.post("/auth/forgot", response_model=OkOut)
async def forgot(body: EmailIn):
    u = await db.users.find_one({"email": body.email.lower()}, {"_id": 0})
    if u:
        token = await _make_token(u["id"], "reset", 2)
        link = app_url(f"/reset-password/{token}")
        await send_email(u["email"], "Reset password MPT Warrior", email_wrap(
            "Reset password", "<p>Klik tombol di bawah untuk membuat password baru (berlaku 2 jam).</p>", ("Buat password baru", link)))
    # same answer whether or not the email exists, so accounts cannot be enumerated
    return OkOut(message="Jika email terdaftar, tautan reset telah dikirim.")


@router.post("/auth/reset", response_model=Me)
async def reset(body: TokenPasswordIn, resp: Response):
    t = await db.tokens.find_one_and_delete({"token": body.token, "kind": "reset"})
    if not t:
        raise HTTPException(400, "Tautan tidak valid atau sudah kedaluwarsa")
    await db.users.update_one({"id": t["user_id"]}, {"$set": {"password_hash": hash_password(body.password)}})
    u = await db.users.find_one({"id": t["user_id"]}, {"_id": 0})
    set_session(resp, u["id"])
    return to_me(u)


@router.get("/auth/invite/{token}", response_model=OkOut)
async def invite_info(token: str):
    u = await db.users.find_one({"invite_token": token}, {"_id": 0, "name": 1})
    if not u:
        raise HTTPException(404, "Undangan tidak ditemukan atau sudah dipakai")
    return OkOut(message=u["name"])


@router.post("/auth/invite/accept", response_model=Me)
async def invite_accept(body: TokenPasswordIn, resp: Response):
    u = await db.users.find_one({"invite_token": body.token}, {"_id": 0})
    if not u:
        raise HTTPException(400, "Undangan tidak valid atau sudah dipakai")
    await db.users.update_one({"id": u["id"]}, {"$set": {"password_hash": hash_password(body.password)}, "$unset": {"invite_token": ""}})
    u.pop("invite_token", None)
    set_session(resp, u["id"])
    return to_me(u)


@router.post("/me/telegram-link", response_model=TelegramLink)
async def telegram_link(u: dict = Depends(current_user)):
    bot = os.environ.get("TELEGRAM_BOT_USERNAME", "").strip().lstrip("@")
    if not bot or not os.environ.get("TELEGRAM_BOT_TOKEN"):
        return TelegramLink(configured=False)
    token = await _make_token(u["id"], "tg", 1)
    return TelegramLink(configured=True, url=f"https://t.me/{bot}?start={token}")


@router.post("/telegram/webhook", response_model=OkOut)
async def telegram_webhook(request: Request):
    secret = os.environ.get("TELEGRAM_WEBHOOK_SECRET", "")
    if not secret or not secrets.compare_digest(request.headers.get("X-Telegram-Bot-Api-Secret-Token", ""), secret):
        raise HTTPException(401, "invalid secret")
    update = await request.json()
    msg = update.get("message") or {}
    chat_id = (msg.get("chat") or {}).get("id")
    text = msg.get("text") or ""
    if chat_id and text.startswith("/start "):
        t = await db.tokens.find_one_and_delete({"token": text.split(" ", 1)[1].strip(), "kind": "tg"})
        if t:
            await db.users.update_one({"id": t["user_id"]}, {"$set": {"telegram_chat_id": str(chat_id)}})
            await telegram_send(chat_id, "✅ Akun MPT Warrior kamu terhubung. Pengingat masa aktif akan dikirim ke sini.")
    return OkOut()
