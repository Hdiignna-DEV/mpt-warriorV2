# MPT Warrior v2 — SPEC

Freemium trading-education community site (Bahasa Indonesia, dark gold/teal, mobile-first PWA).
Stack: FastAPI + MongoDB (motor) backend under /api; Vite React 19 + Tailwind v4 + shadcn frontend.

## Roles & access (enforced server-side in backend/lib/auth.py)
- Guest: public pages (/, /tentang, /blueprint, /kalender [High impact only], /kalkulator, /harga, /verifikasi[/:id], /disclaimer).
- Free account (role PENDING, status none/pending_verification): dashboard, profile, lessons m1-1 & m1-2 only; other features show lock + upgrade CTA (API returns 403).
- Member: role WARRIOR/FOUNDER with subscription_status active (not past expires_at) or lifetime. Expiry is computed at read time.
- Admin: ADMIN (Mentor) & SUPER_ADMIN (owner). Only SUPER_ADMIN saves settings, changes roles, removes Founding Member badge.
- Maintenance mode (settings.maintenance.enabled) → 503 on member APIs for non-admins + maintenance screen.

## Auth
Email + password (bcrypt), JWT in httpOnly cookie `mpt_session`. Forgot/reset via SMTP email token. Invite tokens (/undangan/:token) for legacy members.

## Data model (collections)
users{id,email,name,password_hash,role,subscription_status,plan_id,started_at,expires_at,member_id,badges[],points,avatar,photo_path,whatsapp,telegram_chat_id,disabled,invite_token,reminder_sent_for}
settings{id:"main",plans[],banks[],maintenance{},group_links{}} · payments{id,user_id,plan_id,amount,status,reason,proof_path,...}
modules{id m1..m6,order,title,subtitle,essay_question} · lessons{id m1-1..,module_id,code,title,blocks[],key_points[],briefing,quiz[{q,options,answer,explanation}]}
progress{user_id,lesson_id,passed} · essays{id,user_id,module_id,answer,ai_score,final_score,status} · trades{...} · ai_messages{...} · tokens{token,kind reset|tg,expires_at TTL} · counters

## Key flows
1. Register → free dashboard → lesson 1.1 quiz (+20 pts).
2. /member/upgrade: pick plan → bank list → upload proof (JPG/PNG/WEBP ≤5MB, magic-byte check) → pending_verification → Telegram admin alert.
3. Admin /admin/pembayaran: view proof → approve (role→WARRIOR, dates from plan, extends from current expiry, member_id MPT-YY-NNNN, email/TG) or reject with reason.
4. Card /member/kartu: ID-1 front/back, QR → /verifikasi/{member_id}; PNG/PDF/print. Verify page shows only name/ID/level/dates/status.
5. Course: module N+1 unlocks when all lesson quizzes of module N pass. Module essay graded by AI (if AI_API_KEY) then mentor review.
6. Reminders: background loop every 6h, 3 days before expiry, email + Telegram, idempotent per expiry; admin can trigger manually.
7. Invite legacy member: admin form → lifetime + Founding Member badge, role FOUNDER, returns invite link.

## Seed
`python seed.py` (idempotent): settings (prices 199k/749k/1.499k), 6 modules/25 lessons from content/member_lessons.json, two staff accounts. Lesson content extracted from the official Edisi Member PDF by scripts/extract_modules.py; Edisi Umum from content/umum_sections.json.

## Not in phase 1 (phase 2): Telegram/Discord group bots (auto kick/join), referral, daily posters, certificates, mentor-graded weekly journal.

## Update 2 (iteration 2)
- Password show/hide eye toggle on all password fields (PasswordInput in components/shared.tsx; testid `<input-testid>-toggle-visibility`).
- QRIS payment: Super Admin uploads/replaces/removes QRIS image in Admin → Pengaturan (POST/DELETE /api/admin/qris). Public image at GET /api/public/qris; PublicConfig.qris_url. Upgrade page shows method switch QRIS / Transfer when QRIS exists; payments store `method` (qris|transfer).
- Branding: official logos from asset CDN (BRAND in shared.tsx). Old Arka removed; new Arka PNGs rendered from NewArka.html in public/assets/arka (depan, hormat, hologram, waspada, tinju, garuk) and emoji heads in public/assets/emoji (netral, senang, bingung, kaget, khawatir, tenang, waspada, semangat). Avatar "kedip" replaced by "khawatir".
