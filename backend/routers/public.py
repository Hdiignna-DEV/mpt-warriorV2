import json
import time
from pathlib import Path

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from content.quizzes import UMUM_QUIZ
from lib import ai
from lib.auth import aware, effective_status, is_member, optional_user
from lib.db import db
from lib.notify import app_url
from lib.uploads import resolve
from models.schemas import (BankAccount, CalendarEvent, CalendarOut, Maintenance, Plan, PublicConfig,
                            QuizQuestion, QuizResult, QuizSubmit, VerifyOut)

router = APIRouter()
UMUM = json.loads((Path(__file__).parent.parent / "content" / "umum_sections.json").read_text())
_cal: dict = {"at": 0.0, "events": []}
FF_URL = "https://nfs.faireconomy.media/ff_calendar_thisweek.json"


async def get_settings() -> dict:
    return await db.settings.find_one({"id": "main"}, {"_id": 0}) or {}


@router.get("/public/config", response_model=PublicConfig)
async def public_config():
    s = await get_settings()
    return PublicConfig(
        plans=[Plan(**p) for p in s.get("plans", [])], banks=[BankAccount(**b) for b in s.get("banks", [])],
        maintenance=Maintenance(**(s.get("maintenance") or {})), ai_enabled=ai.configured(),
        qris_url=f"/api/public/qris?v={s['qris_version']}" if s.get("qris_path") else None,
    )


@router.get("/public/qris")
async def qris_image():
    """QRIS image uploaded by the Super Admin (public: it is shown on the payment page)."""
    s = await get_settings()
    if not s.get("qris_path"):
        raise HTTPException(404, "QRIS belum diunggah")
    return FileResponse(resolve(s["qris_path"]), headers={"Cache-Control": "public, max-age=300"})


@router.get("/public/blueprint")
async def blueprint():
    """Edisi Umum (public) — sections extracted from the official PDF."""
    return {"sections": UMUM}


@router.get("/public/blueprint/quiz", response_model=list[QuizQuestion])
async def blueprint_quiz():
    return [QuizQuestion(q=q, options=o) for q, o, _ in UMUM_QUIZ]


@router.post("/public/blueprint/quiz", response_model=QuizResult)
async def blueprint_quiz_submit(body: QuizSubmit):
    correct = [a for _, _, a in UMUM_QUIZ]
    score = sum(1 for i, a in enumerate(body.answers[: len(correct)]) if a == correct[i])
    return QuizResult(score=score, total=len(correct), passed=score >= 7, correct=correct)


@router.get("/calendar", response_model=CalendarOut)
async def calendar(u: dict | None = Depends(optional_user)):
    full = bool(u and is_member(u))
    if time.time() - _cal["at"] > 3600:
        try:
            async with httpx.AsyncClient(timeout=10, headers={"User-Agent": "MPT-Warrior/2.0"}) as c:
                r = await c.get(FF_URL)
            if r.status_code == 200:
                _cal["events"], _cal["at"] = r.json(), time.time()
        except (httpx.HTTPError, ValueError):
            pass
    events = [
        CalendarEvent(title=e.get("title", ""), country=e.get("country", ""), date=e.get("date", ""),
                      impact=e.get("impact", ""), forecast=e.get("forecast", "") or "", previous=e.get("previous", "") or "")
        for e in _cal["events"]
    ]
    if not full:
        events = [e for e in events if e.impact == "High"]
    return CalendarOut(events=events, full=full, source="ForexFactory (faireconomy.media)" if _cal["events"] else "unavailable")


@router.get("/verify/{member_id}", response_model=VerifyOut)
async def verify(member_id: str):
    """Public card check — only name, ID, level, dates and status. Never contact data."""
    u = await db.users.find_one({"member_id": member_id.strip().upper()}, {"_id": 0})
    if not u:
        return VerifyOut(found=False, status="tidak_ditemukan")
    from lib.members import tier_for  # local import avoids a cycle at module load
    st = effective_status(u)
    level = {"SUPER_ADMIN": "Founder", "ADMIN": "Mentor"}.get(u.get("role"), tier_for(u.get("points", 0)))
    return VerifyOut(
        found=True, name=u["name"], member_id=u["member_id"], level=level, started_at=aware(u.get("started_at")),
        expires_at=aware(u.get("expires_at")), lifetime=st == "lifetime",
        status="aktif" if is_member(u) else "kedaluwarsa",
    )


def verify_url(member_id: str) -> str:
    return app_url(f"/verifikasi/{member_id}")
