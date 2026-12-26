import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Locked, PageHead, arkaImg, emojiImg } from "@/components/shared";
import { CalendarView } from "@/pages/Public";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { errMsg, useConfig, useMe } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { ChatMsg, JournalStats, LeaderRow, Trade, TradeIn } from "@/lib/types";

function Gate({ title, eyebrow, desc, children }: { title: string; eyebrow: string; desc?: string; children: React.ReactNode }) {
  const { data: me } = useMe();
  return (
    <div>
      <PageHead eyebrow={eyebrow} title={title} desc={desc} />
      {me && !me.is_member ? <Locked title={`${title} khusus member`} testid={`${eyebrow.toLowerCase().replace(/\W+/g, "-")}-locked`} /> : children}
    </div>
  );
}

const EMOTIONS = ["Tenang", "Percaya diri", "Ragu", "Takut", "Serakah", "FOMO", "Berharap", "Marah/Revenge", "Lelah"];
const blank = (): TradeIn => ({ date: new Date().toISOString().slice(0, 10), pair: "XAUUSD", direction: "BUY", entry: 0, stop_loss: 0, take_profit: null, lot: 0.01, result: "WIN", r_multiple: 0, pnl: 0, emotion_before: "Tenang", emotion_after: "Tenang", followed_plan: true, notes: "" });

