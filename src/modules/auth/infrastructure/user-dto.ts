import { z } from "zod";
import type { UserProfile } from "../domain/user";

/**
 * Bentuk data auth sesuai kontrak backend (`express-personal-finance/docs/API-CONTRACT.md` bagian 4.1 dan 4.2).
 * Kalau backend mengubah format, cukup ubah file ini. Domain dan UI tidak ikut berubah.
 */
export const userDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  google_connected: z.boolean(),
  created_at: z.iso.datetime({ offset: true }),
});

export type UserDto = z.infer<typeof userDtoSchema>;

/** Akun yang terhubung ke Google diberi label "Masuk via Google" di kartu profil (bagian 4.3). */
export function toUserProfile(dto: UserDto): UserProfile {
  return { id: dto.id, name: dto.name, email: dto.email, signInMethod: dto.google_connected ? "google" : "email" };
}

/**
 * Body request `POST /auth/register`. `confirm` hanya dicek di frontend. Centang persetujuan dikirim sebagai
 * `terms_accepted: true`; registerAction sudah menolak form yang belum dicentang sebelum sampai ke sini.
 */
export function toRegisterBody(input: { name: string; email: string; password: string }) {
  return { name: input.name, email: input.email, password: input.password, terms_accepted: true };
}

/** Response POST /auth/password-reset/verify (API-CONTRACT.md bagian 4.13). */
export const resetTokenDtoSchema = z.object({ email: z.string() });

/** Response `POST /auth/login`. */
export const accessTokenDtoSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
});

/** Response `POST /auth/google/start` (bagian 4.16). */
export const googleStartDtoSchema = z.object({
  authorization_url: z.url({ protocol: /^https$/ }),
  state: z.string().min(1),
  code_verifier: z.string().min(1),
});

/** Response `POST /auth/google` (bagian 4.16). */
export const googleSignInDtoSchema = accessTokenDtoSchema.extend({ is_new_user: z.boolean() });

/** `details` dari error 400/409 backend: `{ fieldErrors: { email: ["..."] } }`. */
const fieldErrorsDetailsSchema = z.object({
  fieldErrors: z.record(z.string(), z.array(z.string()).optional()),
});

/** Mengambil pesan error pertama per field dari `details`. Hasilnya `[]` kalau bentuknya tidak dikenal. */
export function toFieldMessages(details: unknown): Array<{ field: string; message: string }> {
  const parsed = fieldErrorsDetailsSchema.safeParse(details);
  if (!parsed.success) return [];
  return Object.entries(parsed.data.fieldErrors).flatMap(([field, messages]) =>
    messages?.[0] ? [{ field, message: messages[0] }] : [],
  );
}
