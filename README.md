# MPT Warrior v2 — Mindset Plan Trader

> **Focus on the Plan, Not the Panic.** · Kode komunitas: **No Plan, No Trade.**

Platform belajar trading komunitas MPT dengan model freemium: halaman publik, akun gratis (dengan cicipan & fitur bergembok), member berbayar, dan Admin HQ (Super Admin + Mentor). Bahasa antarmuka Indonesia, tema gelap emas/teal, mobile-first, dan bisa di-install sebagai aplikasi di HP (PWA).

---

## 1. Status fitur

### Tahap 1 — SELESAI
| Area | Fitur |
|---|---|
| Login & peran | Daftar/masuk email + password (bcrypt), sesi cookie httpOnly (JWT), lupa password via email, undangan anggota lama. Peran `SUPER_ADMIN`, `ADMIN` (Mentor), `WARRIOR`, `FOUNDER`, `PENDING`. Status langganan `none`, `pending_verification`, `active`, `suspended`, `expired`, `lifetime`. Semua rute member/admin dicek di server. |
| Publik | Beranda (4 pilar THE MPT WAY, cuplikan fitur, harga, CTA), Tentang MPT & Commander Arka, **Edisi Umum dibaca sebagai halaman web** (16 bagian dari PDF resmi) + tombol unduh PDF + kuis akhir 10 soal, kalender news (High impact), kalkulator risiko 1% & RRR, harga, verifikasi kartu, disclaimer. |
| Akun gratis | Dashboard dasar, profil, cicipan pelajaran **1.1 & 1.2**; fitur berbayar tampil bergembok + tombol upgrade. |
| Member | 6 bab modul (25 pelajaran dari PDF Edisi Member: Mindset, Shield, Map, **Sword, Chronicle, Med-Kit**), poin kunci, briefing Arka, kuis kecil per pelajaran, progres, bab berikutnya terbuka setelah semua kuis bab sebelumnya lulus, esai per bab dinilai AI lalu ditinjau mentor. Jurnal trading (emosi, kepatuhan plan, R-multiple, statistik). Kalkulator lot lengkap (risiko %, jarak SL, RRR, margin, leverage). Leaderboard + tier (Recruit 0–500, Elite Warrior 501–1500, Commander 1501–3000, Legendary Mentor 3001+) + badge. AI Mentor Commander Arka (chat, analisis gambar chart, psikologi). Kalender ekonomi lengkap (semua dampak + filter). Kartu anggota digital. Tautan grup (WA/Telegram/Discord) hanya untuk member aktif. |
| Harga & bayar | 3 paket (199.000 / 749.000 “Paling Laris” / 1.499.000 Lifetime) dengan harga per bulan, % hemat, dan selisih Lifetime vs 6 Bulan. Harga, rekening & e-wallet, tautan grup diubah dari Admin → Pengaturan (tanpa ubah kode). Alur manual: pilih paket → rekening → unggah bukti (JPG/PNG/WEBP, ≤5 MB, dicek magic bytes) → Menunggu Verifikasi → notifikasi Telegram admin → setujui/tolak dengan alasan → peran naik, tanggal dihitung otomatis (perpanjangan ditambah dari tanggal berlaku lama), kartu dibuat otomatis, email + Telegram ke member. |
| Kartu anggota | Landscape ID-1, desain mengikuti KTA (teal member, perak mentor, emas founder, maskot Arka, strip emas, stempel founder di belakang). Isi: nama, ID warrior `MPT-YY-NNNN` (founder `MPT-F-001`, mentor `MPT-M-001`), level, foto/emoji Arka, tanggal mulai & berlaku (“Seumur Hidup” untuk lifetime), badge. QR → halaman verifikasi publik (hijau Aktif / merah Kedaluwarsa / Tidak Ditemukan; tanpa WA/email). Unduh PNG (depan & belakang), PDF ukuran kartu, cetak. Ikut diperbarui otomatis saat diperpanjang. |
| Admin HQ | Ringkasan (member aktif, lifetime, akun gratis, pemasukan bulan ini, segera kedaluwarsa), antrean verifikasi bukti, daftar member (perpanjang +1/+6 bulan, lifetime, tangguhkan, aktifkan, nonaktifkan, ubah peran), kelola badge (Founding Member hanya bisa dicabut Super Admin), undang anggota lama (Lifetime + Founding Member, menghasilkan tautan undangan), penilaian esai (tinjau skor AI), pengaturan harga/rekening/tautan grup, **mode maintenance**. |
| Pengingat | Loop latar belakang tiap 6 jam: 3 hari sebelum masa aktif habis kirim email + Telegram dengan tombol perpanjang (sekali per tanggal berlaku). Admin juga bisa memicu manual. Lifetime tidak pernah kedaluwarsa otomatis. |
| PWA | `manifest.webmanifest`, service worker, tombol “Install Aplikasi” (Android) + petunjuk iPhone. |

