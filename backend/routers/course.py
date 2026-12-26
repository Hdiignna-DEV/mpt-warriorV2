from fastapi import APIRouter, Depends, HTTPException

from content.quizzes import MODULES
from lib import ai
from lib.auth import active_user, admin_user, is_member, member_user
from lib.db import db
from lib.members import award, now
from lib.notify import telegram_admin
from models.schemas import (Block, Essay, EssayIn, EssayReview, LessonOut, LessonSummary, ModuleOut, QuizQuestion,
                            QuizResult, QuizSubmit)

router = APIRouter()
FREE_PREVIEW = {"m1-1", "m1-2"}


async def _done(user_id: str) -> set[str]:
    return {p["lesson_id"] async for p in db.progress.find({"user_id": user_id, "passed": True}, {"lesson_id": 1})}


async def _course(u: dict) -> list[ModuleOut]:
    member = is_member(u)
    done = await _done(u["id"])
    essays = {e["module_id"]: e["status"] async for e in db.essays.find({"user_id": u["id"]}, {"module_id": 1, "status": 1})}
    out, prev_complete = [], True
    async for m in db.modules.find({}, {"_id": 0}).sort("order", 1):
        lessons = await db.lessons.find({"module_id": m["id"]}, {"_id": 0, "id": 1, "code": 1, "title": 1, "order": 1}).sort("order", 1).to_list(50)
        unlocked = member and prev_complete
        summaries = []
        for le in lessons:
            free = le["id"] in FREE_PREVIEW
            summaries.append(LessonSummary(**le, completed=le["id"] in done, free_preview=free, locked=not (unlocked or free)))
        completed = bool(lessons) and all(le["id"] in done for le in lessons)
        out.append(ModuleOut(id=m["id"], order=m["order"], title=m["title"], subtitle=m["subtitle"],
                             essay_question=m["essay_question"], lessons=summaries, unlocked=unlocked,
                             completed=completed, essay_status=essays.get(m["id"])))
        prev_complete = completed
    return out


@router.get("/course", response_model=list[ModuleOut])
async def course(u: dict = Depends(active_user)):
    return await _course(u)


async def _lesson_access(u: dict, lesson_id: str) -> tuple[dict, list[ModuleOut]]:
    le = await db.lessons.find_one({"id": lesson_id}, {"_id": 0})
    if not le:
        raise HTTPException(404, "Pelajaran tidak ditemukan")
    mods = await _course(u)
    summary = next((s for m in mods for s in m.lessons if s.id == lesson_id), None)
    if not summary or summary.locked:
        raise HTTPException(403, "Pelajaran terkunci. Selesaikan modul sebelumnya atau upgrade ke member.")
    return le, mods


@router.get("/course/lessons/{lesson_id}", response_model=LessonOut)
async def lesson(lesson_id: str, u: dict = Depends(active_user)):
    le, mods = await _lesson_access(u, lesson_id)
    flat = [s for m in mods for s in m.lessons]
    idx = next(i for i, s in enumerate(flat) if s.id == lesson_id)
    nxt = flat[idx + 1].id if idx + 1 < len(flat) and not flat[idx + 1].locked else None
    return LessonOut(
        id=le["id"], module_id=le["module_id"], code=le["code"], title=le["title"],
        blocks=[Block(**b) for b in le["blocks"]], key_points=le["key_points"], briefing=le["briefing"],
        quiz=[QuizQuestion(q=q["q"], options=q["options"]) for q in le["quiz"]],
        completed=flat[idx].completed, next_lesson_id=nxt,
    )


@router.post("/course/lessons/{lesson_id}/quiz", response_model=QuizResult)
async def lesson_quiz(lesson_id: str, body: QuizSubmit, u: dict = Depends(active_user)):
    le, _ = await _lesson_access(u, lesson_id)
    correct = [q["answer"] for q in le["quiz"]]
    score = sum(1 for i, a in enumerate(body.answers[: len(correct)]) if a == correct[i])
    passed = score == len(correct)
    prev = await db.progress.find_one({"user_id": u["id"], "lesson_id": lesson_id})
    if passed and not (prev and prev.get("passed")):
        await award(u["id"], 20)
    await db.progress.update_one(
        {"user_id": u["id"], "lesson_id": lesson_id},
        {"$set": {"passed": passed or bool(prev and prev.get("passed")), "score": score, "updated_at": now()}}, upsert=True,
    )
    return QuizResult(score=score, total=len(correct), passed=passed, correct=correct,
                      explanations=[q.get("explanation", "") for q in le["quiz"]])


def _essay(e: dict) -> Essay:
    return Essay(**{k: e.get(k) for k in Essay.model_fields})


@router.post("/course/modules/{module_id}/essay", response_model=Essay)
async def submit_essay(module_id: str, body: EssayIn, u: dict = Depends(member_user)):
    mods = await _course(u)
    m = next((x for x in mods if x.id == module_id), None)
    if not m or not m.completed:
        raise HTTPException(403, "Selesaikan semua kuis pelajaran di modul ini terlebih dahulu")
    e = {"id": f"{u['id']}-{module_id}-{int(now().timestamp())}", "user_id": u["id"], "user_name": u["name"],
         "module_id": module_id, "module_title": m.title, "question": m.essay_question, "answer": body.answer,
         "status": "pending_review", "created_at": now()}
    rubric = next((r for mid, _, _, _, r in MODULES if mid == module_id), "")
    if ai.configured():
        try:
            score, fb = await ai.grade_essay(m.essay_question, rubric, body.answer)
            e.update(ai_score=score, ai_feedback=fb, status="ai_graded")
        except HTTPException:
            pass  # stays pending_review for the mentor
    await db.essays.insert_one(dict(e))
    await telegram_admin(f"📝 Esai baru dari <b>{u['name']}</b> — {m.title}")
    return _essay(e)


@router.get("/course/essays", response_model=list[Essay])
async def my_essays(u: dict = Depends(member_user)):
    return [_essay(e) async for e in db.essays.find({"user_id": u["id"]}, {"_id": 0}).sort("created_at", -1)]


@router.get("/admin/essays", response_model=list[Essay])
async def admin_essays(_: dict = Depends(admin_user)):
    return [_essay(e) async for e in db.essays.find({}, {"_id": 0}).sort("created_at", -1).limit(200)]


@router.post("/admin/essays/{essay_id}/review", response_model=Essay)
async def review_essay(essay_id: str, body: EssayReview, a: dict = Depends(admin_user)):
    e = await db.essays.find_one({"id": essay_id}, {"_id": 0})
    if not e:
        raise HTTPException(404, "Esai tidak ditemukan")
    if e.get("final_score") is None:
        await award(e["user_id"], body.final_score)
    upd = {"final_score": body.final_score, "mentor_feedback": body.mentor_feedback, "status": "reviewed", "reviewed_by": a["name"]}
    await db.essays.update_one({"id": essay_id}, {"$set": upd})
    e.update(upd)
    return _essay(e)