export function Journal() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const on = !!me?.is_member;
  const { data: trades } = useQuery({ queryKey: ["trades"], queryFn: () => apiGet<Trade[]>("/journal"), enabled: on });
  const { data: st } = useQuery({ queryKey: ["journal-stats"], queryFn: () => apiGet<JournalStats>("/journal/stats"), enabled: on });
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<TradeIn>(blank());
  const inval = () => { qc.invalidateQueries({ queryKey: ["trades"] }); qc.invalidateQueries({ queryKey: ["journal-stats"] }); qc.invalidateQueries({ queryKey: ["me"] }); };
  const add = useMutation({ mutationFn: () => apiPost<Trade>("/journal", f), onSuccess: () => { toast.success("Trade tercatat (+5 poin)"); setOpen(false); setF(blank()); inval(); }, onError: (e) => toast.error(errMsg(e)) });
  const del = useMutation({ mutationFn: (id: string) => apiDelete(`/journal/${id}`), onSuccess: inval });
  const num = (k: keyof TradeIn) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value === "" ? 0 : Number(e.target.value) });
  const autoR = () => {
    const risk = Math.abs(f.entry - f.stop_loss);
    if (!risk || !f.take_profit) return;
    const r = Math.abs(f.take_profit - f.entry) / risk;
    setF({ ...f, r_multiple: f.result === "WIN" ? +r.toFixed(2) : f.result === "LOSS" ? -1 : 0 });
  };
  return (
    <Gate eyebrow="Jurnal Trading" title="The Chronicle" desc="Catat setiap trade: alasan, emosi sebelum & sesudah, kepatuhan plan, dan R-multiple.">
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Total trade", st?.total ?? 0], ["Win rate", `${st?.win_rate ?? 0}%`], ["Total R", st?.total_r ?? 0], ["Patuh plan", `${st?.plan_adherence ?? 0}%`]].map(([k, v]) => (
          <div key={k as string} className="rounded-2xl border border-slate-800 bg-panel p-4" data-testid={`journal-stat-${(k as string).toLowerCase().replace(/ /g, "-")}`}><p className="text-xs text-slate-400">{k}</p><p className="font-heading text-2xl font-black text-white">{v}</p></div>
        ))}
      </div>
      {st?.top_emotion && <p className="mb-4 text-sm text-slate-400">Emosi paling sering sebelum entry: <b className="text-gold">{st.top_emotion}</b></p>}
      <Button onClick={() => setOpen(true)} className="mb-4 h-11 rounded-xl font-bold" data-testid="journal-add-button">+ Catat trade</Button>
      <div className="space-y-2">
        {trades?.length === 0 && <p className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-slate-400" data-testid="journal-empty">Belum ada trade. Jurnal adalah laporan keuangan bisnismu — mulai catat hari ini.</p>}
        {trades?.map((t) => (
          <div key={t.id} className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-slate-800 bg-panel p-4 text-sm sm:grid-cols-[100px_90px_70px_1fr_80px_auto] sm:items-center" data-testid="journal-trade-row">
            <span className="text-slate-400">{t.date}</span>
            <span className="font-mono font-bold text-white">{t.pair}</span>
            <span className={t.direction === "BUY" ? "text-emerald-400" : "text-red-400"}>{t.direction}</span>
            <span className="text-slate-300">{t.emotion_before} → {t.emotion_after} {t.followed_plan ? "· ✓ plan" : "· ✗ plan"}</span>
            <span className={cn("font-mono font-bold", t.r_multiple >= 0 ? "text-teal" : "text-red-400")}>{t.r_multiple > 0 ? "+" : ""}{t.r_multiple}R</span>
            <button onClick={() => del.mutate(t.id)} className="text-slate-500 hover:text-red-400" data-testid="journal-delete-button" aria-label="Hapus"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>Catat trade</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1"><Label>Tanggal</Label><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} data-testid="trade-date-input" /></div>
            <div className="grid gap-1"><Label>Pair</Label><Input value={f.pair} onChange={(e) => setF({ ...f, pair: e.target.value.toUpperCase() })} data-testid="trade-pair-input" /></div>
            <div className="grid gap-1"><Label>Arah</Label><select className="h-9 rounded-md border border-input bg-transparent px-2" value={f.direction} onChange={(e) => setF({ ...f, direction: e.target.value as TradeIn["direction"] })} data-testid="trade-direction-select"><option>BUY</option><option>SELL</option></select></div>
            <div className="grid gap-1"><Label>Lot</Label><Input type="number" step="0.01" value={f.lot} onChange={num("lot")} data-testid="trade-lot-input" /></div>
            <div className="grid gap-1"><Label>Entry</Label><Input type="number" step="any" value={f.entry || ""} onChange={num("entry")} data-testid="trade-entry-input" /></div>
            <div className="grid gap-1"><Label>Stop loss</Label><Input type="number" step="any" value={f.stop_loss || ""} onChange={num("stop_loss")} data-testid="trade-sl-input" /></div>
            <div className="grid gap-1"><Label>Take profit</Label><Input type="number" step="any" value={f.take_profit ?? ""} onChange={(e) => setF({ ...f, take_profit: e.target.value ? Number(e.target.value) : null })} data-testid="trade-tp-input" /></div>
            <div className="grid gap-1"><Label>Hasil</Label><select className="h-9 rounded-md border border-input bg-transparent px-2" value={f.result} onChange={(e) => setF({ ...f, result: e.target.value as TradeIn["result"] })} data-testid="trade-result-select"><option value="WIN">WIN</option><option value="LOSS">LOSS</option><option value="BE">BE</option><option value="OPEN">OPEN</option></select></div>
            <div className="grid gap-1"><Label>R-multiple</Label><div className="flex gap-1"><Input type="number" step="0.1" value={f.r_multiple} onChange={num("r_multiple")} data-testid="trade-r-input" /><Button type="button" variant="outline" size="sm" className="h-9" onClick={autoR} data-testid="trade-auto-r-button">Auto</Button></div></div>
            <div className="grid gap-1"><Label>P/L ($)</Label><Input type="number" step="any" value={f.pnl} onChange={num("pnl")} data-testid="trade-pnl-input" /></div>
            <div className="grid gap-1"><Label>Emosi sebelum</Label><select className="h-9 rounded-md border border-input bg-transparent px-2" value={f.emotion_before} onChange={(e) => setF({ ...f, emotion_before: e.target.value })} data-testid="trade-emotion-before-select">{EMOTIONS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div className="grid gap-1"><Label>Emosi sesudah</Label><select className="h-9 rounded-md border border-input bg-transparent px-2" value={f.emotion_after} onChange={(e) => setF({ ...f, emotion_after: e.target.value })} data-testid="trade-emotion-after-select">{EMOTIONS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={f.followed_plan} onChange={(e) => setF({ ...f, followed_plan: e.target.checked })} data-testid="trade-followed-plan-checkbox" />Saya mengikuti trading plan</label>
            <div className="col-span-2 grid gap-1"><Label>Catatan / alasan entry</Label><Textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} data-testid="trade-notes-input" /></div>
          </div>
          <Button onClick={() => add.mutate()} disabled={add.isPending || !f.entry || !f.stop_loss} className="h-11 font-bold" data-testid="trade-save-button">Simpan trade</Button>
        </DialogContent>
      </Dialog>
    </Gate>
  );
}

const PAIRS: Record<string, { pip: number; contract: number; label: string }> = {
  XAUUSD: { pip: 0.1, contract: 100, label: "Gold (1 pip = 0.10)" },
  EURUSD: { pip: 0.0001, contract: 100000, label: "EURUSD / mayor USD-quote" },
  GBPUSD: { pip: 0.0001, contract: 100000, label: "GBPUSD" },
  USDJPY: { pip: 0.01, contract: 100000, label: "USDJPY (JPY-quote)" },
};

export function LotCalc() {
  const [v, setV] = useState({ equity: "1000", risk: "1", pair: "XAUUSD", entry: "2000", sl: "1995", rrr: "2", leverage: "500", usdjpy: "150" });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  const p = PAIRS[v.pair];
  const riskUsd = (+v.equity || 0) * (+v.risk || 0) / 100;
  const slPips = Math.abs((+v.entry || 0) - (+v.sl || 0)) / p.pip;
  let pipValuePerLot = p.pip * p.contract;
  if (v.pair === "USDJPY") pipValuePerLot = pipValuePerLot / (+v.usdjpy || 150);
  const lot = slPips > 0 ? Math.floor((riskUsd / (slPips * pipValuePerLot)) * 100) / 100 : 0;
  const dir = +v.entry > +v.sl ? 1 : -1;
  const tp = (+v.entry || 0) + dir * Math.abs((+v.entry || 0) - (+v.sl || 0)) * (+v.rrr || 0);
  const notional = lot * p.contract * (v.pair === "USDJPY" ? 1 : +v.entry || 0);
  const margin = (+v.leverage || 1) > 0 ? notional / (+v.leverage || 1) : 0;
  const realRisk = lot * slPips * pipValuePerLot;
  const F = ({ l, k, id, step = "any" }: { l: string; k: keyof typeof v; id: string; step?: string }) => <div className="grid gap-1"><Label>{l}</Label><Input type="number" step={step} inputMode="decimal" className="h-11" value={v[k]} onChange={set(k)} data-testid={id} /></div>;
  return (
    <Gate eyebrow="Kalkulator Lot" title="Kalkulasi Lot Presisi" desc="Risiko 1% dari equity, jarak stop loss, RRR minimal 1:2, serta margin dan leverage.">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid grid-cols-2 gap-4 rounded-3xl border border-slate-800 bg-panel p-5">
          {F({ l: "Equity (USD)", k: "equity", id: "lot-equity-input" })}
          {F({ l: "Risiko (%)", k: "risk", id: "lot-risk-input", step: "0.1" })}
          <div className="col-span-2 grid gap-1"><Label>Instrumen</Label><select className="h-11 rounded-md border border-input bg-transparent px-3" value={v.pair} onChange={set("pair")} data-testid="lot-pair-select">{Object.entries(PAIRS).map(([k, x]) => <option key={k} value={k}>{k} — {x.label}</option>)}</select></div>
          {F({ l: "Harga entry", k: "entry", id: "lot-entry-input" })}
          {F({ l: "Stop loss", k: "sl", id: "lot-sl-input" })}
          {F({ l: "Target RRR (1:x)", k: "rrr", id: "lot-rrr-input", step: "0.5" })}
          {F({ l: "Leverage (1:x)", k: "leverage", id: "lot-leverage-input" })}
          {v.pair === "USDJPY" && F({ l: "Kurs USDJPY", k: "usdjpy", id: "lot-usdjpy-input" })}
        </div>
        <div className="grid content-start gap-3">
          <div className="rounded-3xl border border-gold/40 bg-gold/5 p-6"><p className="text-sm text-slate-400">Lot yang disarankan</p><p className="font-heading text-5xl font-black text-gold" data-testid="lot-result">{lot.toFixed(2)}</p><p className="text-xs text-slate-400">Risiko nyata: ${realRisk.toFixed(2)} dari batas ${riskUsd.toFixed(2)}</p></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-panel p-4"><p className="text-xs text-slate-400">Jarak SL</p><p className="font-mono text-xl text-white" data-testid="lot-sl-pips">{slPips.toFixed(1)} pips</p></div>
            <div className="rounded-2xl border border-slate-800 bg-panel p-4"><p className="text-xs text-slate-400">Take profit (1:{v.rrr})</p><p className="font-mono text-xl text-teal" data-testid="lot-tp-result">{tp ? tp.toFixed(v.pair === "XAUUSD" ? 2 : 5) : "-"}</p></div>
            <div className="rounded-2xl border border-slate-800 bg-panel p-4"><p className="text-xs text-slate-400">Margin dibutuhkan</p><p className="font-mono text-xl text-white" data-testid="lot-margin-result">${margin.toFixed(2)}</p></div>
            <div className="rounded-2xl border border-slate-800 bg-panel p-4"><p className="text-xs text-slate-400">Nilai pip / lot</p><p className="font-mono text-xl text-white">${pipValuePerLot.toFixed(2)}</p></div>
          </div>
          {+v.risk > 1 && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">⚠️ Risiko di atas 1% melanggar aturan emas MPT.</p>}
          {+v.rrr < 2 && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">⚠️ RRR di bawah 1:2 — pertimbangkan untuk skip setup ini.</p>}
          {lot < 0.01 && slPips > 0 && <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-300" data-testid="lot-too-small">Lot minimum 0.01 masih melebihi risiko 1%. Keputusan: SKIP atau cari SL lebih sempit.</p>}
          <p className="text-xs text-slate-500">Margin = (lot × ukuran kontrak × harga) ÷ leverage. Leverage tidak menentukan risiko — lot dan jarak SL yang menentukan.</p>
        </div>
      </div>
    </Gate>
  );
}

export function Leaderboard() {
  const { data: me } = useMe();
  const { data: rows } = useQuery({ queryKey: ["leaderboard"], queryFn: () => apiGet<LeaderRow[]>("/leaderboard"), enabled: !!me?.is_member });
  return (
    <Gate eyebrow="Leaderboard" title="Hall of Warriors" desc="Poin dari kuis lulus (+20), esai, jurnal (+5), dan aktivasi member. Recruit 0–500 · Elite Warrior 501–1500 · Commander 1501–3000 · Legendary Mentor 3001+.">
      <div className="space-y-2">
        {rows?.map((r) => (
          <div key={r.rank} className={cn("flex items-center gap-4 rounded-2xl border bg-panel p-4", r.is_me ? "border-gold/60" : "border-slate-800", r.rank <= 3 && "bg-gradient-to-r from-[#1C1405] to-panel")} data-testid="leaderboard-row">
            <span className={cn("w-8 text-center font-heading text-xl font-black", r.rank <= 3 ? "text-gold" : "text-slate-500")}>{r.rank}</span>
            <img src={emojiImg(r.avatar)} alt="" className="h-10 w-10 rounded-lg bg-navy" />
            <div className="min-w-0 flex-1"><p className="truncate font-semibold text-white">{r.name}{r.is_me && " (kamu)"}</p><p className="text-xs text-teal">{r.tier} {r.badges.length > 0 && <span className="text-gold">· ★ {r.badges.join(" · ")}</span>}</p></div>
            <span className="font-mono font-bold text-gold">{r.points}</span>
          </div>
        ))}
      </div>
    </Gate>
  );
}

const MODES = [{ id: "chat", label: "Tanya materi" }, { id: "chart", label: "Analisis chart" }, { id: "psikologi", label: "Psikologi trading" }] as const;

export function AIMentor() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: cfg } = useConfig();
  const { data: msgs } = useQuery({ queryKey: ["ai-messages"], queryFn: () => apiGet<ChatMsg[]>("/ai/messages"), enabled: !!me?.is_member });
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("chat");
  const [text, setText] = useState("");
  const [img, setImg] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [msgs, optimistic]);
  const send = useMutation({
    mutationFn: () => apiPost<ChatMsg>("/ai/chat", { message: text, mode, image_data_url: img }),
    onMutate: () => { setOptimistic(text); setText(""); setImg(null); },
    onSettled: () => { setOptimistic(null); qc.invalidateQueries({ queryKey: ["ai-messages"] }); },
    onError: (e) => toast.error(errMsg(e, "AI Mentor gagal menjawab")),
  });
  const clear = useMutation({ mutationFn: () => apiDelete("/ai/messages"), onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-messages"] }) });
  const pick = (file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Maksimal 5 MB");
    const r = new FileReader(); r.onload = () => { setImg(r.result as string); setMode("chart"); }; r.readAsDataURL(file);
  };
  return (
    <Gate eyebrow="AI Mentor" title="Commander Arka" desc="Chat materi, analisis gambar chart, dan pendampingan psikologi trading. Edukasi, bukan sinyal.">
      {cfg && !cfg.ai_enabled && <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200" data-testid="ai-not-configured">AI Mentor belum diaktifkan admin (kunci AI belum diisi).</p>}
      <div className="flex h-[calc(100vh-260px)] min-h-[420px] flex-col rounded-3xl border border-slate-800 bg-panel">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 p-3">
          {MODES.map((m) => <button key={m.id} onClick={() => setMode(m.id)} data-testid={`ai-mode-${m.id}`} className={cn("rounded-full px-3 py-1.5 text-xs", mode === m.id ? "bg-teal/15 text-teal" : "text-slate-400 hover:text-white")}>{m.label}</button>)}
          <button onClick={() => clear.mutate()} className="ml-auto text-xs text-slate-500 hover:text-red-400" data-testid="ai-clear-button">Hapus riwayat</button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4" data-testid="ai-messages">
          {!msgs?.length && !optimistic && (
            <div className="flex flex-col items-center py-8 text-center"><img src={arkaImg("onboarding")} alt="" className="h-36 object-contain" /><p className="mt-3 max-w-sm text-sm text-slate-400">“Siap, Warrior. Tanyakan materi modul, unggah chart untuk dibedah, atau ceritakan apa yang kamu rasakan setelah loss.”</p></div>
          )}
          {msgs?.map((m) => (
            <div key={m.id} className={cn("flex gap-2", m.role === "user" && "justify-end")}>
              {m.role === "assistant" && <img src={emojiImg("tenang")} alt="" className="h-8 w-8 shrink-0 rounded-lg" />}
              <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap", m.role === "user" ? "bg-gold/15 text-slate-100" : "bg-elev text-slate-200")} data-testid={`ai-msg-${m.role}`}>{m.has_image && "🖼️ "}{m.content}</div>
            </div>
          ))}
          {optimistic && <><div className="flex justify-end"><div className="max-w-[85%] rounded-2xl bg-gold/15 px-4 py-3 text-sm">{optimistic}</div></div><p className="text-xs text-teal animate-pulse">Commander Arka sedang menganalisis…</p></>}
          <div ref={end} />
        </div>
        <form className="border-t border-slate-800 p-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate(); }}>
          {img && <div className="relative mb-2 inline-block"><img src={img} alt="chart" className="h-20 rounded-lg" /><button type="button" onClick={() => setImg(null)} className="absolute -top-2 -right-2 rounded-full bg-red-500 p-0.5" aria-label="Hapus gambar"><X className="h-3 w-3" /></button></div>}
          <div className="flex gap-2">
            <label className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-border text-teal" data-testid="ai-image-upload-label"><ImagePlus className="h-5 w-5" /><input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} data-testid="ai-image-input" /></label>
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={mode === "chart" ? "Jelaskan chart/timeframe…" : "Tulis pesan untuk Arka…"} className="h-11" data-testid="ai-message-input" />
            <Button type="submit" className="h-11 w-11 shrink-0 p-0" disabled={send.isPending || !text.trim()} data-testid="ai-send-button" aria-label="Kirim"><Send className="h-4 w-4" /></Button>
          </div>
        </form>
      </div>
    </Gate>
  );
}

export function MemberCalendar() {
  return <div><PageHead eyebrow="Kalender Ekonomi" title="News minggu ini" desc="Member melihat semua level dampak (High, Medium, Low) dengan filter mata uang." /><CalendarView /></div>;
}
