import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";

const GOOGLE_ATTEMPT_COOKIE = "flowca_google";
/** Hanya dikirim browser ke halaman callback, bukan ke semua halaman. */
const COOKIE_PATH = "/auth/callback";
/** Batas waktu memilih akun di halaman Google. */
const MAX_AGE_SECONDS = 10 * 60;

const attemptSchema = z.object({ state: z.string().min(1), codeVerifier: z.string().min(1) });
export type GoogleAttempt = z.infer<typeof attemptSchema>;

/** Tempat menyimpan satu percobaan masuk dengan Google. Dipisah sebagai type supaya test bisa memakai versi palsu. */
export type GoogleAttemptStore = {
  save(attempt: GoogleAttempt): Promise<void>;
  /** Membaca lalu langsung menghapusnya, jadi satu percobaan hanya bisa dipakai sekali. */
  take(): Promise<GoogleAttempt | undefined>;
};

/**
 * `sameSite: "lax"` wajib di sini: dengan "strict", browser tidak mengirim cookie saat kembali dari google.com.
 * Hanya boleh dipanggil dari Server Action atau Route Handler.
 */
export function createGoogleAttemptCookie(options: { secure: boolean }): GoogleAttemptStore {
  return {
    async save(attempt) {
      (await cookies()).set(GOOGLE_ATTEMPT_COOKIE, JSON.stringify(attempt), {
        httpOnly: true,
        secure: options.secure,
        sameSite: "lax",
        path: COOKIE_PATH,
        maxAge: MAX_AGE_SECONDS,
      });
    },
    async take() {
      const store = await cookies();
      const value = store.get(GOOGLE_ATTEMPT_COOKIE)?.value;
      if (!value) return undefined;
      store.delete({ name: GOOGLE_ATTEMPT_COOKIE, path: COOKIE_PATH });
      try {
        return attemptSchema.safeParse(JSON.parse(value)).data;
      } catch {
        return undefined;
      }
    },
  };
}
