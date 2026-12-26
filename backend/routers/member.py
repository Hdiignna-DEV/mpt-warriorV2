import uuid

from fastapi import APIRouter, Depends, HTTPException

from lib import ai
from lib.auth import aware, effective_status, member_user
from lib.db import db
from lib.members import award, ensure_member_id, now, tier_for
from models.schemas import (Card, ChatIn, ChatMsg, JournalStats, LeaderRow, MemberLinks, OkOut, Trade, TradeIn)
from routers.public import get_settings, verify_url

router = APIRouter()


# ---- Journal ----
@router.get("/journal", response_model=list[Trade])
async def list_trades(u: dict = Depends(member_user)):
    return [Trade(**t) async for t in db.trades.find({"user_id": u["id"]}, {"_id": 0}).sort("date", -1).limit(500)]


@router.post("/journal", response_model=Trade)
async def add_trade(body: TradeIn, u: dict = Depends(member_user)):
    t = {**body.model_dump(), "id": str(uuid.uuid4()), "user_id": u["id"], "created_at": now()}
    await db.trades.insert_one(dict(t))
    await award(u["id"], 5)
    return Trade(**t)


@router.put("/journal/{tid}", response_model=Trade)
async def update_trade(tid: str, body: TradeIn, u: dict = Depends(member_user)):
    res = await db.trades.find_one_and_update({"id": tid, "user_id": u["id"]}, {"$set": body.model_dump()},
                                              projection={"_id": 0}, return_document=True)
    if not res:
        raise HTTPException(404, "Trade tidak ditemukan")
    return Trade(**res)


@router.delete("/journal/{tid}", response_model=OkOut)
async def delete_trade(tid: str, u: dict = Depends(member_user)):
    r = await db.trades.delete_one({"id": tid, "user_id": u["id"]})  # user-initiated, scoped to own record
    if not r.deleted_count:
        raise HTTPException(404, "Trade tidak ditemukan")
    return OkOut()


@router.get("/journal/stats", response_model=JournalStats)
async def journal_stats(u: dict = Depends(member_user)):
    ts = await db.trades.find({"user_id": u["id"], "result": {"$ne": "OPEN"}}, {"_id": 0}).to_list(2000)
    n = len(ts)
    wins = sum(1 for t in ts if t["result"] == "WIN")
    losses = sum(1 for t in ts if t["result"] == "LOSS")
    total_r = round(sum(t.get("r_multiple", 0) for t in ts), 2)
    emos: dict[str, int] = {}
    for t in ts:
        emos[t.get("emotion_before", "")] = emos.get(t.get("emotion_before", ""), 0) + 1
    return JournalStats(
        total=n, wins=wins, losses=losses, win_rate=round(wins / n * 100, 1) if n else 0, total_r=total_r,
        avg_r=round(total_r / n, 2) if n else 0,
        plan_adherence=round(sum(1 for t in ts if t.get("followed_plan")) / n * 100, 1) if n else 0,
        top_emotion=max(emos, key=lambda k: emos[k]) if emos else None,
    )


# ---- Leaderboard ----
@router.get("/leaderboard", response_model=list[LeaderRow])
async def leaderboard(u: dict = Depends(member_user)):
    rows = await db.users.find({"disabled": {"$ne": True}, "role": {"$ne": "PENDING"}}, {"_id": 0, "id": 1, "name": 1, "points": 1, "badges": 1, "avatar": 1}).sort("points", -1).limit(50).to_list(50)
    return [LeaderRow(rank=i + 1, name=r["name"], points=r.get("points", 0), tier=tier_for(r.get("points", 0)),
                      badges=r.get("badges", []), avatar=r.get("avatar", "senang"), is_me=r["id"] == u["id"])
            for i, r in enumerate(rows)]


# ---- Card ----
@router.get("/card", response_model=Card)
async def card(u: dict = Depends(member_user)):
    mid = await ensure_member_id(u)
    role = u.get("role")
    variant = "founder" if role == "SUPER_ADMIN" else "mentor" if role == "ADMIN" else "member"
    level = {"founder": "FOUNDER", "mentor": "MENTOR"}.get(variant, tier_for(u.get("points", 0)).upper())
    st = effective_status(u)
    return Card(name=u["name"], member_id=mid, level=level, variant=variant,
                status_label={"founder": "FOUNDER", "mentor": "MENTOR"}.get(variant, "MEMBER"),
                started_at=aware(u.get("started_at") or u.get("created_at")), expires_at=aware(u.get("expires_at")),
                lifetime=st == "lifetime", badges=u.get("badges", []), avatar=u.get("avatar", "senang"),
                has_photo=bool(u.get("photo_path")), verify_url=verify_url(mid))


@router.get("/member/links", response_model=MemberLinks)
async def member_links(_: dict = Depends(member_user)):
    g = (await get_settings()).get("group_links") or {}
    return MemberLinks(whatsapp=g.get("whatsapp", ""), telegram=g.get("telegram", ""), discord=g.get("discord", ""))


# ---- AI Mentor ----
def _msg(m: dict) -> ChatMsg:
    return ChatMsg(id=m["id"], role=m["role"], content=m["content"], mode=m.get("mode", "chat"),
                   has_image=bool(m.get("has_image")), created_at=m["created_at"])


@router.get("/ai/messages", response_model=list[ChatMsg])
async def ai_history(u: dict = Depends(member_user)):
    ms = await db.ai_messages.find({"user_id": u["id"]}, {"_id": 0}).sort("created_at", -1).limit(60).to_list(60)
    return [_msg(m) for m in reversed(ms)]


@router.delete("/ai/messages", response_model=OkOut)
async def ai_clear(u: dict = Depends(member_user)):
    await db.ai_messages.delete_many({"user_id": u["id"]})  # user-initiated "clear my chat"
    return OkOut()


@router.post("/ai/chat", response_model=ChatMsg)
async def ai_chat(body: ChatIn, u: dict = Depends(member_user)):
    img = body.image_data_url
    if img:
        head = img.split(",", 1)[0].lower()
        if head not in ("data:image/png;base64", "data:image/jpeg;base64", "data:image/jpg;base64", "data:image/webp;base64"):
            raise HTTPException(400, "Gambar harus PNG, JPG, atau WEBP")
        if len(img) > 8 * 1024 * 1024:
            raise HTTPException(413, "Gambar terlalu besar (maks ±6 MB)")
    hist = await db.ai_messages.find({"user_id": u["id"]}, {"_id": 0, "role": 1, "content": 1}).sort("created_at", -1).limit(12).to_list(12)
    msgs = [{"role": "system", "content": ai.system_prompt(body.mode) + f"\nNama pengguna: {u['name']}."}]
    msgs += [{"role": m["role"], "content": m["content"]} for m in reversed(hist)]
    user_content: object = body.message
    if img:
        user_content = [{"type": "text", "text": body.message}, {"type": "image_url", "image_url": {"url": img, "detail": "high"}}]
    msgs.append({"role": "user", "content": user_content})
    reply = await ai.complete(msgs)
    t = now()
    um = {"id": str(uuid.uuid4()), "user_id": u["id"], "role": "user", "content": body.message, "mode": body.mode, "has_image": bool(img), "created_at": t}
    am = {"id": str(uuid.uuid4()), "user_id": u["id"], "role": "assistant", "content": reply, "mode": body.mode, "created_at": now()}
    await db.ai_messages.insert_many([dict(um), dict(am)])
    return _msg(am)
