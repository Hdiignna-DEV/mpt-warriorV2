import { Link } from "react-router-dom";
import { Check, Crown, Flame } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { rupiah, useConfig, useMe } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { Plan } from "@/lib/types";

const PERKS = ["6 modul lengkap + kuis & progres", "AI Mentor Commander Arka", "Jurnal trading & kalkulator lot", "Kalender ekonomi lengkap", "Leaderboard, badge & kartu anggota digital", "Tautan grup komunitas member"];

export function perMonth(p: Plan) {
  return p.months ? Math.round(p.price / p.months / 1000) * 1000 : null;
}

export function PlanCards({ onSelect, selected }: { onSelect?: (p: Plan) => void; selected?: string }) {
  const { data: cfg, isError } = useConfig();
  const { data: me } = useMe();
  const plans = cfg?.plans ?? [];
  const monthly = plans.find((p) => p.months === 1);
  const six = plans.find((p) => p.months === 6);
  if (isError || !plans.length) return <div className="h-60 animate-pulse rounded-2xl bg-panel" data-testid="plans-loading" />;
  return (
    <div className="grid gap-5 md:grid-cols-3 md:items-stretch">
      {plans.map((p) => {
        const pm = perMonth(p);
        const saving = monthly && p.months && p.months > 1 ? Math.round((1 - p.price / (monthly.price * p.months)) * 100) : null;
        const isSel = selected === p.id;
        return (
          <div key={p.id} data-testid={`plan-card-${p.id}`}
            className={cn("relative flex flex-col rounded-3xl border bg-panel p-6 transition-transform duration-200 hover:-translate-y-1",
              p.highlight ? "border-gold/70 shadow-[0_0_30px_rgba(240,199,94,0.15)] md:-mt-4 md:pb-10" : "border-slate-800",
              isSel && "ring-2 ring-teal")}>
            {p.highlight && <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-xs font-bold text-navy"><Flame className="h-3.5 w-3.5" />Paling Laris</span>}
            {p.months === null && <Crown className="absolute top-6 right-6 h-6 w-6 text-gold" />}
            <p className="text-sm font-semibold tracking-wide text-slate-300">{p.name}</p>
            <p className="mt-3 font-heading text-4xl font-black text-white" data-testid={`plan-price-${p.id}`}>{rupiah(p.price)}</p>
            <p className="mt-1 text-sm text-teal" data-testid={`plan-permonth-${p.id}`}>
              {pm ? `≈ ${rupiah(pm)} / bulan` : "Sekali bayar, tidak pernah kedaluwarsa"}
            </p>
            <p className="mt-3 text-sm text-slate-400">{p.tagline}</p>
            {saving !== null && saving > 0 && monthly && (
              <p className="mt-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">Hemat ±{saving}% dibanding {p.months}× bulanan ({rupiah(monthly.price * (p.months ?? 1))})</p>
            )}
            {p.months === null && six && (
              <p className="mt-2 rounded-lg bg-gold/10 px-3 py-2 text-xs text-gold" data-testid="lifetime-diff">
                Hanya selisih {rupiah(p.price - six.price)} dari paket 6 Bulan — setara 2× paket 6 Bulan, tapi aksesnya selamanya.
              </p>
            )}
            <ul className="mt-5 space-y-2 text-sm text-slate-300">
              {PERKS.map((k) => <li key={k} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-teal" />{k}</li>)}
            </ul>
            <div className="mt-auto pt-6">
              {onSelect ? (
                <button onClick={() => onSelect(p)} data-testid={`plan-select-${p.id}`}
                  className={cn(buttonVariants({ variant: p.highlight || isSel ? "default" : "outline" }), "h-11 w-full rounded-xl font-bold")}>
                  {isSel ? "Dipilih" : "Pilih paket"}
                </button>
              ) : (
                <Link to={me ? `/member/upgrade?plan=${p.id}` : `/daftar?plan=${p.id}`} data-testid={`plan-cta-${p.id}`}
                  className={cn(buttonVariants({ variant: p.highlight ? "default" : "outline" }), "h-11 w-full rounded-xl font-bold")}>
                  Pilih {p.name}
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
