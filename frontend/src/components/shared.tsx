import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Eye, EyeOff, Lock, ShieldAlert, Sparkles, CheckCircle2, XCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Block, QuizQuestion, QuizResult } from "@/lib/types";

// Official MPT logos (hosted on the asset CDN, CORS-enabled so the card export can embed them)
export const BRAND = {
  horizontal: "https://customer-assets-jt897jd0.emergentagent.net/job_mindset-plan-1--7rdk6394/artifacts/1e6fd41a1352b34e_mpt-logo-horizontal-transparan.webp",
  symbol: "https://customer-assets-jt897jd0.emergentagent.net/job_mindset-plan-1--7rdk6394/artifacts/7d2b9bf1518b5db6_mpt-simbol-transparan.png",
  vertical: "https://customer-assets-jt897jd0.emergentagent.net/job_mindset-plan-1--7rdk6394/artifacts/9c01ceaec9e5b26c_mpt-logo-vertikal-gelap.png",
  square: "https://customer-assets-jt897jd0.emergentagent.net/job_mindset-plan-1--7rdk6394/artifacts/e8b642f65f25886f_mpt-profil-grup-tiktok-1080.png",
};

/** Password field with show/hide (eye) toggle. */
export function PasswordInput({ className, ...p }: Omit<React.ComponentProps<typeof Input>, "type">) {
  const [show, setShow] = useState(false);
  const id = (p as { "data-testid"?: string })["data-testid"] ?? "password";
  return (
    <div className="relative">
      <Input {...p} type={show ? "text" : "password"} className={cn("pr-11", className)} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 transition-colors hover:text-teal" data-testid={`${id}-toggle-visibility`}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center shrink-0" data-testid="brand-logo-link">
      {compact ? <img src={BRAND.symbol} alt="Logo MPT" className="h-9 w-9 object-contain" />
        : <img src={BRAND.horizontal} alt="Mindset Plan Trader" className="h-12 w-auto object-contain sm:h-14" />}
    </Link>
  );
}

// Commander Arka (new design, rendered from NewArka.html character sheet)
const ARKA_IMG: Record<string, string> = {
  front: "/assets/arka/arka-depan.png",
  vision: "/assets/arka/arka-hologram.png",
  warning: "/assets/arka/arka-waspada.png",
  victory: "/assets/arka/arka-tinju.png",
  onboarding: "/assets/arka/arka-hormat.png",
  empty: "/assets/arka/arka-garuk.png",
};
export const arkaImg = (k: keyof typeof ARKA_IMG | string) => ARKA_IMG[k] ?? ARKA_IMG.vision;
export const emojiImg = (k: string) => `/assets/emoji/arka-emoji-${k}.png`;

export function ArkaBriefing({ text, title = "Briefing Commander Arka", pose = "vision" }: { text: string; title?: string; pose?: string }) {
  if (!text) return null;
  return (
    <div className="relative flex gap-4 overflow-hidden rounded-2xl border border-teal/30 bg-gradient-to-br from-[#0B1B38] to-[#081125] p-4 sm:p-5" data-testid="arka-briefing">
      <img src={arkaImg(pose)} alt="Commander Arka" className="h-24 w-20 shrink-0 object-contain sm:h-28 sm:w-24" />
      <div>
        <p className="text-[11px] font-bold tracking-[0.2em] text-teal uppercase">{title}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-200 italic">“{text}”</p>
      </div>
    </div>
  );
}

