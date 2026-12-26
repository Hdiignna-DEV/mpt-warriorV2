"""Outbound notifications: Telegram Bot API + SMTP email. Both are optional; missing config = skipped (logged)."""
import asyncio
import logging
import os
import smtplib
from email.message import EmailMessage

import httpx

log = logging.getLogger(__name__)


async def telegram_send(chat_id: str | int | None, text: str, button: tuple[str, str] | None = None) -> bool:
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not token or not chat_id:
        log.info("telegram skipped (not configured)")
        return False
    payload: dict = {"chat_id": chat_id, "text": text[:4000], "parse_mode": "HTML", "disable_web_page_preview": True}
    if button and button[1].startswith("https://"):
        payload["reply_markup"] = {"inline_keyboard": [[{"text": button[0], "url": button[1]}]]}
    try:
        async with httpx.AsyncClient(timeout=10) as c:
            r = await c.post(f"https://api.telegram.org/bot{token}/sendMessage", json=payload)
        data = r.json()
        if not data.get("ok"):
            log.warning("telegram error %s: %s", data.get("error_code"), data.get("description"))
            return False
        return True
    except (httpx.HTTPError, ValueError) as exc:
        log.warning("telegram transport error: %s", type(exc).__name__)
        return False


async def telegram_admin(text: str, button: tuple[str, str] | None = None) -> bool:
    return await telegram_send(os.environ.get("TELEGRAM_ADMIN_CHAT_ID"), text, button)


def _smtp_send(to: str, subject: str, html: str) -> None:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = os.environ.get("SMTP_FROM") or os.environ["SMTP_USER"]
    msg["To"] = to
    msg.set_content("Buka email ini dengan aplikasi yang mendukung HTML.")
    msg.add_alternative(html, subtype="html")
    host, port = os.environ["SMTP_HOST"], int(os.environ.get("SMTP_PORT", "587"))
    if port == 465:
        with smtplib.SMTP_SSL(host, port, timeout=20) as s:
            s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
            s.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=20) as s:
            s.starttls()
            s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
            s.send_message(msg)


def email_wrap(title: str, body_html: str, button: tuple[str, str] | None = None) -> str:
    btn = (
        f'<p style="margin:24px 0"><a href="{button[1]}" style="background:#F0C75E;color:#0A0F1D;padding:12px 20px;'
        f'border-radius:10px;text-decoration:none;font-weight:700">{button[0]}</a></p>' if button else ""
    )
    return (
        '<div style="background:#060A17;padding:24px;font-family:Arial,sans-serif;color:#E2E8F0">'
        '<div style="max-width:560px;margin:auto;background:#0B1124;border:1px solid #1E293B;border-radius:16px;padding:24px">'
        f'<p style="color:#3FD0C0;font-weight:700;letter-spacing:2px;font-size:12px">MINDSET PLAN TRADER</p>'
        f'<h2 style="color:#fff">{title}</h2>{body_html}{btn}'
        '<p style="color:#64748B;font-size:12px;margin-top:24px">Focus on the Plan, Not the Panic. · No Plan, No Trade.</p>'
        "</div></div>"
    )


async def send_email(to: str | None, subject: str, html: str) -> bool:
    if not to or not os.environ.get("SMTP_HOST") or not os.environ.get("SMTP_USER"):
        log.info("email skipped (SMTP not configured)")
        return False
    try:
        await asyncio.to_thread(_smtp_send, to, subject, html)
        return True
    except Exception as exc:  # never break a request because email failed
        log.warning("email failed: %s", type(exc).__name__)
        return False


def app_url(path: str = "") -> str:
    return os.environ.get("PUBLIC_APP_URL", "").rstrip("/") + path
