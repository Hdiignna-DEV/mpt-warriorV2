import { useQuery } from "@tanstack/react-query";
import { ApiError, apiGet } from "@/lib/api";
import type { Me, PublicConfig, SubStatus } from "@/lib/types";

export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
export const tanggal = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-";

export const STATUS_LABEL: Record<SubStatus, string> = {
  none: "Akun Gratis", pending_verification: "Menunggu Verifikasi", active: "Aktif", suspended: "Ditangguhkan",
  expired: "Kedaluwarsa", lifetime: "Lifetime",
};
export const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Super Admin", ADMIN: "Mentor", WARRIOR: "Warrior", FOUNDER: "Founding Member", PENDING: "Akun Gratis",
};

export function errMsg(e: unknown, fallback = "Terjadi kesalahan"): string {
  if (e instanceof ApiError) {
    const d = (e.body as { detail?: unknown } | null)?.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d) && d[0]?.msg) return String(d[0].msg);
  }
  return fallback;
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await apiGet<Me>("/auth/me");
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    retry: false,
    staleTime: 30_000,
  });
}

export function useConfig() {
  return useQuery({ queryKey: ["config"], queryFn: () => apiGet<PublicConfig>("/public/config"), staleTime: 60_000 });
}

/** Multipart upload through the same /api base (api.ts helpers only send JSON). */
export async function apiUpload<T>(path: string, form: FormData): Promise<T> {
  const res = await fetch(`/api${path}`, { method: "POST", body: form });
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null));
  return (await res.json()) as T;
}
