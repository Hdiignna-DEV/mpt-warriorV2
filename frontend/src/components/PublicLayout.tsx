import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Disclaimer, InstallButton, Logo } from "@/components/shared";
import { useMe } from "@/lib/hooks";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/tentang", label: "Tentang" },
  { to: "/blueprint", label: "Edisi Umum" },
  { to: "/kalender", label: "Kalender" },
  { to: "/kalkulator", label: "Kalkulator" },
  { to: "/harga", label: "Harga" },
  { to: "/verifikasi", label: "Verifikasi Kartu" },
];

export default function PublicLayout() {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-navy">
      <header className="sticky top-0 z-40 border-b border-slate-800/60 bg-navy/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} data-testid={`nav-${n.to.slice(1)}`}
                className={({ isActive }) => cn("rounded-lg px-3 py-2 text-sm transition-colors", isActive ? "text-gold" : "text-slate-300 hover:text-white")}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {me ? (
              <Link to="/member" className={cn(buttonVariants(), "h-10 rounded-xl font-bold")} data-testid="header-dashboard-button">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className={cn(buttonVariants({ variant: "ghost" }), "hidden h-10 sm:inline-flex")} data-testid="header-login-button">Masuk</Link>
                <Link to="/daftar" className={cn(buttonVariants(), "h-10 rounded-xl font-bold")} data-testid="header-register-button">Daftar Gratis</Link>
              </>
            )}
            <button className="grid h-10 w-10 place-items-center rounded-lg text-slate-300 lg:hidden" onClick={() => setOpen((v) => !v)} data-testid="mobile-menu-toggle" aria-label="Menu">
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="grid gap-1 border-t border-slate-800 px-4 py-3 lg:hidden" onClick={() => setOpen(false)}>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className="rounded-lg px-3 py-3 text-slate-200 hover:bg-panel" data-testid={`mobile-nav-${n.to.slice(1)}`}>{n.label}</NavLink>
            ))}
            {!me && <NavLink to="/login" className="rounded-lg px-3 py-3 text-slate-200 hover:bg-panel" data-testid="mobile-nav-login">Masuk</NavLink>}
          </nav>
        )}
      </header>
      <main><Outlet /></main>
      <footer className="mt-20 border-t border-slate-800/70 bg-panel/60">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo />
            <p className="font-heading text-lg font-bold text-white">“Focus on the Plan, Not the Panic.”</p>
            <p className="text-sm text-slate-400">Kode komunitas: <span className="font-bold text-gold">No Plan, No Trade.</span></p>
            <InstallButton />
          </div>
          <div className="grid content-start gap-2 text-sm">
            <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Jelajahi</p>
            {NAV.map((n) => <Link key={n.to} to={n.to} className="text-slate-400 hover:text-white">{n.label}</Link>)}
            <Link to="/disclaimer" className="text-slate-400 hover:text-white" data-testid="footer-disclaimer-link">Disclaimer</Link>
          </div>
          <Disclaimer />
        </div>
        <p className="pb-24 text-center text-xs text-slate-500 md:pb-8">© {new Date().getFullYear()} Mindset Plan Trader (MPT). Edukasi trading, bukan sinyal.</p>
      </footer>
    </div>
  );
}
