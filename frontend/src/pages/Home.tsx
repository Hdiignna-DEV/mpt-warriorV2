import { Link } from "react-router-dom";
import { ArrowRight, Brain, ClipboardList, ShieldCheck, Swords, BookOpen, Bot, Calculator, CreditCard, Trophy, TrendingUp, CalendarDays, Lock } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Disclaimer, arkaImg } from "@/components/shared";
import { PlanCards } from "@/components/PlanCards";
import { cn } from "@/lib/utils";

export const PILLARS = [
  { icon: Brain, name: "Mindset", desc: "Trading adalah bisnis, bukan judi. Kenali dan jinakkan Tiga Serigala: Greed, Fear, Hope.", color: "text-teal" },
  { icon: ClipboardList, name: "Plan", desc: "No Plan, No Trade. Setiap entry punya alasan tertulis, level invalidasi, dan target.", color: "text-gold" },
  { icon: ShieldCheck, name: "Risk Management", desc: "Risiko maksimal 1% equity per trade, RRR minimal 1:2. Perisai datang sebelum pedang.", color: "text-teal" },
  { icon: Swords, name: "Discipline", desc: "Konsisten menjalankan plan, menulis jurnal, dan cooling off setelah dua loss beruntun.", color: "text-gold" },
];

const FEATURES = [
  { icon: BookOpen, t: "6 Modul Blueprint", d: "Mindset, Shield, Map, Sword, Chronicle, Med-Kit — pelajaran pendek + kuis.", lock: true },
  { icon: Bot, t: "AI Mentor Commander Arka", d: "Tanya materi, analisis gambar chart, dan pendampingan psikologi trading.", lock: true },
  { icon: TrendingUp, t: "Jurnal Trading", d: "Catat emosi, kepatuhan plan, dan R-multiple setiap trade.", lock: true },
  { icon: Calculator, t: "Kalkulator Risiko", d: "Hitung risiko 1% & RRR gratis. Versi lengkap: lot, margin, leverage.", lock: false },
  { icon: CalendarDays, t: "Kalender Ekonomi", d: "News berdampak tinggi minggu ini. Member melihat semua level dampak.", lock: false },
  { icon: Trophy, t: "Leaderboard & Badge", d: "Recruit → Elite Warrior → Commander → Legendary Mentor.", lock: true },
  { icon: CreditCard, t: "Kartu Anggota Digital", d: "KTA dengan QR verifikasi, unduh PNG/PDF, dan bisa dicetak.", lock: true },
];

export default function Home() {
  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?crop=entropy&cs=srgb&fm=jpg&q=60&w=1600')] bg-cover bg-center opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-navy/90 via-navy/95 to-navy" />
        <div className="absolute inset-0 hex-bg" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-14 pb-16 md:grid-cols-[1.25fr_1fr] md:pt-24">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal/30 bg-teal/10 px-3 py-1 text-xs font-semibold text-teal">
              <span className="h-2 w-2 rounded-full bg-teal animate-pulse-ring" /> Komunitas Mindset Plan Trader
            </span>
            <h1 className="mt-5 font-heading text-4xl leading-[1.05] font-black tracking-tight text-white uppercase sm:text-6xl">
              Focus on the <span className="gold-text">Plan</span>,<br />Not the <span className="text-teal">Panic</span>.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Belajar trading sebagai bisnis: pola pikir yang tenang, rencana tertulis, manajemen risiko 1%, dan disiplin yang terukur — dipandu Commander Arka.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/daftar" className={cn(buttonVariants(), "h-12 rounded-xl px-6 text-base font-bold")} data-testid="hero-register-button">Daftar Gratis <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/blueprint" className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-xl border-teal/40 px-6 text-base text-teal")} data-testid="hero-blueprint-button">Baca Edisi Umum</Link>
            </div>
            <p className="mt-6 font-mono text-xs tracking-[0.3em] text-gold">NO PLAN, NO TRADE.</p>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute inset-6 rounded-full bg-teal/20 blur-3xl" />
            <img src={arkaImg("vision")} alt="Commander Arka" className="relative mx-auto h-80 object-contain animate-float sm:h-[26rem]" />
            <div className="absolute -bottom-2 left-0 rounded-2xl border border-gold/30 bg-panel/90 p-3 backdrop-blur">
              <p className="text-[10px] tracking-[0.2em] text-gold uppercase">Briefing Arka</p>
              <p className="text-sm text-slate-200">“Plan dulu, entry kemudian.”</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <p className="text-xs font-bold tracking-[0.22em] text-teal uppercase">The MPT Way</p>
        <h2 className="mt-2 max-w-xl text-3xl font-bold text-white">Empat pilar seorang Plan Warrior</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => (
            <div key={p.name} className={cn("rounded-2xl border border-slate-800 bg-panel p-6 transition-transform duration-200 hover:-translate-y-1", i % 2 && "lg:mt-8")} data-testid={`pillar-${p.name.toLowerCase().replace(/ /g, "-")}`}>
              <p.icon className={cn("h-8 w-8", p.color)} />
              <p className="mt-1 font-mono text-xs text-slate-500">0{i + 1}</p>
              <h3 className="mt-3 text-xl font-bold text-white">{p.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="rounded-3xl border border-gold/30 bg-gradient-to-br from-[#1C1405] to-panel p-8 md:col-span-5 md:row-span-2">
            <p className="text-xs font-bold tracking-[0.22em] text-gold uppercase">Cuplikan fitur</p>
            <h2 className="mt-2 text-3xl font-bold text-white">Markas belajar lengkap di satu aplikasi</h2>
            <p className="mt-3 text-slate-400">Akun gratis bisa mencicipi dashboard dan dua pelajaran pertama. Fitur bergembok terbuka begitu kamu menjadi member.</p>
            <img src={arkaImg("victory")} alt="" className="mt-6 h-44 object-contain" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 md:col-span-7">
          {FEATURES.map((f, i) => (
            <div key={f.t} className={cn("relative rounded-2xl border border-slate-800 bg-panel p-5", i === 0 && "sm:col-span-2")} data-testid={`feature-card-${i}`}>
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal"><f.icon className="h-5 w-5" /></span>
                <div>
                  <h3 className="font-semibold text-white">{f.t} {f.lock && <Lock className="ml-1 inline h-3.5 w-3.5 text-gold" />}</h3>
                  <p className="mt-1 text-sm text-slate-400">{f.d}</p>
                </div>
              </div>
            </div>
          ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-[0.22em] text-teal uppercase">Paket member</p>
            <h2 className="mt-2 text-3xl font-bold text-white">Investasi untuk disiplinmu</h2>
          </div>
          <Link to="/harga" className="text-sm text-teal hover:underline" data-testid="home-pricing-link">Lihat detail harga →</Link>
        </div>
        <PlanCards />
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <div className="relative overflow-hidden rounded-3xl border border-teal/30 bg-gradient-to-r from-[#0B1B38] to-panel p-8 sm:p-12">
          <div className="absolute inset-0 hex-bg" />
          <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-3xl font-bold text-white">Siap menjadi Plan Warrior?</h2>
              <p className="mt-2 max-w-lg text-slate-400">Buat akun gratis dalam satu menit. Mulai dari Edisi Umum, lanjutkan ke modul member saat kamu siap.</p>
            </div>
            <Link to="/daftar" className={cn(buttonVariants(), "h-12 rounded-xl px-8 text-base font-bold")} data-testid="cta-register-button">Gabung Sekarang</Link>
          </div>
        </div>
        <Disclaimer className="mt-8" />
      </section>
    </div>
  );
}
