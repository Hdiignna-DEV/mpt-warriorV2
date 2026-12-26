import { forwardRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BRAND, emojiImg } from "@/components/shared";
import type { Card } from "@/lib/types";

const THEME = {
  member: { border: "#3FD0C0", accent: "#3FD0C0", pill: "bg-[#3FD0C0] text-[#042F2E]", glow: "rgba(63,208,192,.35)" },
  mentor: { border: "#CBD5E1", accent: "#CBD5E1", pill: "bg-[#CBD5E1] text-[#0F172A]", glow: "rgba(203,213,225,.3)" },
  founder: { border: "#F0C75E", accent: "#F0C75E", pill: "bg-[#F0C75E] text-[#1C1405]", glow: "rgba(240,199,94,.35)" },
};
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase() : "-");

/** ID-1 card (85.6 × 53.98 mm) rendered at 540 × 340 CSS px; exported at 2× for print. */
export const CardFront = forwardRef<HTMLDivElement, { card: Card; photoUrl?: string | null }>(({ card, photoUrl }, ref) => {
  const t = THEME[card.variant];
  return (
    <div ref={ref} className="card-hex relative h-[340px] w-[540px] overflow-hidden rounded-[18px] bg-[#070d1f] font-sans text-white" style={{ border: `2px solid ${t.border}`, boxShadow: `0 0 30px ${t.glow}` }} data-testid="member-card-front">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_40%,rgba(40,80,170,.45),transparent_55%)]" />
      <div className="relative flex items-center gap-3 px-5 pt-4">
        <img src={BRAND.symbol} alt="" className="h-12 w-12 object-contain" crossOrigin="anonymous" />
        <div>
          <p className="font-heading text-[22px] leading-none font-extrabold tracking-[0.12em]" style={{ color: t.accent }}>KARTU ANGGOTA</p>
          <p className="mt-1 text-[10px] tracking-[0.18em] text-slate-300">KOMUNITAS MINDSET PLAN TRADER</p>
        </div>
      </div>
      <div className="relative mx-5 mt-3 h-px w-[300px]" style={{ background: t.accent, opacity: 0.6 }} />
      <div className="relative flex gap-4 px-5 pt-4">
        <div className="relative h-[124px] w-[104px] shrink-0 overflow-hidden rounded-xl bg-[#0B1B38]" style={{ border: `2px solid ${t.accent}` }}>
          <img src={photoUrl || emojiImg(card.avatar)} alt="" className="h-full w-full object-cover" crossOrigin="anonymous" />
          <span className="absolute top-1 right-1 text-[12px] text-[#F0C75E]">✦</span>
        </div>
        <div className="min-w-0">
          <p className="text-[9px] tracking-[0.2em] text-slate-300">NAMA</p>
          <p className="max-w-[230px] truncate font-heading text-[20px] leading-tight font-extrabold uppercase" data-testid="card-name">{card.name}</p>
          <p className="mt-2 text-[9px] tracking-[0.2em] text-slate-300">ID ANGGOTA</p>
          <p className="font-mono text-[17px] font-bold tracking-wide" style={{ color: t.accent }} data-testid="card-member-id">{card.member_id}</p>
          <div className="mt-2 flex gap-5">
            <div><p className="text-[9px] tracking-[0.2em] text-slate-300">STATUS</p><span className={`mt-1 inline-block rounded-full px-3 py-0.5 text-[11px] font-extrabold tracking-[0.15em] ${t.pill}`}>{card.status_label}</span></div>
            <div><p className="text-[9px] tracking-[0.2em] text-slate-300">BERLAKU</p><p className="mt-1 text-[11px] font-bold" data-testid="card-expiry">{card.lifetime ? "SEUMUR HIDUP" : fmt(card.expires_at)}</p></div>
          </div>
        </div>
      </div>
      <img src="/assets/arka/arka-depan.png" alt="" className="absolute right-3 bottom-[38px] h-[250px] object-contain" crossOrigin="anonymous" />
      {card.badges.includes("Founding Member") && (
        <span className="absolute top-4 right-4 rounded-full border border-[#F0C75E] bg-[#1C1405]/90 px-2.5 py-1 text-[9px] font-bold tracking-[0.15em] text-[#F0C75E]">★ FOUNDING MEMBER</span>
      )}
      <div className="gold-strip absolute right-0 bottom-0 left-0 flex h-[34px] items-center justify-center gap-6 text-[12px] font-extrabold tracking-[0.4em] text-[#1C1405]">
        <span>MINDSET</span>•<span>PLAN</span>•<span>TRADER</span>
      </div>
    </div>
  );
});

