"""Expiry reminders (3 days before) — runs from a background loop in server.py and on demand from admin."""
import logging

from lib.db import db
from lib.members import expiring_window
from lib.notify import app_url, email_wrap, send_email, telegram_admin, telegram_send

log = logging.getLogger(__name__)


async def run_reminders() -> int:
    start, end = expiring_window(3)
    sent = 0
    async for u in db.users.find({"subscription_status": "active", "expires_at": {"$gte": start, "$lte": end}, "disabled": {"$ne": True}}, {"_id": 0}):
        if u.get("reminder_sent_for") == u["expires_at"]:
            continue  # idempotent: one reminder per expiry date
        until = u["expires_at"].strftime("%d-%m-%Y")
        link = app_url("/member/upgrade")
        await send_email(u["email"], "Masa aktif member MPT segera habis", email_wrap(
            "Masa aktif segera habis",
            f"<p>Halo {u['name']}, masa aktif member kamu berakhir pada <b>{until}</b>. Perpanjang sekarang agar akses modul, "
            "jurnal, AI Mentor, dan kartu anggota tetap aktif.</p>", ("Perpanjang sekarang", link)))
        await telegram_send(u.get("telegram_chat_id"), f"⏳ Masa aktif member MPT kamu berakhir {until}.", ("Perpanjang", link))
        await db.users.update_one({"id": u["id"]}, {"$set": {"reminder_sent_for": u["expires_at"]}})
        sent += 1
    if sent:
        await telegram_admin(f"⏳ {sent} member diingatkan: masa aktif habis dalam 3 hari.")
    log.info("reminders sent: %s", sent)
    return sent