export function Locked({ title, desc, testid = "locked-feature" }: { title: string; desc?: string; testid?: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gold/25 bg-panel/90 p-6 text-center sm:p-10" data-testid={testid}>
      <div className="absolute inset-0 hex-bg opacity-60" />
      <div className="relative">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-bold text-gold">
          <Lock className="h-3.5 w-3.5" /> Khusus Member
        </span>
        <h3 className="mt-4 text-xl font-bold text-white">{title}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">{desc ?? "Fitur ini terbuka untuk member berbayar. Upgrade sekarang dan lanjutkan perjalanan Plan Warrior-mu."}</p>
        <Link to="/member/upgrade" className={cn(buttonVariants(), "mt-5 h-11 rounded-xl px-6 font-bold")} data-testid={`${testid}-upgrade-button`}>
          <Sparkles className="h-4 w-4" /> Upgrade ke Member
        </Link>
      </div>
    </div>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  return (
    <div className={cn("flex gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs leading-relaxed text-amber-200/90", className)} data-testid="disclaimer-box">
      <ShieldAlert className="h-5 w-5 shrink-0 text-amber-400" />
      <p><b>Disclaimer:</b> Seluruh konten MPT adalah edukasi, <b>bukan sinyal</b> atau ajakan membeli/menjual. Trading forex, emas, dan kripto berisiko tinggi dan dapat menyebabkan kehilangan seluruh modal. Keputusan dan risiko ada pada masing-masing trader.</p>
    </div>
  );
}

export function PageHead({ eyebrow, title, desc, right }: { eyebrow?: string; title: string; desc?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-rise">
      <div>
        {eyebrow && <p className="text-xs font-bold tracking-[0.22em] text-teal uppercase">{eyebrow}</p>}
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{title}</h1>
        {desc && <p className="mt-1.5 max-w-2xl text-sm text-slate-400">{desc}</p>}
      </div>
      {right}
    </div>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose-mpt">
      {blocks.map((b, i) =>
        b.type === "bullet" ? (
          <p key={i} className="!mb-2 flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />{b.text}</p>
        ) : (
          <p key={i}>{b.text}</p>
        ),
      )}
    </div>
  );
}

export function KeyPoints({ points }: { points: string[] }) {
  if (!points.length) return null;
  return (
    <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5" data-testid="key-points">
      <p className="text-xs font-bold tracking-[0.2em] text-gold uppercase">Poin Kunci</p>
      <ul className="mt-3 space-y-2">
        {points.map((p, i) => (
          <li key={i} className="flex gap-2 text-sm text-slate-200"><span className="text-gold">✦</span>{p}</li>
        ))}
      </ul>
    </div>
  );
}

export function Quiz({ questions, onSubmit, result, pending, testid = "quiz" }: {
  questions: QuizQuestion[]; onSubmit: (answers: number[]) => void; result?: QuizResult | null; pending?: boolean; testid?: string;
}) {
  const [ans, setAns] = useState<number[]>(() => questions.map(() => -1));
  useEffect(() => setAns(questions.map(() => -1)), [questions]);
  return (
    <div className="space-y-5" data-testid={testid}>
      {questions.map((q, qi) => (
        <div key={qi} className="rounded-xl border border-border bg-elev/60 p-4">
          <p className="font-semibold text-white">{qi + 1}. {q.q}</p>
          <div className="mt-3 grid gap-2">
            {q.options.map((o, oi) => {
              const chosen = ans[qi] === oi;
              const isCorrect = result && result.correct[qi] === oi;
              const isWrong = result && chosen && !isCorrect;
              return (
                <button
                  key={oi} type="button" disabled={!!result}
                  onClick={() => setAns((a) => a.map((v, i) => (i === qi ? oi : v)))}
                  data-testid={`${testid}-q${qi}-opt${oi}`}
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                    chosen ? "border-teal bg-teal/10 text-white" : "border-border text-slate-300 hover:border-teal/50",
                    isCorrect && "border-emerald-400 bg-emerald-400/10 text-emerald-200",
                    isWrong && "border-red-400 bg-red-400/10 text-red-200",
                  )}
                >
                  {isCorrect ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : isWrong ? <XCircle className="h-4 w-4 shrink-0" /> : <span className="h-4 w-4 shrink-0 rounded-full border border-current opacity-50" />}
                  {o}
                </button>
              );
            })}
          </div>
          {result?.explanations[qi] && <p className="mt-2 text-xs text-slate-400">💡 {result.explanations[qi]}</p>}
        </div>
      ))}
      {result ? (
        <div className={cn("rounded-xl p-4 text-sm font-semibold", result.passed ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300")} data-testid={`${testid}-result`}>
          Skor {result.score}/{result.total} — {result.passed ? "Lulus! Kerja bagus, Warrior." : "Belum lulus. Baca ulang materinya lalu coba lagi."}
          {!result.passed && <Button variant="outline" size="sm" className="ml-3" onClick={() => window.location.reload()} data-testid={`${testid}-retry-button`}>Coba lagi</Button>}
        </div>
      ) : (
        <Button className="h-11 rounded-xl px-6 font-bold" disabled={pending || ans.some((a) => a < 0)} onClick={() => onSubmit(ans)} data-testid={`${testid}-submit-button`}>
          {pending ? "Memeriksa…" : "Kirim jawaban"}
        </Button>
      )}
    </div>
  );
}

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallButton({ className }: { className?: string }) {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (window.matchMedia?.("(display-mode: standalone)").matches) return null;
  return (
    <div className={className}>
      <Button
        variant="outline" className="h-10 rounded-xl border-teal/40 text-teal hover:bg-teal/10" data-testid="install-app-button"
        onClick={async () => { if (evt) { await evt.prompt(); setEvt(null); } else setHelp((v) => !v); }}
      >
        <Download className="h-4 w-4" /> Install Aplikasi
      </Button>
      {help && (
        <p className="mt-2 max-w-xs text-xs text-slate-400" data-testid="install-help-text">
          Android (Chrome): menu ⋮ → <b>Tambahkan ke layar utama</b>. iPhone (Safari): tombol Bagikan → <b>Add to Home Screen</b>.
        </p>
      )}
    </div>
  );
}