export const CardBack = forwardRef<HTMLDivElement, { card: Card }>(({ card }, ref) => {
  const t = THEME[card.variant];
  return (
    <div ref={ref} className="card-hex relative h-[340px] w-[540px] overflow-hidden rounded-[18px] bg-[#070d1f] font-sans text-white" style={{ border: `2px solid ${t.border}` }} data-testid="member-card-back">
      <div className="flex h-[40px] items-center justify-center border-b border-[#F0C75E]/50 bg-[#03060f] text-[12px] font-extrabold tracking-[0.3em] text-[#F0C75E]">FOCUS ON THE PLAN, NOT THE PANIC</div>
      <div className="flex gap-4 px-5 pt-3">
        <div className="flex-1">
          <p className="text-[12px] font-extrabold tracking-[0.2em] text-[#F0C75E]">KETENTUAN ANGGOTA</p>
          <ul className="mt-2 space-y-1.5 text-[9.5px] leading-snug text-slate-200">
            <li>• Kartu ini adalah identitas anggota <b>Komunitas Mindset Plan Trader</b>.</li>
            <li>• Berlaku selama pemegang masih menjadi anggota aktif MPT.</li>
            <li>• Bukan lisensi, sertifikasi profesi, atau izin trading.</li>
            <li>• Edukasi, bukan ajakan trading. <b>Risiko ada pada masing-masing anggota.</b></li>
            <li>• Kartu tidak dapat dipindahtangankan.</li>
          </ul>
          {card.badges.length > 0 && <p className="mt-2 text-[9px] text-teal">Badge: {card.badges.slice(0, 4).join(" · ")}</p>}
          <div className="relative mt-3 h-[70px]">
            <p className="font-heading text-[15px] font-bold text-white">Deden Hadiguna</p>
            <p className="text-[8px] tracking-[0.15em] text-slate-400">FOUNDER & HEAD COACH · MPT COMMUNITY</p>
            <div className="absolute top-[-8px] left-[70px] grid h-[74px] w-[74px] rotate-[-14deg] place-items-center rounded-full border-2 border-[#F0C75E]/70 text-center opacity-80">
              <div className="grid h-[60px] w-[60px] place-items-center rounded-full border border-[#F0C75E]/60 text-[6.5px] leading-tight font-bold tracking-[0.12em] text-[#F0C75E]">MINDSET PLAN<br />TRADER<br />★ OFFICIAL ★<br />{new Date().getFullYear()}</div>
            </div>
          </div>
        </div>
        <div className="flex w-[150px] flex-col items-center">
          <div className="rounded-xl bg-white p-2"><QRCodeSVG value={card.verify_url} size={118} level="M" data-testid="card-qr" /></div>
          <p className="mt-2 font-mono text-[11px] font-bold text-[#F0C75E]">{card.member_id}</p>
          <p className="text-[7.5px] tracking-[0.2em] text-slate-300">SCAN UNTUK VERIFIKASI</p>
          <p className="mt-1 text-[8px] text-[#F0C75E]">@mpt.comtradex</p>
          <img src={BRAND.symbol} alt="" className="mt-1 h-9 w-9 object-contain" crossOrigin="anonymous" />
        </div>
      </div>
    </div>
  );
});
