import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { Download, FileDown, Printer, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CardBack, CardFront } from "@/components/MemberCard";
import { Locked, PageHead } from "@/components/shared";
import { apiGet } from "@/lib/api";
import { tanggal, useMe } from "@/lib/hooks";
import type { Card } from "@/lib/types";

export default function CardPage() {
  const { data: me } = useMe();
  const { data: card } = useQuery({ queryKey: ["card"], queryFn: () => apiGet<Card>("/card"), enabled: !!me?.is_member });
  const front = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<"front" | "back">("front");
  const [busy, setBusy] = useState(false);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const f = () => setScale(Math.min(1, (window.innerWidth - (window.innerWidth >= 768 ? 320 : 32)) / 540));
    f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f);
  }, []);
  const photoUrl = card?.has_photo ? `/api/me/photo?v=${me?.id}` : null;

  if (me && !me.is_member) return <><PageHead eyebrow="Kartu Anggota Digital" title="KTA MPT" /><Locked title="Kartu anggota untuk member berbayar" desc="Kartu dibuat otomatis begitu pembayaranmu disetujui admin, lengkap dengan QR verifikasi." testid="card-locked" /></>;

  const render = async () => {
    const opts = { pixelRatio: 2, cacheBust: true, backgroundColor: "#070d1f" };
    return Promise.all([toPng(front.current!, opts), toPng(back.current!, opts)]);
  };
  const png = async () => {
    setBusy(true);
    try {
      const [f, b] = await render();
      [[f, "depan"], [b, "belakang"]].forEach(([url, n]) => { const a = document.createElement("a"); a.href = url; a.download = `KTA-${card!.member_id}-${n}.png`; a.click(); });
    } catch { toast.error("Gagal membuat gambar"); } finally { setBusy(false); }
  };
  const pdf = async () => {
    setBusy(true);
    try {
      const [f, b] = await render();
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [85.6, 53.98] });
      doc.addImage(f, "PNG", 0, 0, 85.6, 53.98); doc.addPage([85.6, 53.98], "landscape"); doc.addImage(b, "PNG", 0, 0, 85.6, 53.98);
      doc.save(`KTA-${card!.member_id}.pdf`);
    } catch { toast.error("Gagal membuat PDF"); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHead eyebrow="Kartu Anggota Digital" title="KTA MPT" desc="Kartu ukuran ID-1 (seperti KTP). QR membuka halaman verifikasi publik. Kartu otomatis diperbarui saat masa aktif diperpanjang." />
      {!card ? <div className="h-64 animate-pulse rounded-2xl bg-panel" /> : (
        <div className="grid gap-8 lg:grid-cols-[auto_1fr]">
          <div>
            <div className="print-area relative overflow-hidden" style={{ width: 540 * scale, height: 340 * scale }}>
              <div className="relative origin-top-left" style={{ transform: `scale(${scale})`, width: 540, height: 340 }}>
                <div className={side === "front" ? "absolute inset-0" : "absolute top-0 -left-[9999px]"}><CardFront ref={front} card={card} photoUrl={photoUrl} /></div>
                <div className={side === "back" ? "absolute inset-0" : "absolute top-0 -left-[9999px]"}><CardBack ref={back} card={card} /></div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setSide(side === "front" ? "back" : "front")} data-testid="card-flip-button"><RotateCcw className="h-4 w-4" />{side === "front" ? "Lihat belakang" : "Lihat depan"}</Button>
              <Button onClick={png} disabled={busy} data-testid="card-download-png-button"><Download className="h-4 w-4" />PNG</Button>
              <Button variant="secondary" onClick={pdf} disabled={busy} data-testid="card-download-pdf-button"><FileDown className="h-4 w-4" />PDF</Button>
              <Button variant="ghost" onClick={() => window.print()} data-testid="card-print-button"><Printer className="h-4 w-4" />Cetak</Button>
            </div>
          </div>
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-panel p-5 text-sm">
            <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Detail kartu</p>
            {[["Nama", card.name], ["ID Warrior", card.member_id], ["Level", card.level], ["Tanggal mulai", tanggal(card.started_at)], ["Berlaku sampai", card.lifetime ? "Seumur Hidup" : tanggal(card.expires_at)], ["Badge", card.badges.join(", ") || "-"]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-slate-800/60 pb-2"><span className="text-slate-400">{k}</span><span className="text-right text-white">{v}</span></div>
            ))}
            <a href={card.verify_url} target="_blank" rel="noreferrer" className="block text-teal underline" data-testid="card-verify-link">Buka halaman verifikasi</a>
          </div>
        </div>
      )}
    </div>
  );
}