### Tahap 2 — BELUM (lihat §8)
Bot Telegram & Discord grup (undangan sekali pakai, kick otomatis saat habis, status Ditangguhkan 7 hari saat keluar grup, AI Mentor di grup), referral, poster & arah news harian, sertifikat digital ber-QR, jurnal mingguan yang dinilai mentor, kode undangan.

---

## 2. Pilihan database: MongoDB (Atlas)

| Opsi | Gratis | Kelebihan | Kekurangan |
|---|---|---|---|
| **MongoDB Atlas (dipakai)** | M0 512 MB gratis selamanya | Dokumen fleksibel (modul, kuis, jurnal); driver async `motor`; sama persis dengan Mongo lokal/Docker sehingga mudah dipindah | Penyimpanan file tidak termasuk (bukti bayar disimpan di disk/volume server) |
| Supabase | 500 MB DB + 1 GB storage, proyek di-pause bila tidak aktif 7 hari | DB + auth + storage satu paket | Mengikat ke layanan Supabase (auth/storage), pause otomatis di paket gratis |
| Neon | 0.5 GB Postgres serverless | Postgres murni, branching | Hanya database — auth & storage perlu dibangun sendiri |

Logo resmi MPT dimuat dari CDN aset (konstanta `BRAND` di `frontend/src/components/shared.tsx`); saat pindah hosting, unduh keempat file logo ke `frontend/public/assets/` lalu ganti URL di `BRAND`. Maskot Commander Arka baru dirender dari NewArka.html ke `frontend/public/assets/arka` dan `assets/emoji`. Pembayaran QRIS: Super Admin mengunggah/mengganti gambar QRIS di Admin → Pengaturan.

Alasan: kode berjalan identik di laptop, VPS, Docker, maupun Atlas — cukup ganti `MONGO_URL`. Auth dibuat sendiri (tidak terikat vendor), file disimpan di folder `UPLOAD_DIR` (mount volume persisten saat deploy; bisa diganti S3/R2 di `backend/lib/uploads.py`).

---

## 3. Struktur proyek
```
backend/            FastAPI (Python 3.11)
  server.py         app + /api router + loop pengingat
  lib/              auth.py (hash, JWT, guard peran) · members.py (aktivasi, ID kartu, tier) · notify.py (Telegram, SMTP)
                    ai.py (Commander Arka, OpenAI-compatible) · uploads.py · reminders.py · db.py (indeks)
  routers/          auth · public · course · payments · member · admin
  models/schemas.py Model Pydantic (dicerminkan di frontend/src/lib/types.ts)
  content/          member_lessons.json, umum_sections.json (diekstrak dari PDF), quizzes.py
  scripts/extract_modules.py   ekstraktor PDF → JSON
  seed.py           pengaturan awal, modul, akun staf
frontend/           Vite + React 19 + TypeScript + Tailwind v4 + shadcn/ui
  src/pages/        Home, Public (tentang, blueprint, kalender, kalkulator, harga, verifikasi), Auth, member/*, Admin
  src/components/   PublicLayout, MemberLayout (sidebar desktop + bottom nav HP), MemberCard, PlanCards, shared
  public/           assets (logo, Arka, emoji), manifest, sw.js, downloads/ (PDF Edisi Umum)
docker-compose.yml  mongo + backend + frontend(nginx)
```

