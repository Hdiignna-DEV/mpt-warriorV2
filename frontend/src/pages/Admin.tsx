import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHead } from "@/components/shared";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { ROLE_LABEL, STATUS_LABEL, apiUpload, errMsg, rupiah, tanggal, useConfig, useMe } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { AdminSettings, AdminStats, BankAccount, Essay, InviteOut, MemberRow, OkOut, Payment, Plan, Role } from "@/lib/types";

const TABS = [["", "Ringkasan"], ["pembayaran", "Verifikasi Bayar"], ["member", "Member"], ["undang", "Undang Anggota Lama"], ["esai", "Penilaian Esai"], ["pengaturan", "Pengaturan"]] as const;

export default function Admin() {
  const { tab = "" } = useParams();
  const nav = useNavigate();
  return (
    <div>
      <PageHead eyebrow="Admin HQ" title="Markas Komando" />
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-800 pb-px">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => nav(`/admin${k ? "/" + k : ""}`)} data-testid={`admin-tab-${k || "ringkasan"}`}
            className={cn("shrink-0 border-b-2 px-3 py-2.5 text-sm transition-colors", tab === k ? "border-gold text-gold" : "border-transparent text-slate-400 hover:text-white")}>{l}</button>
        ))}
      </div>
      {tab === "" && <Overview />}
      {tab === "pembayaran" && <Payments />}
      {tab === "member" && <Members />}
      {tab === "undang" && <InviteForm />}
      {tab === "esai" && <Essays />}
      {tab === "pengaturan" && <SettingsForm />}
    </div>
  );
}

function Overview() {
  const { data: s } = useQuery({ queryKey: ["admin-stats"], queryFn: () => apiGet<AdminStats>("/admin/stats") });
  const run = useMutation({ mutationFn: () => apiPost<OkOut>("/admin/reminders/run"), onSuccess: (r) => toast.success(r.message) });
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Member aktif", s?.active_members], ["Lifetime", s?.lifetime_members], ["Akun gratis", s?.free_accounts], ["Pemasukan bulan ini", s ? rupiah(s.revenue_this_month) : "-"]].map(([k, v]) => (
          <div key={k as string} className="rounded-2xl border border-slate-800 bg-panel p-4" data-testid={`admin-stat-${(k as string).toLowerCase().replace(/ /g, "-")}`}><p className="text-xs text-slate-400">{k}</p><p className="font-heading text-2xl font-black text-white">{v ?? "-"}</p></div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link to="/admin/pembayaran" className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-gold" data-testid="admin-pending-link">{s?.pending_payments ?? 0} bukti menunggu verifikasi →</Link>
        <Link to="/admin/esai" className="rounded-xl border border-teal/40 bg-teal/10 px-4 py-3 text-sm text-teal">{s?.pending_essays ?? 0} esai perlu ditinjau →</Link>
        <Button variant="outline" onClick={() => run.mutate()} data-testid="admin-run-reminders-button">Kirim pengingat masa aktif sekarang</Button>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-panel p-5">
        <p className="mb-3 font-semibold text-white">Segera kedaluwarsa (7 hari)</p>
        {!s?.expiring_soon.length ? <p className="text-sm text-slate-400">Tidak ada.</p> : s.expiring_soon.map((m) => <p key={m.id} className="text-sm text-slate-300">{m.name} · {m.email} · {tanggal(m.expires_at)}</p>)}
      </div>
    </div>
  );
}

