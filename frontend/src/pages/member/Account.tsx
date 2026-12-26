import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Upload, Send, QrCode, Landmark } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlanCards } from "@/components/PlanCards";
import { PageHead, PasswordInput, emojiImg } from "@/components/shared";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import { ROLE_LABEL, STATUS_LABEL, apiUpload, errMsg, rupiah, tanggal, useConfig, useMe } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { Me, OkOut, Payment, TelegramLink } from "@/lib/types";

const PAY_LABEL = { pending: "Menunggu verifikasi", approved: "Disetujui", rejected: "Ditolak" } as const;

export function Upgrade() {
  const [sp] = useSearchParams();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: cfg } = useConfig();
  const { data: pays } = useQuery({ queryKey: ["payments-mine"], queryFn: () => apiGet<Payment[]>("/payments/mine") });
  const [planId, setPlanId] = useState(sp.get("plan") ?? "6m");
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [method, setMethod] = useState<"qris" | "transfer">("qris");
  const useQris = method === "qris" && !!cfg?.qris_url;
  const plan = cfg?.plans.find((p) => p.id === planId);
  const pending = pays?.find((p) => p.status === "pending");
  const upload = useMutation({
    mutationFn: () => { const fd = new FormData(); fd.append("plan_id", planId); fd.append("note", note); fd.append("method", useQris ? "qris" : "transfer"); fd.append("file", file!); return apiUpload<Payment>("/payments", fd); },
    onSuccess: () => { toast.success("Bukti terkirim. Status: Menunggu Verifikasi"); setFile(null); qc.invalidateQueries({ queryKey: ["payments-mine"] }); qc.invalidateQueries({ queryKey: ["me"] }); },
    onError: (e) => toast.error(errMsg(e, "Gagal mengunggah")),
  });
  if (me?.subscription_status === "lifetime") return <PageHead eyebrow="Paket" title="Kamu sudah Lifetime 🎖️" desc="Akses member seumur hidup — tidak perlu perpanjangan." />;
  return (
    <div className="space-y-8">
      <PageHead eyebrow={me?.is_member ? "Perpanjang" : "Upgrade"} title="Pilih paket & bayar" desc={me?.is_member && me.expires_at ? `Masa aktif saat ini sampai ${tanggal(me.expires_at)}. Perpanjangan ditambahkan dari tanggal tersebut.` : "Transfer manual ke rekening resmi MPT, unggah bukti, lalu admin memverifikasi."} />
      <PlanCards onSelect={(p) => setPlanId(p.id)} selected={planId} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-800 bg-panel p-6">
          <p className="text-xs font-bold tracking-[0.2em] text-teal uppercase">Langkah 2 · Bayar</p>
          {cfg?.qris_url && (
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-elev/60 p-1" data-testid="payment-method-switch">
              {([["qris", "QRIS", QrCode], ["transfer", "Transfer / E-wallet", Landmark]] as const).map(([k, l, I]) => (
                <button key={k} type="button" onClick={() => setMethod(k)} data-testid={`payment-method-${k}`}
                  className={cn("flex min-h-10 items-center justify-center gap-2 rounded-lg text-sm transition-colors", method === k ? "bg-gold text-navy font-bold" : "text-slate-300 hover:text-white")}><I className="h-4 w-4" />{l}</button>
              ))}
            </div>
          )}
          <p className="mt-3 text-sm text-slate-300">Bayar tepat <b className="text-gold" data-testid="checkout-amount">{plan ? rupiah(plan.price) : "-"}</b> untuk paket <b>{plan?.name}</b>{useQris ? " dengan memindai QRIS di bawah (semua m-banking & e-wallet)." : " ke salah satu rekening:"}</p>
          {useQris ? (
            <div className="mt-4 flex flex-col items-center gap-3" data-testid="qris-box">
              <img src={cfg!.qris_url!} alt="QRIS MPT" className="w-full max-w-xs rounded-2xl bg-white p-3" data-testid="qris-image" />
              <a href={cfg!.qris_url!} download="QRIS-MPT.png" className="text-sm text-teal underline" data-testid="qris-download-link">Unduh gambar QRIS</a>
            </div>
          ) : (
          <div className="mt-4 space-y-2">
            {cfg?.banks.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-elev/60 p-3" data-testid={`bank-${b.id}`}>
                <div><p className="text-xs text-slate-400">{b.kind === "bank" ? "Bank" : "E-wallet"} · {b.provider}</p><p className="font-mono text-lg text-white">{b.number}</p><p className="text-xs text-slate-400">a.n. {b.holder}</p></div>
                <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard?.writeText(b.number); toast.success("Nomor disalin"); }} data-testid={`bank-copy-${b.id}`} aria-label="Salin"><Copy className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
          )}
        </div>
        <div className="rounded-3xl border border-gold/30 bg-panel p-6">
          <p className="text-xs font-bold tracking-[0.2em] text-gold uppercase">Langkah 3 · Unggah bukti</p>
          {pending ? (
            <p className="mt-4 rounded-xl bg-amber-500/10 p-4 text-sm text-amber-200" data-testid="checkout-pending">Bukti untuk paket {pending.plan_name} sedang menunggu verifikasi admin. Kamu akan diberi kabar lewat email/Telegram.</p>
          ) : (
            <div className="mt-4 grid gap-3">
              <label className={cn("flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center text-sm", file ? "border-teal text-teal" : "border-slate-700 text-slate-400")} data-testid="proof-dropzone">
                <Upload className="h-6 w-6" />{file ? file.name : "Pilih gambar bukti (JPG/PNG/WEBP, maks 5 MB)"}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} data-testid="proof-file-input" />
              </label>
              <Input placeholder="Catatan (opsional), mis. nama pengirim" value={note} onChange={(e) => setNote(e.target.value)} data-testid="proof-note-input" />
              <Button className="h-12 rounded-xl font-bold" disabled={!file || upload.isPending} onClick={() => upload.mutate()} data-testid="proof-submit-button">{upload.isPending ? "Mengunggah…" : "Kirim bukti pembayaran"}</Button>
            </div>
          )}
        </div>
      </div>
      {!!pays?.length && (
        <div className="rounded-3xl border border-slate-800 bg-panel p-5" data-testid="payment-history">
          <p className="mb-3 font-semibold text-white">Riwayat pembayaran</p>
          {pays.map((p) => (
            <div key={p.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-800/60 py-2 text-sm">
              <span className="text-slate-300">{tanggal(p.created_at)} · {p.plan_name} · {rupiah(p.amount)} · {p.method === "qris" ? "QRIS" : "Transfer"}</span>
              <span className={p.status === "approved" ? "text-emerald-400" : p.status === "rejected" ? "text-red-400" : "text-amber-300"}>{PAY_LABEL[p.status]}{p.reason ? ` — ${p.reason}` : ""}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const AVATARS = ["senang", "netral", "khawatir", "kaget", "bingung", "tenang", "semangat", "waspada"];

export function Profile() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [name, setName] = useState(me?.name ?? "");
  const [wa, setWa] = useState(me?.whatsapp ?? "");
  const [pw, setPw] = useState({ old_password: "", new_password: "" });
  const save = useMutation({ mutationFn: (b: object) => apiPatch<Me>("/me", b), onSuccess: (m) => { qc.setQueryData(["me"], m); qc.invalidateQueries({ queryKey: ["card"] }); toast.success("Profil disimpan"); }, onError: (e) => toast.error(errMsg(e)) });
  const photo = useMutation({ mutationFn: (f: File) => { const fd = new FormData(); fd.append("file", f); return apiUpload<Me>("/me/photo", fd); }, onSuccess: (m) => { qc.setQueryData(["me"], m); toast.success("Foto diunggah"); }, onError: (e) => toast.error(errMsg(e)) });
  const chpw = useMutation({ mutationFn: () => apiPost<OkOut>("/me/password", pw), onSuccess: () => { toast.success("Password diperbarui"); setPw({ old_password: "", new_password: "" }); }, onError: (e) => toast.error(errMsg(e)) });
  const tg = useMutation({ mutationFn: () => apiPost<TelegramLink>("/me/telegram-link"), onSuccess: (r) => r.url ? window.open(r.url, "_blank") : toast.info("Bot Telegram belum dikonfigurasi admin.") });
  if (!me) return null;
  return (
    <div className="space-y-6">
      <PageHead eyebrow="Profil" title={me.name} desc={`${ROLE_LABEL[me.role]} · ${STATUS_LABEL[me.subscription_status]}${me.member_id ? " · " + me.member_id : ""}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid gap-4 rounded-3xl border border-slate-800 bg-panel p-6">
          <div className="grid gap-1.5"><Label>Nama (tampil di kartu)</Label><Input value={name} onChange={(e) => setName(e.target.value)} data-testid="profile-name-input" /></div>
          <div className="grid gap-1.5"><Label>WhatsApp (privat)</Label><Input value={wa} onChange={(e) => setWa(e.target.value)} data-testid="profile-whatsapp-input" /></div>
          <Button onClick={() => save.mutate({ name, whatsapp: wa || null })} data-testid="profile-save-button">Simpan profil</Button>
          <div className="grid gap-1.5 pt-2"><Label>Foto kartu (opsional)</Label><Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && photo.mutate(e.target.files[0])} data-testid="profile-photo-input" />{me.has_photo && <p className="text-xs text-teal">✓ Foto tersimpan — dipakai di kartu anggota.</p>}</div>
        </div>
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-800 bg-panel p-6">
            <Label>Avatar Arka (dipakai bila tanpa foto)</Label>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {AVATARS.map((a) => <button key={a} onClick={() => save.mutate({ avatar: a })} data-testid={`avatar-${a}`} className={cn("rounded-xl border-2 bg-navy p-1", me.avatar === a ? "border-gold" : "border-transparent")}><img src={emojiImg(a)} alt={a} /></button>)}
            </div>
          </div>
          <div className="rounded-3xl border border-slate-800 bg-panel p-6">
            <p className="font-semibold text-white">Notifikasi Telegram</p>
            <p className="mt-1 text-sm text-slate-400">{me.telegram_linked ? "✓ Terhubung. Pengingat masa aktif dikirim ke Telegram." : "Hubungkan untuk menerima pengingat masa aktif dan status pembayaran."}</p>
            <Button variant="outline" className="mt-3" onClick={() => tg.mutate()} data-testid="telegram-link-button"><Send className="h-4 w-4" />{me.telegram_linked ? "Hubungkan ulang" : "Hubungkan Telegram"}</Button>
          </div>
          <div className="grid gap-3 rounded-3xl border border-slate-800 bg-panel p-6">
            <p className="font-semibold text-white">Ganti password</p>
            <PasswordInput placeholder="Password lama" value={pw.old_password} onChange={(e) => setPw({ ...pw, old_password: e.target.value })} data-testid="old-password-input" />
            <PasswordInput placeholder="Password baru (min. 8)" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} data-testid="new-password-input" />
            <Button variant="secondary" onClick={() => chpw.mutate()} disabled={pw.new_password.length < 8} data-testid="change-password-button">Perbarui password</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
