"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Button, ButtonLink } from "@/shared/ui/primitives/button";
import { Card } from "@/shared/ui/primitives/card";
import { Notice } from "@/shared/ui/primitives/notice";
import { TextField } from "@/shared/ui/primitives/text-field";
import { requestPasswordResetAction, resendPasswordResetAction, type ForgotState } from "../actions";
import { AuthFormCard } from "./auth-parts";

const COOLDOWN_SECONDS = 30;
const initialState: ForgotState = { status: "idle" };

/**
 * Layar Lupa password (dibuka dari link "Lupa password?" di layar Login).
 *
 * Dengan Cache Components, Next menyimpan halaman yang pernah dibuka di dalam React <Activity>, termasuk
 * state-nya. Tanpa `key`, membuka Lupa password untuk kedua kalinya masih menampilkan "Cek inbox kamu"
 * dari permintaan sebelumnya. `bfcacheId` berganti setiap kali halaman dibuka lewat <Link> atau router.push,
 * jadi form dibuat ulang dari awal; saat tombol back/forward browser ditekan, nilainya tetap.
 */
export function ForgotPasswordFlow(props: { prototype: boolean }) {
  const router = useRouter();
  return <ForgotPasswordSteps key={router.bfcacheId} {...props} />;
}

/**
 * Dua state: form email, lalu "Cek inbox kamu" dengan cooldown kirim ulang 30 detik.
 * `prototype`: link contoh ke layar Reset password hanya muncul di mode mock, karena di mode API
 * link aslinya ada di email (di lokal bisa dibuka lewat Mailpit, http://localhost:8025).
 */
function ForgotPasswordSteps({ prototype }: { prototype: boolean }) {
  const [email, setEmail] = useState("");
  const [editing, setEditing] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resendError, setResendError] = useState<string>();
  const [state, formAction, pending] = useActionState(async (prev: ForgotState, formData: FormData) => {
    const next = await requestPasswordResetAction(prev, formData);
    if (next.status === "sent") {
      setEditing(false);
      setCooldown(COOLDOWN_SECONDS);
    }
    return next;
  }, initialState);
  const sent = state.status === "sent" && !editing;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1_000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (sent) {
    return (
      <>
        <div role="status" className="flex flex-col gap-2 text-center">
          <h1 className="m-0 font-display text-28 font-bold">Cek inbox kamu</h1>
          <p className="m-0 text-15 leading-[1.45] text-ink-600">
            Kalau <strong className="text-ink">{state.email}</strong> terdaftar, link reset sudah kami kirim. Link berlaku 30 menit.
          </p>
        </div>
        <Card className="flex flex-col gap-3 p-4.5">
          <div className="text-14 leading-[1.45] text-ink-600">Tidak ada di inbox? Cek folder spam atau promosi, atau kirim ulang.</div>
          <Button
            tone="white"
            size={50}
            font="body-sm"
            block
            disabled={cooldown > 0}
            onClick={async () => {
              setCooldown(COOLDOWN_SECONDS);
              setResendError(await resendPasswordResetAction(state.email));
            }}
          >
            {cooldown > 0 ? `Kirim ulang dalam ${cooldown} dtk` : "Kirim ulang email"}
          </Button>
          {resendError && <Notice tone="error">{resendError}</Notice>}
          {prototype && (
            <Link href="/reset-password?token=demo" className="py-2.5 text-center text-13 font-bold">
              Buka contoh link reset (prototipe) →
            </Link>
          )}
        </Card>
        <ButtonLink href="/login" tone="coral" block>
          Kembali ke login
        </ButtonLink>
        <button
          type="button"
          onClick={() => {
            setEditing(true);
            setCooldown(0);
            setResendError(undefined);
          }}
          className="min-h-11 cursor-pointer border-0 bg-transparent font-body text-14 font-semibold text-ink underline"
        >
          Salah email? Ubah
        </button>
      </>
    );
  }

  const error = state.status === "error" ? state.fieldErrors.email : undefined;
  // Pesan yang bukan milik field email: server mati, atau terlalu banyak permintaan dari IP ini (429).
  const formError = state.status === "error" ? state.fieldErrors.form : undefined;
  return (
    <>
      <div className="flex flex-col gap-1.5 text-center">
        <h1 className="m-0 font-display text-28 font-bold">Lupa password?</h1>
        <p className="m-0 text-15 leading-[1.45] text-ink-600">Tenang, terjadi ke semua orang. Masukkan email akunmu, kami kirim link untuk bikin password baru.</p>
      </div>
      <AuthFormCard action={formAction} noValidate>
        <TextField
          id="fp-email"
          name="email"
          type="email"
          label="Email terdaftar"
          autoComplete="email"
          inputMode="email"
          placeholder="nama@email.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={error}
        />
        {formError && <Notice tone="error">{formError}</Notice>}
        <Button type="submit" tone="cyan" block disabled={pending}>
          {pending ? "Mengirim…" : "Kirim link reset"}
        </Button>
      </AuthFormCard>
      <div className="mt-auto text-center text-15">
        Ingat password-nya?{" "}
        <Link href="/login" className="font-bold">
          Kembali ke login
        </Link>
      </div>
    </>
  );
}
