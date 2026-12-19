import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { container } from "@/di/container";
import { GOOGLE_CALLBACK_RESULTS } from "@/modules/auth/domain/auth-gateway";
import { AuthCallbackScreen } from "@/modules/auth/presentation/screens/auth-screens";

export const metadata: Metadata = { title: "Menghubungkan akun" };

export default function AuthCallbackResultPage({ searchParams }: PageProps<"/auth/callback/result">) {
  return (
    <Suspense>
      <AuthCallbackContent searchParams={searchParams} />
    </Suspense>
  );
}

/** `status` hanya menentukan teks yang tampil. Sesinya sendiri ada di cookie httpOnly, jadi mengubah URL ini tidak memberi akses apa pun. */
async function AuthCallbackContent({ searchParams }: Pick<PageProps<"/auth/callback/result">, "searchParams">) {
  await connection();
  const { status } = await searchParams;
  const result = GOOGLE_CALLBACK_RESULTS.find((value) => value === status) ?? "error";
  return <AuthCallbackScreen prototype={container.isPrototypeMode()} result={result} />;
}
