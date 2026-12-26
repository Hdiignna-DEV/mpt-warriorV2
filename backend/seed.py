"""Idempotent seed: settings, course content, and the two staff accounts.

Run: cd backend && python seed.py
Staff passwords come from SEED_SUPER_ADMIN_PASSWORD / SEED_MENTOR_PASSWORD (only used when the account is created).
"""
import asyncio
import json
import os
import uuid
from pathlib import Path

from content.quizzes import LESSON_QUIZ, MODULES
from lib.auth import hash_password
from lib.db import db, ensure_indexes
from lib.members import ensure_member_id, now

SETTINGS = {
    "id": "main",
    "plans": [
        {"id": "1m", "name": "1 Bulan", "months": 1, "price": 199000, "highlight": False, "tagline": "Pintu masuk"},
        {"id": "6m", "name": "6 Bulan", "months": 6, "price": 749000, "highlight": True, "tagline": "Paling Laris"},
        {"id": "lifetime", "name": "Lifetime", "months": None, "price": 1499000, "highlight": False, "tagline": "Akses seumur hidup"},
    ],
    "banks": [
        {"id": "bca", "kind": "bank", "provider": "BCA", "number": "0000000000", "holder": "Deden Hadiguna (contoh — ubah di Admin)"},
        {"id": "dana", "kind": "ewallet", "provider": "DANA", "number": "08xxxxxxxxxx", "holder": "Deden Hadiguna (contoh — ubah di Admin)"},
    ],
    "maintenance": {"enabled": False, "message": "Website sedang dalam perawatan. Kembali sebentar lagi, Warrior."},
    "group_links": {"whatsapp": "", "telegram": "", "discord": ""},
}

STAFF = [
    ("hadigunadeden@gmail.com", "Deden Hadiguna", "SUPER_ADMIN", "SEED_SUPER_ADMIN_PASSWORD", ["Founder", "Legacy Builder"]),
    ("info.mptcommunity@gmail.com", "Mentor MPT", "ADMIN", "SEED_MENTOR_PASSWORD", ["Mentor"]),
]


async def main():
    await ensure_indexes()
    if not await db.settings.find_one({"id": "main"}):
        await db.settings.insert_one(dict(SETTINGS))

    lessons = json.loads((Path(__file__).parent / "content" / "member_lessons.json").read_text())
    for order, (mid, title, subtitle, essay_q, _rubric) in enumerate(MODULES, 1):
        await db.modules.update_one({"id": mid}, {"$set": {"id": mid, "order": order, "title": title, "subtitle": subtitle, "essay_question": essay_q}}, upsert=True)
        for i, le in enumerate(lessons[mid], 1):
            quiz = [{"q": q, "options": o, "answer": a, "explanation": e} for q, o, a, e in LESSON_QUIZ[le["code"]]]
            doc = {"id": f"{mid}-{i}", "module_id": mid, "order": i, "code": le["code"], "title": le["title"],
                   "blocks": le["blocks"], "key_points": le["key_points"], "briefing": le["briefing"], "quiz": quiz}
            await db.lessons.update_one({"id": doc["id"]}, {"$set": doc}, upsert=True)

    for email, name, role, env, badges in STAFF:
        if await db.users.find_one({"email": email}):
            continue
        pw = os.environ.get(env)
        if not pw:
            print(f"skip {email}: set {env} to create it")
            continue
        u = {"id": str(uuid.uuid4()), "email": email, "name": name, "role": role, "subscription_status": "lifetime",
             "plan_id": "lifetime", "password_hash": hash_password(pw), "badges": badges, "points": 0,
             "avatar": "semangat", "started_at": now(), "expires_at": None, "created_at": now()}
        await db.users.insert_one(dict(u))
        await ensure_member_id(u)
        print("created", email, u["member_id"])
    print("seed done")


if __name__ == "__main__":
    asyncio.run(main())