function Payments() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("pending");
  const { data } = useQuery({ queryKey: ["admin-payments", status], queryFn: () => apiGet<Payment[]>(`/admin/payments?status=${status}`) });
  const [view, setView] = useState<Payment | null>(null);
  const [reason, setReason] = useState("");
  const done = () => { qc.invalidateQueries({ queryKey: ["admin-payments"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); setView(null); setReason(""); };
  const approve = useMutation({ mutationFn: (id: string) => apiPost<Payment>(`/admin/payments/${id}/approve`), onSuccess: () => { toast.success("Disetujui — member aktif & kartu dibuat"); done(); }, onError: (e) => toast.error(errMsg(e)) });
  const reject = useMutation({ mutationFn: (id: string) => apiPost<Payment>(`/admin/payments/${id}/reject`, { reason }), onSuccess: () => { toast.success("Ditolak"); done(); }, onError: (e) => toast.error(errMsg(e)) });
  return (
    <div>
      <div className="mb-4 flex gap-2">{["pending", "approved", "rejected", "all"].map((s) => <button key={s} onClick={() => setStatus(s)} data-testid={`payments-filter-${s}`} className={cn("rounded-full border px-3 py-1 text-xs", status === s ? "border-gold text-gold" : "border-border text-slate-400")}>{s}</button>)}</div>
      <div className="space-y-2">
        {data?.length === 0 && <p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-slate-400" data-testid="payments-empty">Tidak ada data.</p>}
        {data?.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-panel p-4" data-testid="admin-payment-row">
            <div><p className="font-semibold text-white">{p.user_name} <span className="text-xs font-normal text-slate-400">{p.user_email}</span></p><p className="text-sm text-slate-400">{p.plan_name} · {rupiah(p.amount)} · {p.method === "qris" ? "QRIS" : "Transfer"} · {tanggal(p.created_at)} {p.note && `· “${p.note}”`}</p>{p.reason && <p className="text-xs text-red-300">Alasan: {p.reason}</p>}</div>
            <div className="flex items-center gap-2"><span className="text-xs text-slate-400">{p.status}</span><Button size="sm" variant="outline" onClick={() => setView(p)} data-testid="admin-payment-view-button">Lihat bukti</Button></div>
          </div>
        ))}
      </div>
      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>Bukti pembayaran · {view?.user_name}</DialogTitle></DialogHeader>
          {view && <>
            <img src={`/api/admin/payments/${view.id}/proof`} alt="Bukti pembayaran" className="max-h-[50vh] w-full rounded-lg object-contain bg-navy" data-testid="admin-proof-image" />
            <p className="text-sm text-slate-300">{view.plan_name} · {rupiah(view.amount)}</p>
            {view.status === "pending" && <div className="grid gap-2">
              <Button onClick={() => approve.mutate(view.id)} disabled={approve.isPending} className="h-11 font-bold" data-testid="admin-approve-button"><Check className="h-4 w-4" />Setujui</Button>
              <Input placeholder="Alasan penolakan (wajib untuk menolak)" value={reason} onChange={(e) => setReason(e.target.value)} data-testid="admin-reject-reason-input" />
              <Button variant="destructive" onClick={() => reject.mutate(view.id)} disabled={reason.length < 3 || reject.isPending} data-testid="admin-reject-button"><X className="h-4 w-4" />Tolak</Button>
            </div>}
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Members() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [q, setQ] = useState("");
  const { data } = useQuery({ queryKey: ["admin-members", q], queryFn: () => apiGet<MemberRow[]>(`/admin/members?q=${encodeURIComponent(q)}`) });
  const [sel, setSel] = useState<MemberRow | null>(null);
  const [badge, setBadge] = useState("Founding Member");
  const upd = (m: MemberRow) => { setSel(m); qc.invalidateQueries({ queryKey: ["admin-members"] }); toast.success("Tersimpan"); };
  const act = useMutation({ mutationFn: (b: { action: string; months?: number; role?: Role }) => apiPost<MemberRow>(`/admin/members/${sel!.id}/action`, b), onSuccess: upd, onError: (e) => toast.error(errMsg(e)) });
  const addB = useMutation({ mutationFn: () => apiPost<MemberRow>(`/admin/members/${sel!.id}/badges`, { badge }), onSuccess: upd, onError: (e) => toast.error(errMsg(e)) });
  const rmB = useMutation({ mutationFn: (b: string) => apiDelete<MemberRow>(`/admin/members/${sel!.id}/badges/${encodeURIComponent(b)}`), onSuccess: upd, onError: (e) => toast.error(errMsg(e)) });
  return (
    <div>
      <Input placeholder="Cari nama, email, atau ID warrior…" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4 h-11 max-w-md" data-testid="admin-member-search" />
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-panel">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-xs text-slate-400"><tr className="border-b border-slate-800">{["Nama", "Peran", "Status", "Paket", "Mulai", "Berlaku", "Badge", ""].map((h) => <th key={h} className="px-3 py-2.5">{h}</th>)}</tr></thead>
          <tbody>
            {data?.map((m) => (
              <tr key={m.id} className="border-b border-slate-800/60" data-testid="admin-member-row">
                <td className="px-3 py-2.5"><p className="font-semibold text-white">{m.name}{m.disabled && <span className="ml-1 text-xs text-red-400">(nonaktif)</span>}</p><p className="text-xs text-slate-400">{m.email} {m.member_id && `· ${m.member_id}`}</p></td>
                <td className="px-3">{ROLE_LABEL[m.role]}</td>
                <td className="px-3">{STATUS_LABEL[m.subscription_status]}{m.invite_pending && <span className="block text-xs text-amber-300">undangan belum diterima</span>}</td>
                <td className="px-3">{m.plan_id ?? "-"}</td>
                <td className="px-3">{tanggal(m.started_at)}</td>
                <td className="px-3">{m.subscription_status === "lifetime" ? "Seumur Hidup" : tanggal(m.expires_at)}</td>
                <td className="px-3 text-xs text-gold">{m.badges.join(", ")}</td>
                <td className="px-3"><Button size="sm" variant="outline" onClick={() => setSel(m)} data-testid="admin-member-manage-button">Kelola</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>{sel?.name}</DialogTitle></DialogHeader>
          {sel && <div className="grid gap-4 text-sm">
            <p className="text-slate-400">{ROLE_LABEL[sel.role]} · {STATUS_LABEL[sel.subscription_status]} · berlaku {sel.subscription_status === "lifetime" ? "Seumur Hidup" : tanggal(sel.expires_at)}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => act.mutate({ action: "extend", months: 1 })} data-testid="member-extend-1-button">+1 bulan</Button>
              <Button size="sm" onClick={() => act.mutate({ action: "extend", months: 6 })} data-testid="member-extend-6-button">+6 bulan</Button>
              <Button size="sm" variant="secondary" onClick={() => act.mutate({ action: "set_lifetime" })} data-testid="member-lifetime-button">Jadikan Lifetime</Button>
              <Button size="sm" variant="outline" onClick={() => act.mutate({ action: "suspend" })} data-testid="member-suspend-button">Tangguhkan</Button>
              <Button size="sm" variant="outline" onClick={() => act.mutate({ action: "activate" })} data-testid="member-activate-button">Aktifkan kembali</Button>
              <Button size="sm" variant="destructive" onClick={() => act.mutate({ action: "deactivate" })} data-testid="member-deactivate-button">Nonaktifkan</Button>
            </div>
            {me?.role === "SUPER_ADMIN" && (
              <div className="grid gap-1"><Label>Peran (Super Admin)</Label>
                <select className="h-10 rounded-md border border-input bg-transparent px-2" value={sel.role} onChange={(e) => act.mutate({ action: "set_role", role: e.target.value as Role })} data-testid="member-role-select">
                  {(["PENDING", "WARRIOR", "FOUNDER", "ADMIN", "SUPER_ADMIN"] as Role[]).map((r) => <option key={r} value={r}>{r}</option>)}
                </select></div>
            )}
            <div>
              <Label>Badge</Label>
              <div className="mt-2 flex flex-wrap gap-2">{sel.badges.map((b) => <span key={b} className="inline-flex items-center gap-1 rounded-full border border-gold/40 px-2 py-0.5 text-xs text-gold">★ {b}<button onClick={() => rmB.mutate(b)} aria-label="Cabut" data-testid="member-badge-remove"><Trash2 className="h-3 w-3" /></button></span>)}</div>
              <div className="mt-2 flex gap-2">
                <Input list="badge-list" value={badge} onChange={(e) => setBadge(e.target.value)} data-testid="member-badge-input" />
                <datalist id="badge-list">{["Founding Member", "Legacy Builder", "Disciplined Warrior", "Journal Master", "Risk Guardian", "Mentor"].map((b) => <option key={b} value={b} />)}</datalist>
                <Button onClick={() => addB.mutate()} data-testid="member-badge-add-button"><Plus className="h-4 w-4" /></Button>
              </div>
            </div>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InviteForm() {
  const { data: s } = useQuery({ queryKey: ["admin-settings"], queryFn: () => apiGet<AdminSettings>("/admin/settings") });
  const [f, setF] = useState({ name: "", email: "", plan_id: "lifetime", founding_member: true });
  const [res, setRes] = useState<InviteOut | null>(null);
  const inv = useMutation({ mutationFn: () => apiPost<InviteOut>("/admin/invite", f), onSuccess: (r) => { setRes(r); setF({ ...f, name: "", email: "" }); toast.success("Anggota diundang"); }, onError: (e) => toast.error(errMsg(e)) });
  return (
    <div className="grid max-w-xl gap-4 rounded-3xl border border-slate-800 bg-panel p-6">
      <p className="text-sm text-slate-400">Untuk anggota komunitas sebelum Januari yang sudah dikonfirmasi lewat grup. Akses Lifetime gratis + badge Founding Member tidak pernah dihanguskan otomatis.</p>
      <div className="grid gap-1.5"><Label>Nama</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="invite-name-input" /></div>
      <div className="grid gap-1.5"><Label>Email</Label><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} data-testid="invite-email-input" /></div>
      <div className="grid gap-1.5"><Label>Paket</Label><select className="h-10 rounded-md border border-input bg-transparent px-2" value={f.plan_id} onChange={(e) => setF({ ...f, plan_id: e.target.value })} data-testid="invite-plan-select">{s?.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.founding_member} onChange={(e) => setF({ ...f, founding_member: e.target.checked })} data-testid="invite-founding-checkbox" />Badge Founding Member (permanen)</label>
      <Button onClick={() => inv.mutate()} disabled={inv.isPending || f.name.length < 2 || !f.email.includes("@")} className="h-11 font-bold" data-testid="invite-submit-button">Undang</Button>
      {res && (
        <div className="rounded-xl border border-teal/30 bg-teal/5 p-4 text-sm" data-testid="invite-result">
          <p className="text-teal">{res.email_sent ? "Email undangan terkirim." : "Email belum terkirim (SMTP belum diatur) — bagikan tautan ini lewat grup:"}</p>
          <div className="mt-2 flex gap-2"><Input readOnly value={res.invite_url} data-testid="invite-url" /><Button variant="outline" size="icon" onClick={() => { navigator.clipboard?.writeText(res.invite_url); toast.success("Disalin"); }} aria-label="Salin"><Copy className="h-4 w-4" /></Button></div>
        </div>
      )}
    </div>
  );
}

function Essays() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-essays"], queryFn: () => apiGet<Essay[]>("/admin/essays") });
  const [edit, setEdit] = useState<Record<string, { s: string; fb: string }>>({});
  const rev = useMutation({ mutationFn: (e: Essay) => apiPost<Essay>(`/admin/essays/${e.id}/review`, { final_score: Number(edit[e.id]?.s ?? e.ai_score ?? 0), mentor_feedback: edit[e.id]?.fb ?? "" }), onSuccess: () => { toast.success("Penilaian disimpan"); qc.invalidateQueries({ queryKey: ["admin-essays"] }); }, onError: (er) => toast.error(errMsg(er)) });
  return (
    <div className="space-y-3">
      {data?.length === 0 && <p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-slate-400" data-testid="essays-empty">Belum ada esai.</p>}
      {data?.map((e) => (
        <div key={e.id} className="rounded-2xl border border-slate-800 bg-panel p-5" data-testid="admin-essay-row">
          <p className="font-semibold text-white">{e.user_name} · {e.module_title} <span className="text-xs text-slate-400">({e.status})</span></p>
          <p className="mt-1 text-xs text-slate-400">{e.question}</p>
          <p className="mt-3 whitespace-pre-wrap text-sm text-slate-200">{e.answer}</p>
          {e.ai_score != null && <p className="mt-2 text-sm text-teal">AI: {e.ai_score}/100 — {e.ai_feedback}</p>}
          {e.status === "reviewed" ? <p className="mt-2 text-sm text-gold">Final: {e.final_score} — {e.mentor_feedback}</p> : (
            <div className="mt-3 grid gap-2 sm:grid-cols-[100px_1fr_auto]">
              <Input type="number" min={0} max={100} placeholder="Skor" value={edit[e.id]?.s ?? String(e.ai_score ?? "")} onChange={(ev) => setEdit({ ...edit, [e.id]: { s: ev.target.value, fb: edit[e.id]?.fb ?? "" } })} data-testid="essay-score-input" />
              <Textarea rows={1} placeholder="Komentar mentor" value={edit[e.id]?.fb ?? ""} onChange={(ev) => setEdit({ ...edit, [e.id]: { s: edit[e.id]?.s ?? String(e.ai_score ?? 0), fb: ev.target.value } })} data-testid="essay-feedback-input" />
              <Button onClick={() => rev.mutate(e)} data-testid="essay-review-button">Simpan</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function SettingsForm() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data } = useQuery({ queryKey: ["admin-settings"], queryFn: () => apiGet<AdminSettings>("/admin/settings") });
  const [s, setS] = useState<AdminSettings | null>(null);
  const cur = s ?? data;
  const save = useMutation({ mutationFn: () => apiPut<AdminSettings>("/admin/settings", cur), onSuccess: () => { toast.success("Pengaturan disimpan"); qc.invalidateQueries({ queryKey: ["config"] }); qc.invalidateQueries({ queryKey: ["admin-settings"] }); }, onError: (e) => toast.error(errMsg(e)) });
  if (!cur) return <div className="h-40 animate-pulse rounded-2xl bg-panel" />;
  const isSuper = me?.role === "SUPER_ADMIN";
  const setPlan = (i: number, p: Partial<Plan>) => setS({ ...cur, plans: cur.plans.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const setBank = (i: number, b: Partial<BankAccount>) => setS({ ...cur, banks: cur.banks.map((x, j) => (j === i ? { ...x, ...b } : x)) });
  return (
    <div className="grid gap-6">
      {!isSuper && <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-200">Hanya Super Admin yang dapat menyimpan perubahan pengaturan.</p>}
      <section className="rounded-3xl border border-slate-800 bg-panel p-5">
        <p className="mb-3 font-semibold text-white">Harga paket</p>
        {cur.plans.map((p, i) => (
          <div key={p.id} className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_140px_1fr_auto]">
            <Input value={p.name} onChange={(e) => setPlan(i, { name: e.target.value })} data-testid={`setting-plan-name-${p.id}`} />
            <Input type="number" value={p.price} onChange={(e) => setPlan(i, { price: Number(e.target.value) })} data-testid={`setting-plan-price-${p.id}`} />
            <Input value={p.tagline} onChange={(e) => setPlan(i, { tagline: e.target.value })} placeholder="Keterangan" />
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={p.highlight} onChange={(e) => setPlan(i, { highlight: e.target.checked })} />Sorot</label>
          </div>
        ))}
      </section>
      <section className="rounded-3xl border border-slate-800 bg-panel p-5">
        <p className="mb-3 font-semibold text-white">Rekening & e-wallet</p>
        {cur.banks.map((b, i) => (
          <div key={b.id} className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-[110px_1fr_1fr_1fr_auto]">
            <select className="h-9 rounded-md border border-input bg-transparent px-2" value={b.kind} onChange={(e) => setBank(i, { kind: e.target.value as BankAccount["kind"] })}><option value="bank">Bank</option><option value="ewallet">E-wallet</option></select>
            <Input value={b.provider} onChange={(e) => setBank(i, { provider: e.target.value })} placeholder="BCA / DANA" data-testid={`setting-bank-provider-${i}`} />
            <Input value={b.number} onChange={(e) => setBank(i, { number: e.target.value })} placeholder="Nomor" data-testid={`setting-bank-number-${i}`} />
            <Input value={b.holder} onChange={(e) => setBank(i, { holder: e.target.value })} placeholder="Atas nama" />
            <Button variant="ghost" size="icon" onClick={() => setS({ ...cur, banks: cur.banks.filter((_, j) => j !== i) })} aria-label="Hapus"><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => setS({ ...cur, banks: [...cur.banks, { id: crypto.randomUUID().slice(0, 8), kind: "bank", provider: "", number: "", holder: "" }] })} data-testid="setting-bank-add-button"><Plus className="h-4 w-4" />Tambah rekening</Button>
      </section>
      <QrisSettings canEdit={isSuper} />
      <section className="grid gap-2 rounded-3xl border border-slate-800 bg-panel p-5">
        <p className="font-semibold text-white">Tautan grup (hanya tampil untuk member aktif)</p>
        {(["whatsapp", "telegram", "discord"] as const).map((k) => <Input key={k} placeholder={`Link ${k}`} value={cur.group_links[k]} onChange={(e) => setS({ ...cur, group_links: { ...cur.group_links, [k]: e.target.value } })} data-testid={`setting-link-${k}`} />)}
      </section>
      <section className="grid gap-2 rounded-3xl border border-slate-800 bg-panel p-5">
        <label className="flex items-center gap-2 font-semibold text-white"><input type="checkbox" checked={cur.maintenance.enabled} onChange={(e) => setS({ ...cur, maintenance: { ...cur.maintenance, enabled: e.target.checked } })} data-testid="setting-maintenance-toggle" />Mode maintenance (admin tetap bisa masuk)</label>
        <Input value={cur.maintenance.message} onChange={(e) => setS({ ...cur, maintenance: { ...cur.maintenance, message: e.target.value } })} />
      </section>
      <Button className="h-12 w-fit rounded-xl px-8 font-bold" disabled={!isSuper || save.isPending} onClick={() => save.mutate()} data-testid="settings-save-button">Simpan pengaturan</Button>
    </div>
  );
}

function QrisSettings({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const { data: cfg } = useConfig();
  const done = (r: OkOut) => { toast.success(r.message); qc.invalidateQueries({ queryKey: ["config"] }); };
  const up = useMutation({ mutationFn: (f: File) => { const fd = new FormData(); fd.append("file", f); return apiUpload<OkOut>("/admin/qris", fd); }, onSuccess: done, onError: (e) => toast.error(errMsg(e)) });
  const rm = useMutation({ mutationFn: () => apiDelete<OkOut>("/admin/qris"), onSuccess: done, onError: (e) => toast.error(errMsg(e)) });
  return (
    <section className="rounded-3xl border border-slate-800 bg-panel p-5" data-testid="qris-settings">
      <p className="font-semibold text-white">QRIS pembayaran</p>
      <p className="mt-1 text-sm text-slate-400">Gambar QRIS tampil di halaman pembayaran sebagai pilihan utama. Ganti kapan saja (JPG/PNG/WEBP, maks 5 MB).</p>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        {cfg?.qris_url ? <img src={cfg.qris_url} alt="QRIS" className="h-40 w-40 rounded-xl bg-white object-contain p-2" data-testid="qris-settings-preview" /> : <div className="grid h-40 w-40 place-items-center rounded-xl border border-dashed border-slate-700 text-xs text-slate-500" data-testid="qris-settings-empty">Belum ada QRIS</div>}
        <div className="grid gap-2">
          <label className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer", !canEdit && "pointer-events-none opacity-50")} data-testid="qris-upload-label">
            {up.isPending ? "Mengunggah…" : cfg?.qris_url ? "Ganti gambar QRIS" : "Unggah gambar QRIS"}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={!canEdit} onChange={(e) => e.target.files?.[0] && up.mutate(e.target.files[0])} data-testid="qris-file-input" />
          </label>
          {cfg?.qris_url && <Button variant="ghost" size="sm" disabled={!canEdit} onClick={() => rm.mutate()} data-testid="qris-remove-button">Hapus QRIS</Button>}
        </div>
      </div>
    </section>
  );
}