## 4. Menjalankan di komputer lokal
Prasyarat: Python 3.11+, Node 20+, Yarn, MongoDB (lokal atau Atlas).
```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements-prod.txt
cp .env.example .env        # isi JWT_SECRET, MONGO_URL, SEED_* , COOKIE_SECURE=false
python seed.py              # sekali: pengaturan + 6 modul + akun Super Admin & Mentor
uvicorn server:app --reload --port 8001

# Frontend (terminal lain)
cd frontend
yarn install
yarn dev                    # http://localhost:3000  (proxy /api → :8001 ada di vite.config.ts)
```
Atau semua sekaligus: `docker compose up -d --build` lalu `docker compose exec backend python seed.py` → buka http://localhost.

## 5. Deploy (tidak terikat satu platform)
Aturan utama: frontend dan `/api` harus **satu origin** (cookie sesi). Pilihan:
1. **VPS (Docker)**: `docker compose up -d --build` di server, pasang HTTPS (Caddy/Certbot) di depan port 80. Database bisa diganti Atlas dengan mengubah `MONGO_URL` dan menghapus service `mongo`.
2. **Render/Railway/Fly**: deploy `backend/` sebagai web service (`uvicorn server:app --host 0.0.0.0 --port $PORT`, tambahkan disk persisten untuk `UPLOAD_DIR`), deploy `frontend/` sebagai static site (`yarn build`, folder `dist`) dengan rewrite `/api/*` → URL backend dan `/*` → `/index.html`.
3. Set `PUBLIC_APP_URL` ke domain final (dipakai QR kartu & tautan email), `COOKIE_SECURE=true`, `CORS_ORIGINS` = domain final.
4. Telegram webhook (agar member bisa menautkan Telegram):
   `curl -X POST "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" -d url=https://DOMAIN/api/telegram/webhook -d secret_token=$TELEGRAM_WEBHOOK_SECRET`

