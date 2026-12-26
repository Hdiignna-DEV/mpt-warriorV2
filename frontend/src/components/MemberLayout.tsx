import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { BookOpen, Bot, CalendarDays, Calculator, CreditCard, Home, LogOut, Shield, Trophy, TrendingUp, User, Sparkles, Wrench } from "lucide-react";
import { BRAND, InstallButton, Logo, emojiImg } from "@/components/shared";
import { STATUS_LABEL, useConfig, useMe } from "@/lib/hooks";
import { endSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const SIDE = [
  { to: "/member", label: "Dashboard", icon: Home, end: true },
  { to: "/member/modul", label: "Modul", icon: BookOpen },
  { to: "/member/jurnal", label: "Jurnal Trading", icon: TrendingUp },
  { to: "/member/kalkulator-lot", label: "Kalkulator Lot", icon: Calculator },
  { to: "/member/ai-mentor", label: "AI Mentor Arka", icon: Bot },
  { to: "/member/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/member/kalender", label: "Kalender Ekonomi", icon: CalendarDays },
  { to: "/member/kartu", label: "Kartu Anggota", icon: CreditCard },
  { to: "/member/profil", label: "Profil", icon: User },
];
const BOTTOM = [
  { to: "/member", label: "Home", icon: Home, end: true },
  { to: "/member/modul", label: "Modul", icon: BookOpen },
  { to: "/member/jurnal", label: "Jurnal", icon: TrendingUp },
  { to: "/member/ai-mentor", label: "Arka AI", icon: Bot },
  { to: "/member/kartu", label: "Kartu", icon: CreditCard },
];

export default function MemberLayout() {
  const { data: me, isLoading } = useMe();
  const { data: cfg } = useConfig();
  const loc = useLocation();
  if (isLoading) return <div className="grid min-h-screen place-items-center bg-navy"><img src={BRAND.symbol} className="h-16 animate-pulse" alt="" /></div>;
  if (!me) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  const isAdminArea = loc.pathname.startsWith("/admin");
  if (isAdminArea && !me.is_admin) return <Navigate to="/member" replace />;
  if (cfg?.maintenance.enabled && !me.is_admin) {
    return (
      <div className="grid min-h-screen place-items-center bg-navy p-6 text-center" data-testid="maintenance-screen">
        <div className="max-w-md space-y-4">
          <Wrench className="mx-auto h-12 w-12 text-gold" />
          <h1 className="text-2xl font-bold text-white">Mode Maintenance</h1>
          <p className="text-slate-400">{cfg.maintenance.message}</p>
          <button className="text-sm text-teal underline" onClick={() => endSession("/")} data-testid="maintenance-logout-button">Keluar</button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen bg-navy">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-800/80 bg-panel p-4 md:flex">
        <Logo />
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-border bg-elev/70 p-3" data-testid="sidebar-user-card">
          <img src={emojiImg(me.avatar)} alt="" className="h-10 w-10 rounded-lg bg-navy" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{me.name}</p>
            <p className={cn("text-xs", me.is_member ? "text-teal" : "text-gold")}>{me.is_admin ? (me.role === "SUPER_ADMIN" ? "Super Admin" : "Mentor") : STATUS_LABEL[me.subscription_status]}</p>
          </div>
        </div>
        <nav className="mt-4 grid gap-0.5 overflow-y-auto">
          {SIDE.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} data-testid={`side-nav-${n.to.split("/").pop()}`}
              className={({ isActive }) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors", isActive ? "bg-gold/10 text-gold" : "text-slate-300 hover:bg-elev hover:text-white")}>
              <n.icon className="h-4 w-4" />{n.label}
            </NavLink>
          ))}
          {me.is_admin && (
            <NavLink to="/admin" data-testid="side-nav-admin"
              className={({ isActive }) => cn("mt-2 flex items-center gap-3 rounded-lg border border-teal/30 px-3 py-2.5 text-sm", isActive ? "bg-teal/10 text-teal" : "text-teal hover:bg-teal/10")}>
              <Shield className="h-4 w-4" />Admin HQ
            </NavLink>
          )}
        </nav>
        <div className="mt-auto space-y-3 pt-4">
          {!me.is_member && (
            <Link to="/member/upgrade" className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-gold to-[#E5B53B] px-3 py-2.5 text-sm font-bold text-navy" data-testid="sidebar-upgrade-button">
              <Sparkles className="h-4 w-4" />Upgrade ke Member
            </Link>
          )}
          <InstallButton />
          <button onClick={() => endSession("/")} className="flex items-center gap-2 px-3 text-sm text-slate-400 hover:text-white" data-testid="logout-button">
            <LogOut className="h-4 w-4" />Keluar
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-800/60 bg-navy/85 px-4 py-3 backdrop-blur-xl md:hidden">
          <Logo compact />
          <div className="flex items-center gap-2">
            {me.is_admin && <Link to="/admin" className="rounded-lg border border-teal/40 px-3 py-1.5 text-xs text-teal" data-testid="mobile-admin-link">Admin</Link>}
            <Link to="/member/profil" data-testid="mobile-profile-link"><img src={emojiImg(me.avatar)} alt="Profil" className="h-9 w-9 rounded-lg bg-panel" /></Link>
            <button onClick={() => endSession("/")} className="grid h-9 w-9 place-items-center text-slate-400" data-testid="mobile-logout-button" aria-label="Keluar"><LogOut className="h-4 w-4" /></button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 md:pb-10"><Outlet /></main>
      </div>
      <nav className="fixed right-0 bottom-0 left-0 z-50 flex items-center justify-around border-t border-slate-800/80 bg-panel/90 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden">
        {BOTTOM.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} data-testid={`bottom-nav-${n.label.toLowerCase().replace(" ", "-")}`}
            className={({ isActive }) => cn("flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px]", isActive ? "text-gold" : "text-slate-400")}>
            <n.icon className="h-5 w-5" />{n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
