import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BadgeCheck, CircleX, Download, Search, ShieldQuestion } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArkaBriefing, Blocks, Disclaimer, KeyPoints, PageHead, Quiz, arkaImg, emojiImg } from "@/components/shared";
import { PlanCards } from "@/components/PlanCards";
import { PILLARS } from "@/pages/Home";
import { apiGet, apiPost } from "@/lib/api";
import { tanggal } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { BlueprintSection, CalendarOut, QuizQuestion, QuizResult, VerifyOut } from "@/lib/types";

const Wrap = ({ children }: { children: React.ReactNode }) => <div className="mx-auto max-w-6xl px-4 py-10">{children}</div>;

export function About() {
  return (
    <Wrap>
      <PageHead eyebrow="Tentang" title="Mindset Plan Trader (MPT)" desc="Komunitas edukasi trading yang membangun trader disiplin, satu rencana dalam satu waktu." />
      <div className="grid gap-6 md:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4 rounded-3xl border border-slate-800 bg-panel p-6 text-slate-300 sm:p-8">
          <p>MPT lahir dari keyakinan sederhana: <b className="text-white">trading adalah bisnis</b>. Pebisnis tidak masuk pasar karena rumor atau FOMO, melainkan karena rencana tertulis, risiko yang terhitung, dan disiplin menjalankannya.</p>
          <p>Kami tidak menjual sinyal. Kami melatih cara berpikir, cara merencanakan, dan cara bertahan — melalui modul <i>The Plan Warrior Blueprint</i>, jurnal, mentor, dan komunitas.</p>
          <p className="font-heading text-xl font-bold text-gold">“Focus on the Plan, Not the Panic.”</p>
          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            {PILLARS.map((p) => (
              <div key={p.name} className="rounded-xl border border-border bg-elev/60 p-4">
                <p.icon className={cn("h-5 w-5", p.color)} /><p className="mt-2 font-semibold text-white">{p.name}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-3xl border border-teal/30 bg-gradient-to-b from-[#0B1B38] to-panel p-6 sm:p-8" data-testid="arka-profile">
          <img src={arkaImg("onboarding")} alt="Commander Arka" className="mx-auto h-64 object-contain animate-float" />
          <h2 className="mt-4 text-2xl font-bold text-white">Commander Arka</h2>
          <p className="text-sm text-teal">Maskot & pemandu briefing MPT</p>
          <p className="mt-3 text-sm text-slate-400">Arka adalah komandan tenang di balik visor biru. Ia membuka setiap pelajaran dengan briefing, mengingatkan aturan risiko, dan — sebagai AI Mentor — menemani member menganalisis chart dan mengelola emosi.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["senang", "tenang", "semangat", "waspada", "khawatir"].map((e) => <img key={e} src={emojiImg(e)} alt={e} className="h-12 w-12 rounded-lg bg-navy" />)}
          </div>
        </div>
      </div>
      <Disclaimer className="mt-8" />
    </Wrap>
  );
}

export function Blueprint() {
  const { data } = useQuery({ queryKey: ["blueprint"], queryFn: () => apiGet<{ sections: BlueprintSection[] }>("/public/blueprint") });
  const { data: quiz } = useQuery({ queryKey: ["blueprint-quiz"], queryFn: () => apiGet<QuizQuestion[]>("/public/blueprint/quiz") });
  const [active, setActive] = useState(0);
  const submit = useMutation({ mutationFn: (answers: number[]) => apiPost<QuizResult>("/public/blueprint/quiz", { answers }) });
  const sections = data?.sections ?? [];
  const isQuiz = active === sections.length;
  const s = sections[active];
  return (
    <Wrap>
      <PageHead eyebrow="Edisi Umum · Panduan Dasar" title="The Plan Warrior Blueprint"
        desc="Kenali MPT, Warrior Mindset, The Shield, The Map, rencana 7 hari, template trading plan, dan kuis akhir 10 soal."
        right={<a href="/downloads/MPT_Plan-Warrior-Blueprint_Edisi-Umum.pdf" download className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-xl border-gold/40 text-gold")} data-testid="blueprint-pdf-download"><Download className="h-4 w-4" />Unduh PDF</a>} />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <nav className="flex gap-2 overflow-x-auto pb-2 lg:sticky lg:top-24 lg:h-fit lg:flex-col lg:overflow-visible" data-testid="blueprint-toc">
          {sections.map((x, i) => (
            <button key={x.slug} onClick={() => setActive(i)} data-testid={`blueprint-toc-${i}`}
              className={cn("shrink-0 rounded-lg px-3 py-2 text-left text-sm transition-colors", i === active ? "bg-gold/10 text-gold" : "text-slate-400 hover:text-white")}>
              <span className="mr-2 font-mono text-xs opacity-60">{String(i + 1).padStart(2, "0")}</span>{x.title}
            </button>
          ))}
          <button onClick={() => setActive(sections.length)} data-testid="blueprint-toc-quiz"
            className={cn("shrink-0 rounded-lg px-3 py-2 text-left text-sm font-semibold", isQuiz ? "bg-teal/10 text-teal" : "text-teal/80")}>✦ Kuis Akhir (10 soal)</button>
        </nav>
        <article className="min-w-0 space-y-6 rounded-3xl border border-slate-800 bg-panel p-5 sm:p-8" data-testid="blueprint-article">
          {isQuiz ? (
            <>
              <h2 className="text-2xl font-bold text-white">Kuis Akhir: Seberapa Paham Kamu?</h2>
              {quiz && <Quiz questions={quiz} onSubmit={(a) => submit.mutate(a)} result={submit.data} pending={submit.isPending} testid="blueprint-quiz" />}
              {submit.data?.passed && <ArkaBriefing pose="victory" title="Selamat, Warrior" text="Fondasimu sudah kuat. Lanjutkan ke Edisi Member untuk enam modul lengkap, jurnal, dan mentoring." />}
            </>
          ) : s ? (
            <>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">{s.title}</h2>
              <ArkaBriefing text={s.briefing} />
              <Blocks blocks={s.blocks} />
              <KeyPoints points={s.key_points} />
              <div className="flex justify-between pt-2">
                <Button variant="ghost" disabled={active === 0} onClick={() => setActive(active - 1)} data-testid="blueprint-prev-button">← Sebelumnya</Button>
                <Button onClick={() => { setActive(active + 1); window.scrollTo({ top: 0 }); }} data-testid="blueprint-next-button">Berikutnya →</Button>
              </div>
            </>
          ) : <div className="h-64 animate-pulse rounded-xl bg-elev" />}
        </article>
      </div>
    </Wrap>
  );
}

const IMPACT: Record<string, string> = { High: "bg-red-500/15 text-red-300 border-red-500/30", Medium: "bg-amber-500/15 text-amber-300 border-amber-500/30", Low: "bg-slate-500/15 text-slate-300 border-slate-500/30", Holiday: "bg-slate-500/15 text-slate-400 border-slate-500/30" };

export function CalendarView() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["calendar"], queryFn: () => apiGet<CalendarOut>("/calendar") });
  const [impact, setImpact] = useState("all");
  const [cur, setCur] = useState("all");
  const events = useMemo(() => (data?.events ?? []).filter((e) => (impact === "all" || e.impact === impact) && (cur === "all" || e.country === cur)), [data, impact, cur]);
  const currencies = useMemo(() => Array.from(new Set((data?.events ?? []).map((e) => e.country))).sort(), [data]);
  const byDay = useMemo(() => {
    const m = new Map<string, typeof events>();
    events.forEach((e) => { const k = new Date(e.date).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }); m.set(k, [...(m.get(k) ?? []), e]); });
    return [...m.entries()];
  }, [events]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {data?.full && ["all", "High", "Medium", "Low"].map((i) => (
          <button key={i} onClick={() => setImpact(i)} data-testid={`calendar-impact-${i.toLowerCase()}`} className={cn("rounded-full border px-3 py-1.5 text-xs", impact === i ? "border-gold bg-gold/10 text-gold" : "border-border text-slate-400")}>{i === "all" ? "Semua dampak" : i}</button>
        ))}
        <select value={cur} onChange={(e) => setCur(e.target.value)} className="rounded-full border border-border bg-panel px-3 py-1.5 text-xs text-slate-300" data-testid="calendar-currency-filter">
          <option value="all">Semua mata uang</option>
          {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {!data?.full && (
        <p className="rounded-xl border border-gold/25 bg-gold/5 p-3 text-sm text-gold" data-testid="calendar-public-note">Versi publik menampilkan news berdampak tinggi saja. <Link to="/harga" className="underline">Member</Link> melihat semua level dampak + filter.</p>
      )}
      {isLoading && <div className="h-40 animate-pulse rounded-2xl bg-panel" />}
      {(isError || (data && !data.events.length)) && <p className="rounded-xl border border-border bg-panel p-6 text-center text-slate-400" data-testid="calendar-empty">Data kalender belum tersedia saat ini. Coba lagi nanti.</p>}
      {byDay.map(([day, evs]) => (
        <div key={day} className="overflow-hidden rounded-2xl border border-slate-800 bg-panel">
          <p className="border-b border-slate-800 bg-elev/60 px-4 py-2.5 text-sm font-semibold text-white">{day}</p>
          <div className="divide-y divide-slate-800/70">
            {evs.map((e, i) => (
              <div key={i} className="grid grid-cols-[56px_48px_1fr] items-center gap-3 px-4 py-3 text-sm sm:grid-cols-[64px_56px_1fr_90px_90px]" data-testid="calendar-event-row">
                <span className="font-mono text-xs text-slate-400">{new Date(e.date).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
                <span className="font-mono text-xs font-bold text-teal">{e.country}</span>
                <span className="flex items-center gap-2 text-slate-200"><span className={cn("rounded border px-1.5 py-0.5 text-[10px]", IMPACT[e.impact] ?? IMPACT.Low)}>{e.impact}</span>{e.title}</span>
                <span className="hidden text-xs text-slate-400 sm:block">F: {e.forecast || "-"}</span>
                <span className="hidden text-xs text-slate-400 sm:block">P: {e.previous || "-"}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      {data?.source && <p className="text-xs text-slate-500">Sumber: {data.source}. Waktu ditampilkan dalam zona waktu perangkatmu.</p>}
    </div>
  );
}

export function CalendarPage() {
  return <Wrap><PageHead eyebrow="Kalender News Ekonomi" title="Minggu ini di market" desc="Cek news berdampak tinggi sebelum menyusun plan. No Plan, No Trade." /><CalendarView /></Wrap>;
}

export function RiskCalc() {
  const [equity, setEquity] = useState("1000");
  const [pct, setPct] = useState("1");
  const [sl, setSl] = useState("20");
  const [tp, setTp] = useState("40");
  const risk = (+equity || 0) * (+pct || 0) / 100;
  const rrr = +sl > 0 ? (+tp || 0) / +sl : 0;
  return (
    <Wrap>
      <PageHead eyebrow="Kalkulator Risiko" title="Berapa yang siap kamu risikokan?" desc="Versi sederhana: risiko per trade dan Risk to Reward Ratio. Member mendapat kalkulator lot lengkap (lot, margin, leverage)." />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="grid gap-4 rounded-3xl border border-slate-800 bg-panel p-6">
          {[["Equity (USD)", equity, setEquity, "risk-equity-input"], ["Risiko per trade (%)", pct, setPct, "risk-percent-input"], ["Jarak Stop Loss (pips)", sl, setSl, "risk-sl-input"], ["Jarak Take Profit (pips)", tp, setTp, "risk-tp-input"]].map(([l, v, f, id]) => (
            <div key={id as string} className="grid gap-1.5"><Label>{l as string}</Label>
              <Input type="number" inputMode="decimal" value={v as string} onChange={(e) => (f as (s: string) => void)(e.target.value)} data-testid={id as string} className="h-11" /></div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="rounded-3xl border border-gold/30 bg-gold/5 p-6"><p className="text-sm text-slate-400">Risiko maksimal per trade</p><p className="font-heading text-4xl font-black text-gold" data-testid="risk-amount-result">${risk.toFixed(2)}</p>{+pct > 1 && <p className="mt-2 text-sm text-red-300">⚠️ Melebihi aturan emas MPT (maks 1%).</p>}</div>
          <div className="rounded-3xl border border-teal/30 bg-teal/5 p-6"><p className="text-sm text-slate-400">Risk to Reward Ratio</p><p className="font-heading text-4xl font-black text-teal" data-testid="risk-rrr-result">1:{rrr.toFixed(2)}</p><p className={cn("mt-2 text-sm", rrr >= 2 ? "text-emerald-300" : "text-red-300")}>{rrr >= 2 ? "✓ Memenuhi RRR minimal 1:2" : "✗ Di bawah RRR minimal 1:2 — pertimbangkan skip."}</p></div>
          <p className="text-xs text-slate-500">Potensi profit: ${(risk * rrr).toFixed(2)}. Win rate impas untuk RRR ini: {rrr > 0 ? (100 / (1 + rrr)).toFixed(1) : "-"}%.</p>
        </div>
      </div>
    </Wrap>
  );
}

export function Pricing() {
  return (
    <Wrap>
      <PageHead eyebrow="Harga" title="Pilih paket Plan Warrior-mu" desc="Pembayaran manual via transfer bank / e-wallet, diverifikasi admin. Akses terbuka otomatis setelah disetujui." />
      <div className="pt-4"><PlanCards /></div>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[["1. Pilih paket", "Daftar/masuk, lalu pilih paket yang cocok."], ["2. Transfer & unggah bukti", "Transfer ke rekening resmi MPT dan unggah foto bukti."], ["3. Diverifikasi admin", "Setelah disetujui, akses member & kartu anggota aktif otomatis."]].map(([t, d]) => (
          <div key={t} className="rounded-2xl border border-slate-800 bg-panel p-5"><p className="font-semibold text-white">{t}</p><p className="mt-1 text-sm text-slate-400">{d}</p></div>
        ))}
      </div>
      <Disclaimer className="mt-8" />
    </Wrap>
  );
}

export function Verify() {
  const { id } = useParams();
  const nav = useNavigate();
  const [q, setQ] = useState(id ?? "");
  const { data, isLoading } = useQuery({ queryKey: ["verify", id], queryFn: () => apiGet<VerifyOut>(`/verify/${encodeURIComponent(id!)}`), enabled: !!id });
  const st = data?.status;
  return (
    <Wrap>
      <PageHead eyebrow="Verifikasi Kartu Anggota" title="Cek keaslian KTA MPT" desc="Pindai QR di kartu atau masukkan ID Warrior (contoh: MPT-26-0001)." />
      <form className="flex max-w-lg gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim()) nav(`/verifikasi/${q.trim().toUpperCase()}`); }}>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="MPT-26-0001" className="h-12 font-mono uppercase" data-testid="verify-id-input" />
        <Button type="submit" className="h-12 rounded-xl px-5" data-testid="verify-submit-button"><Search className="h-4 w-4" />Cek</Button>
      </form>
      {isLoading && <div className="mt-6 h-40 max-w-lg animate-pulse rounded-2xl bg-panel" />}
      {data && (
        <div className={cn("mt-6 max-w-lg rounded-3xl border p-6", st === "aktif" ? "border-emerald-400/50 bg-emerald-500/5" : st === "kedaluwarsa" ? "border-red-400/50 bg-red-500/5" : "border-slate-600 bg-panel")} data-testid="verify-result">
          <div className="flex items-center gap-3">
            {st === "aktif" ? <BadgeCheck className="h-10 w-10 text-emerald-400" /> : st === "kedaluwarsa" ? <CircleX className="h-10 w-10 text-red-400" /> : <ShieldQuestion className="h-10 w-10 text-slate-400" />}
            <p className={cn("text-2xl font-black", st === "aktif" ? "text-emerald-400" : st === "kedaluwarsa" ? "text-red-400" : "text-slate-300")} data-testid="verify-status">
              {st === "aktif" ? "AKTIF" : st === "kedaluwarsa" ? "KEDALUWARSA" : "TIDAK DITEMUKAN"}
            </p>
          </div>
          {data.found && (
            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-2"><dt className="text-slate-500">Nama</dt><dd className="text-lg font-bold text-white" data-testid="verify-name">{data.name}</dd></div>
              <div><dt className="text-slate-500">ID Warrior</dt><dd className="font-mono text-teal">{data.member_id}</dd></div>
              <div><dt className="text-slate-500">Level</dt><dd className="text-white">{data.level}</dd></div>
              <div><dt className="text-slate-500">Tanggal mulai</dt><dd className="text-white">{tanggal(data.started_at)}</dd></div>
              <div><dt className="text-slate-500">Berlaku sampai</dt><dd className="text-white">{data.lifetime ? "Seumur Hidup" : tanggal(data.expires_at)}</dd></div>
            </dl>
          )}
        </div>
      )}
    </Wrap>
  );
}

export function DisclaimerPage() {
  return (
    <Wrap>
      <PageHead eyebrow="Disclaimer" title="Edukasi, bukan sinyal" />
      <div className="max-w-3xl space-y-4 rounded-3xl border border-slate-800 bg-panel p-6 text-slate-300 sm:p-8">
        <p>Seluruh materi, modul, AI Mentor, kalkulator, kalender, dan diskusi di Mindset Plan Trader (MPT) disediakan <b className="text-white">untuk tujuan edukasi</b>. MPT tidak memberikan sinyal, rekomendasi beli/jual, maupun jaminan profit.</p>
        <p>Trading forex, emas, indeks, dan aset kripto mengandung <b className="text-white">risiko tinggi</b>, termasuk kemungkinan kehilangan seluruh modal. Leverage dapat memperbesar keuntungan maupun kerugian.</p>
        <p>Setiap keputusan trading adalah tanggung jawab pribadi masing-masing trader. Gunakan hanya dana yang siap kamu risikokan, dan selalu patuhi aturan risiko maksimal 1% per trade.</p>
        <p>Kartu anggota MPT adalah identitas komunitas, bukan lisensi, sertifikasi profesi, atau izin trading.</p>
      </div>
    </Wrap>
  );
}
