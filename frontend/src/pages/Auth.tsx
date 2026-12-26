import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo, PasswordInput, arkaImg } from "@/components/shared";
import { apiGet, apiPost } from "@/lib/api";
import { errMsg } from "@/lib/hooks";
import { beginSession } from "@/lib/session";
import type { Me, OkOut } from "@/lib/types";

function Shell({ title, sub, children, pose = "onboarding" }: { title: string; sub: string; children: React.ReactNode; pose?: string }) {
  return (
    <div className="grid min-h-screen bg-navy md:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-slate-800 bg-gradient-to-br from-[#0B1B38] to-navy md:flex md:flex-col md:justify-between md:p-10">
        <div className="absolute inset-0 hex-bg" />
        <div className="relative"><Logo /></div>
        <div className="relative">
          <img src={arkaImg(pose)} alt="Commander Arka" className="h-80 object-contain animate-float" />
          <div className="mt-6 max-w-sm rounded-2xl border border-teal/30 bg-panel/80 p-4 backdrop-blur">
            <p className="text-[11px] font-bold tracking-[0.2em] text-teal uppercase">Briefing Arka</p>
            <p className="mt-1 text-sm text-slate-200 italic">“Warrior sejati masuk market dengan rencana, bukan dengan harapan.”</p>
          </div>
        </div>
        <p className="relative font-mono text-xs tracking-[0.3em] text-gold">NO PLAN, NO TRADE.</p>
      </div>
      <div className="flex flex-col justify-center px-5 py-10 sm:px-12">
        <div className="mb-8 md:hidden"><Logo /></div>
        <div className="mx-auto w-full max-w-md animate-rise">
          <h1 className="text-3xl font-extrabold text-white">{title}</h1>
          <p className="mt-2 text-sm text-slate-400">{sub}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, id, type, ...p }: { label: string; id: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="grid gap-1.5"><Label htmlFor={id}>{label}</Label>
      {type === "password" ? <PasswordInput id={id} className="h-12" data-testid={id} {...p} /> : <Input id={id} type={type} className="h-12" data-testid={id} {...p} />}
    </div>
  );
}

export function Login() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgot, setForgot] = useState(false);
  const login = useMutation({
    mutationFn: () => apiPost<Me>("/auth/login", { email, password }),
    onSuccess: (me) => { beginSession(); nav(sp.get("next") || (me.is_admin ? "/admin" : "/member")); },
    onError: (e) => toast.error(errMsg(e, "Gagal masuk")),
  });
  const reset = useMutation({
    mutationFn: () => apiPost<OkOut>("/auth/forgot", { email }),
    onSuccess: (r) => toast.success(r.message), onError: (e) => toast.error(errMsg(e)),
  });
  return (
    <Shell title={forgot ? "Lupa password" : "Masuk, Warrior"} sub={forgot ? "Masukkan email akunmu, kami kirim tautan reset." : "Lanjutkan perjalanan Plan Warrior-mu."}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (forgot) reset.mutate(); else login.mutate(); }}>
        <Field label="Email" id="login-email-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        {!forgot && <Field label="Password" id="login-password-input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />}
        <Button type="submit" className="h-12 rounded-xl text-base font-bold" disabled={login.isPending || reset.isPending} data-testid="login-submit-button">
          {forgot ? "Kirim tautan reset" : login.isPending ? "Memproses…" : "Masuk"}
        </Button>
        <button type="button" className="text-left text-sm text-teal hover:underline" onClick={() => setForgot(!forgot)} data-testid="login-forgot-toggle">{forgot ? "← Kembali ke login" : "Lupa password?"}</button>
      </form>
      <p className="mt-8 text-sm text-slate-400">Belum punya akun? <Link to="/daftar" className="font-semibold text-gold" data-testid="login-register-link">Daftar gratis</Link></p>
    </Shell>
  );
}

export function Register() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", whatsapp: "", password: "" });
  const reg = useMutation({
    mutationFn: () => apiPost<Me>("/auth/register", { ...f, whatsapp: f.whatsapp || null }),
    onSuccess: () => { beginSession(); toast.success("Akun dibuat. Selamat datang, Recruit!"); nav(sp.get("plan") ? `/member/upgrade?plan=${sp.get("plan")}` : "/member"); },
    onError: (e) => toast.error(errMsg(e, "Gagal mendaftar")),
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Shell title="Daftar akun gratis" sub="Akses dashboard dasar, Edisi Umum, dan cicipan 2 pelajaran modul member.">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); reg.mutate(); }}>
        <Field label="Nama lengkap" id="register-name-input" required minLength={2} value={f.name} onChange={set("name")} />
        <Field label="Email" id="register-email-input" type="email" required value={f.email} onChange={set("email")} />
        <Field label="No. WhatsApp (opsional, tidak ditampilkan publik)" id="register-whatsapp-input" value={f.whatsapp} onChange={set("whatsapp")} inputMode="tel" />
        <Field label="Password (min. 8 karakter)" id="register-password-input" type="password" required minLength={8} value={f.password} onChange={set("password")} autoComplete="new-password" />
        <Button type="submit" className="h-12 rounded-xl text-base font-bold" disabled={reg.isPending} data-testid="register-submit-button">{reg.isPending ? "Memproses…" : "Buat akun"}</Button>
        <p className="text-xs text-slate-500">Dengan mendaftar kamu memahami bahwa konten MPT adalah edukasi, bukan sinyal, dan trading berisiko tinggi.</p>
      </form>
      <p className="mt-6 text-sm text-slate-400">Sudah punya akun? <Link to="/login" className="font-semibold text-gold" data-testid="register-login-link">Masuk</Link></p>
    </Shell>
  );
}

function SetPassword({ mode }: { mode: "invite" | "reset" }) {
  const { token = "" } = useParams();
  const nav = useNavigate();
  const [pw, setPw] = useState("");
  const info = useQuery({ queryKey: ["invite", token], queryFn: () => apiGet<OkOut>(`/auth/invite/${token}`), enabled: mode === "invite", retry: false });
  const m = useMutation({
    mutationFn: () => apiPost<Me>(mode === "invite" ? "/auth/invite/accept" : "/auth/reset", { token, password: pw }),
    onSuccess: () => { beginSession(); toast.success("Password tersimpan"); nav("/member"); },
    onError: (e) => toast.error(errMsg(e)),
  });
  return (
    <Shell pose="victory" title={mode === "invite" ? `Selamat datang kembali${info.data ? ", " + info.data.message : ""}!` : "Buat password baru"}
      sub={mode === "invite" ? "Akses member kamu sudah aktif. Buat password untuk masuk." : "Masukkan password baru untuk akunmu."}>
      {mode === "invite" && info.isError ? <p className="text-red-300" data-testid="invite-invalid">Undangan tidak ditemukan atau sudah dipakai.</p> : (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
          <Field label="Password baru (min. 8 karakter)" id="set-password-input" type="password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} />
          <Button type="submit" className="h-12 rounded-xl font-bold" disabled={m.isPending} data-testid="set-password-submit-button">Simpan & masuk</Button>
        </form>
      )}
    </Shell>
  );
}
export const Invite = () => <SetPassword mode="invite" />;
export const ResetPassword = () => <SetPassword mode="reset" />;