## 6. Variabel lingkungan (backend/.env — contoh lengkap di `backend/.env.example`)
| Variabel | Wajib | Fungsi |
|---|---|---|
| `MONGO_URL`, `DB_NAME` | ✔ | Koneksi MongoDB |
| `JWT_SECRET` | ✔ | Kunci tanda tangan sesi |
| `PUBLIC_APP_URL` | ✔ | URL publik (QR, email, tombol Telegram) |
| `CORS_ORIGINS`, `COOKIE_SECURE`, `SESSION_DAYS` | | Web/sesi |
| `UPLOAD_DIR`, `UPLOAD_MAX_MB` | | Lokasi & batas file bukti/foto |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | untuk AI | AI Mentor & penilaian esai (OpenAI / Gemini / Claude via endpoint OpenAI-compatible) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_ADMIN_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET` | untuk Telegram | Notifikasi admin, pengingat member |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | untuk email | Email persetujuan, penolakan, reset, undangan, pengingat |
| `SEED_SUPER_ADMIN_PASSWORD`, `SEED_MENTOR_PASSWORD` | seed | Password awal akun staf (hanya saat dibuat) |

Tanpa kunci AI/Telegram/SMTP aplikasi tetap berjalan: fitur itu dilewati dan admin membagikan tautan undangan secara manual.

## 7. Skema database (koleksi MongoDB)
| Koleksi | Field utama |
|---|---|
| `users` | id, email (unik), name, password_hash, role, subscription_status, plan_id, started_at, expires_at, member_id, badges[], points, avatar, photo_path, whatsapp, telegram_chat_id, disabled, invite_token, legacy_member, reminder_sent_for, created_at |
| `settings` | id="main", plans[{id,name,months|null,price,highlight,tagline}], banks[{id,kind,provider,number,holder}], maintenance{enabled,message}, group_links{whatsapp,telegram,discord} |
| `payments` | id, user_id, plan_id, plan_name, amount, status pending/approved/rejected, reason, note, proof_path, created_at, reviewed_at, reviewed_by |
| `modules` | id m1–m6, order, title, subtitle, essay_question |
| `lessons` | id (m1-1…), module_id, code, title, blocks[{type,text}], key_points[], briefing, quiz[{q,options,answer,explanation}] |
| `progress` | user_id, lesson_id (unik), passed, score |
| `essays` | id, user_id, module_id, question, answer, ai_score, ai_feedback, final_score, mentor_feedback, status |
| `trades` | id, user_id, date, pair, direction, entry, stop_loss, take_profit, lot, result, r_multiple, pnl, emotion_before/after, followed_plan, notes |
| `ai_messages` | id, user_id, role, content, mode, has_image, created_at |
| `tokens` | token, user_id, kind reset/tg, expires_at (TTL) |
| `counters` | id (founder/mentor/member-YY), seq — penomoran ID kartu |

Logika akses: member = role WARRIOR/FOUNDER dengan status `active` (belum lewat `expires_at`) atau `lifetime`; ADMIN/SUPER_ADMIN selalu akses penuh. Status kedaluwarsa dihitung saat dibaca (tidak perlu cron).

Poin: lulus kuis pelajaran +20, catat trade +5, pembayaran pertama disetujui +100, esai = skor final mentor.

## 8. Langkah lanjutan (Tahap 2)
1. **Bot Telegram grup**: pakai bot yang sama (`TELEGRAM_BOT_TOKEN`). Saat approve (`routers/payments.py::approve`) panggil `createChatInviteLink` (member_limit=1, expire_date) dan kirim ke member. Tambahkan job di `lib/reminders.py` yang memanggil `banChatMember`+`unbanChatMember` saat `effective_status == expired` (kecuali lifetime). Tangani update `chat_member` (left/kicked) di `/api/telegram/webhook` → set `subscription_status="suspended"`, `suspended_until=+7 hari`; job menonaktifkan bila belum kembali. AI di grup: balas pesan yang menyebut bot dengan `lib/ai.complete`.
2. **Discord**: bot (discord.py) dengan role "Member"; pola sama via Gateway event `GUILD_MEMBER_REMOVE`.
3. **Referral**: field `referral_code` di users + `referred_by`; saat approve pembayaran pertama teman, `activate()` perpanjang pengajak (+mis. 1 bulan).
4. **Poster & arah news**: koleksi `posts` (gambar via `lib/uploads.py`), tab member + form admin.
5. **Sertifikat**: koleksi `certificates` (id, user_id, module/all, issued_at) + halaman verifikasi `/sertifikat/:id` seperti kartu.
6. **Jurnal mingguan dinilai mentor**: koleksi `weekly_journals` + antrean di Admin (pola `essays`).
7. Ganti data rekening contoh di Admin → Pengaturan, isi tautan grup, dan ganti password akun staf.

## 9. Keamanan
Password bcrypt; sesi JWT di cookie httpOnly + SameSite=Lax; setiap endpoint member/admin memakai dependency guard di `lib/auth.py`; bukti bayar hanya bisa dilihat admin; upload dibatasi tipe, ukuran, dan diverifikasi isi file; verifikasi publik hanya mengembalikan nama, ID, level, tanggal, status; lupa password tidak membocorkan apakah email terdaftar; kunci hanya dari variabel lingkungan.

## 10. Disclaimer
Konten MPT adalah edukasi, bukan sinyal. Trading berisiko tinggi.
