"""One-off extractor: turns the Blueprint PDFs (pdftotext raw output) into lesson JSON.

Usage: pdftotext member.pdf mraw.txt && python scripts/extract_modules.py mraw.txt member
The generated JSON lives in backend/content/ and is what seed.py loads.
"""
import json
import re
import sys
from pathlib import Path

NOISE = re.compile(r"^(©|THE PLAN WARRIOR BLUEPRINT|LANGKAH PERTAMA|\d+ · |[IVX]+ · |BAGIAN )")

MEMBER_TITLES = {
    "m1": ["1.1 Dari Spekulan Menjadi Pebisnis", "1.2 Anatomi Emosi: Tiga Serigala",
           "1.3 Hukum Probabilitas: Salah Bukan Gagal", "1.4 Disiplin sebagai Mata Uang"],
    "m2": ["2.1 Aturan Emas RPT 1%", "2.2 Margin dan Leverage", "2.3 Kalkulasi Lot Presisi",
           "2.4 Risk to Reward Ratio (RRR)", "2.5 Drawdown Management"],
    "m3": ["3.1 Market Structure: Membaca Arah", "3.2 Pivot Point: Pusat Gravitasi",
           "3.3 Support & Resistance: Zona Perang Buyer dan", "3.4 Kunci Atas & Kunci Bawah: Filter Momentum",
           "3.5 Analisis Multi-Timeframe:"],
    "m4": ["4.1 SOP Pre-Market Ritual", "4.2 Setup A: Rejection", "4.3 Setup B: Breakout + Retest",
           "4.4 Trigger Konfirmasi: Membaca Price Action", "4.5 Trade Management: BEP dan Partial TP"],
    "m5": ["5.1 Jurnaling Profesional", "5.2 Audit Jurnal Mingguan", "5.3 Scaling Up Plan"],
    "m6": ["6.1 Protokol Pasca-Margin Call", "6.2 Mengatasi Trauma Loss", "6.3 Recovery Roadmap"],
}
END_MARKERS = ["Ringkasan Modul", "Latihan Praktik", "Kunci Jawaban", "RINGKASAN MODUL"]

UMUM_TITLES = ["Selamat Datang, Warrior", "Profil Mindset Plan Trader", "Empat Pilar: THE MPT WAY",
               "Dari Spekulan Menjadi Pebisnis", "Tiga Serigala Emosi", "Hukum Probabilitas: Salah Bukan Gagal",
               "Disiplin sebagai Mata Uang", "Mengapa Risiko Datang Lebih Dulu", "Aturan Emas RPT 1%",
               "Drawdown: Jalan Turun Mudah, Naik Sulit", "Risk to Reward Ratio (RRR)", "Peta Sebelum Pertempuran",
               "Market Structure: Membaca Arah", "Support dan Resistance: Zona, Bukan Garis",
               "Rencana 7 Hari Plan Warrior", "Template Trading Plan", "Kuis Akhir: Seberapa Paham Kamu?"]


def find_body(lines, title, start, next_title=None):
    for i in range(start, len(lines)):
        if lines[i].strip().startswith(title) and ". . ." not in lines[i]:
            window = lines[i + 1:i + 60]
            if next_title and any(w.strip().startswith(next_title) for w in window):
                continue  # a listing/summary table, not the lesson body
            return i
    return -1


def clean_section(raw):
    paras, cur = [], []
    for ln in raw:
        s = ln.strip()
        if len(s) <= 3 or NOISE.match(s) or s.isdigit():
            if not s and cur:
                paras.append(" ".join(cur)); cur = []
            continue
        cur.append(s)
    if cur:
        paras.append(" ".join(cur))
    blocks, points, briefing = [], [], []
    mode = None
    for p in paras:
        if p.startswith("POIN KUNCI"):
            mode = "points"; continue
        if p.startswith("BRIEFING"):
            mode = "brief"; continue
        if "✦" in p:
            points += [x.strip() for x in p.split("✦") if len(x.strip()) > 10]
            mode = None; continue
        if mode == "brief" and len(p) > 30:
            briefing.append(p)
            if len(briefing) >= 2:
                mode = None
            continue
        if p[0] in "☐•▸➤✓✗-" and len(p) > 12:
            blocks.append({"type": "bullet", "text": p.lstrip("☐•▸➤✓✗- ").strip()}); continue
        if len(p) >= 60:
            blocks.append({"type": "p", "text": p})
    return blocks, points, " ".join(briefing)


def slug(t):
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:50]


def main(path, kind):
    lines = Path(path).read_text().splitlines()
    out_dir = Path(__file__).resolve().parent.parent / "content"
    out_dir.mkdir(exist_ok=True)
    if kind == "member":
        result = {}
        pos = 300
        for mid, titles in MEMBER_TITLES.items():
            lessons = []
            for idx, t in enumerate(titles):
                s = find_body(lines, t, pos, titles[idx + 1] if idx + 1 < len(titles) else None)
                nxt = find_body(lines, titles[idx + 1], s + 1) if idx + 1 < len(titles) else -1
                if nxt == -1:
                    nxt = next((j for j in range(s + 1, len(lines)) if any(lines[j].startswith(m) for m in END_MARKERS)), s + 600)
                blocks, points, brief = clean_section(lines[s + 1:nxt])
                lessons.append({"code": t.split(" ")[0], "title": t.split(" ", 1)[1].rstrip(":"),
                                "blocks": blocks, "key_points": points, "briefing": brief})
                pos = s + 1
            result[mid] = lessons
        (out_dir / "member_lessons.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))
    else:
        result = []
        pos = 150
        for idx, t in enumerate(UMUM_TITLES[:-1]):
            s = find_body(lines, t, pos, UMUM_TITLES[idx + 1])
            nxt = find_body(lines, UMUM_TITLES[idx + 1], s + 1)
            blocks, points, brief = clean_section(lines[s + 1:nxt])
            result.append({"slug": slug(t), "title": t, "blocks": blocks, "key_points": points, "briefing": brief})
            pos = s + 1
        (out_dir / "umum_sections.json").write_text(json.dumps(result, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
