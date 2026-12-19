import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { container } from "@/di/container";

/**
 * GET /auth/callback: tujuan Google setelah pengguna memilih akun (API-CONTRACT.md bagian 4.16).
 * Cookie sesi hanya boleh disimpan di Route Handler atau Server Action, jadi prosesnya di sini dan layarnya
 * di /auth/callback/result. Redirect ini juga menghilangkan `code` dari address bar dan riwayat browser.
 */
export async function GET(request: NextRequest) {
  const pick = (key: string) => request.nextUrl.searchParams.get(key) ?? undefined;
  const result = await container.auth().completeGoogleCallback({ code: pick("code"), state: pick("state"), error: pick("error") });
  redirect(`/auth/callback/result?status=${result}`);
}
