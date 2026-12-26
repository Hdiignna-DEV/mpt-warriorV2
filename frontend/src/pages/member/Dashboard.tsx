import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Bot, CalendarDays, Calculator, CreditCard, Lock, Trophy, TrendingUp, Clock, MessageCircle, Send } from "lucide-react";
import { ArkaBriefing, Disclaimer, PageHead } from "@/components/shared";
import { apiGet } from "@/lib/api";
import { ROLE_LABEL, STATUS_LABEL, tanggal, useMe } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { MemberLinks, ModuleOut, Payment } from "@/lib/types";

const TIERS = [["Recruit", 0], ["Elite Warrior", 501], ["Commander", 1501], ["Legendary Mentor", 3001]] as const;
const TILES = [
  { to: "/member/modul", icon: BookOpen, t: "Modul", d: "6 bab Blueprint", free: true },
  { to: "/member/jurnal", icon: TrendingUp, t: "Jurnal", d: "Emosi & R-multiple" },
  { to: "/member/kalkulator-lot", icon: Calculator, t: "Kalkulator Lot", d: "Lot, margin, leverage" },
  { to: "/member/ai-mentor", icon: Bot, t: "AI Mentor", d: "Commander Arka" },
  { to: "/member/leaderboard", icon: Trophy, t: "Leaderboard", d: "Poin & badge" },
  { to: "/member/kalender", icon: CalendarDays, t: "Kalender", d: "News ekonomi", free: true },
  { to: "/member/kartu", icon: CreditCard, t: "Kartu Anggota", d: "KTA + QR" },
];

export default function Dashboard() {
  const { data: me } = useMe();
  const { data: course } = useQuery({ queryKey: ["course"], queryFn: () => apiGet<ModuleOut[]>("/course") });
  const { data: pays } = useQuery({ queryKey: ["payments-mine"], queryFn: () => apiGet<Payment[]>("/payments/mine") });
  const { data: links } = useQuery({ queryKey: ["member-links"], queryFn: () => apiGet<MemberLinks>("/member/links"), enabled: !!me?.is_member });
  if (!me) return null;
  const lessons = (course ?? []).flatMap((m) => m.lessons);
  const done = lessons.filter((l) => l.completed).length;
  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const nextTier = TIERS.find(([, f]) => f > me.points);
  const pending = pays?.find((p) => p.status === "pending");
  const rejected = pays?.[0]?.status === "rejected" ? pays[0] : null;
  const daysLeft = me.expires_at ? Math.ceil((new Date(me.expires_at).getTime() - Date.now()) / 86400000) : null;

  return (
    <div className="space-y-6">
      <PageHead eyebrow={me.is_admin ? ROLE_LABEL[me.role] : STATUS_LABEL[me.subscription_status]} title={`Halo, ${me.name.split(" ")[0]}!`} desc="Focus on the Plan, Not the Panic." />
      {pending && <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200" data-testid="dashboard-pending-banner"><Clock className="h-5 w-5" />Bukti pembayaran paket {pending.plan_name} sedang <b>menunggu verifikasi</b> admin.</div>}
      {rejected && !pending && <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200" data-testid="dashboard-rejected-banner">Bukti pembayaran ditolak: {rejected.reason}. <Link to="/member/upgrade" className="underline">Unggah ulang</Link></div>}
      {me.subscription_status === "active" && daysLeft !== null && daysLeft <= 7 && (
        <div className="rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm text-gold" data-testid="dashboard-expiry-banner">Masa aktif berakhir dalam {daysLeft} hari ({tanggal(me.expires_at)}). <Link to="/member/upgrade" className="font-bold underline">Perpanjang</Link></div>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-3xl border border-slate-800 bg-panel p-6 lg:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-400">Progres modul</p>
              <p className="font-heading text-5xl font-black text-white" data-testid="dashboard-progress">{pct}%</p>
              <p className="text-sm text-slate-400">{done} dari {lessons.length} pelajaran lulus kuis</p>
            </div>
            <Link to="/member/modul" className="rounded-xl bg-gold px-5 py-3 text-sm font-bold text-navy" data-testid="dashboard-continue-button">Lanjut belajar →</Link>
          </div>
          <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-elev"><div className="h-full rounded-full bg-gradient-to-r from-teal to-gold transition-[width] duration-700" style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="rounded-3xl border border-gold/30 bg-gradient-to-br from-[#1C1405] to-panel p-6" data-testid="dashboard-points-card">
          <p className="text-sm text-slate-400">Poin & tier</p>
          <p className="font-heading text-4xl font-black text-gold">{me.points}</p>
          <p className="font-semibold text-white">{me.tier}</p>
          {nextTier && <p className="mt-1 text-xs text-slate-400">{nextTier[1] - me.points} poin lagi menuju {nextTier[0]}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">{me.badges.map((b) => <span key={b} className="rounded-full border border-gold/40 px-2 py-0.5 text-[11px] text-gold">★ {b}</span>)}</div>
        </div>
      </div>
      {!me.is_member && (
        <div className="flex flex-col gap-4 rounded-3xl border border-gold/30 bg-panel p-6 sm:flex-row sm:items-center sm:justify-between" data-testid="dashboard-upgrade-card">
          <div><p className="font-bold text-white">Kamu memakai akun gratis</p><p className="text-sm text-slate-400">Pelajaran 1.1 dan 1.2 sudah bisa kamu cicipi. Upgrade untuk membuka semua fitur bergembok.</p></div>
          <Link to="/member/upgrade" className="rounded-xl bg-gold px-5 py-3 text-center text-sm font-bold text-navy" data-testid="dashboard-upgrade-button">Lihat paket</Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {TILES.map((t) => {
          const locked = !me.is_member && !t.free;
          return (
            <Link key={t.to} to={t.to} data-testid={`dashboard-tile-${t.to.split("/").pop()}`}
              className={cn("group relative rounded-2xl border border-slate-800 bg-panel p-4 transition-transform duration-200 hover:-translate-y-1", locked && "opacity-80")}>
              {locked && <Lock className="absolute top-3 right-3 h-4 w-4 text-gold" />}
              <t.icon className="h-6 w-6 text-teal" />
              <p className="mt-3 font-semibold text-white">{t.t}</p>
              <p className="text-xs text-slate-400">{t.d}</p>
            </Link>
          );
        })}
      </div>
      {links && (links.whatsapp || links.telegram || links.discord) && (
        <div className="rounded-2xl border border-teal/30 bg-panel p-5" data-testid="dashboard-group-links">
          <p className="font-semibold text-white">Grup komunitas member</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {links.whatsapp && <a href={links.whatsapp} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm text-slate-200" data-testid="group-link-whatsapp"><MessageCircle className="h-4 w-4 text-emerald-400" />WhatsApp</a>}
            {links.telegram && <a href={links.telegram} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm text-slate-200" data-testid="group-link-telegram"><Send className="h-4 w-4 text-sky-400" />Telegram</a>}
            {links.discord && <a href={links.discord} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm text-slate-200" data-testid="group-link-discord"><MessageCircle className="h-4 w-4 text-indigo-400" />Discord</a>}
          </div>
        </div>
      )}
      <ArkaBriefing text="Sebelum membuka chart hari ini: cek kalender news, tulis plan, hitung lot 1%. Jika belum ada plan, tidak ada trade." pose="vision" />
      <Disclaimer />
    </div>
  );
}
