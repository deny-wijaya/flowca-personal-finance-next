import type { UserProfile } from "./user";

export type PasswordSignInResult = { status: "signed-in" } | { status: "prototype" } | { status: "invalid-credentials" };
/** "redirect": browser harus dibuka ke halaman Google. "success" dan "cancelled" hanya dari gateway tiruan. */
export type GoogleSignInResult = { status: "redirect"; url: string } | { status: "success" } | { status: "cancelled" } | { status: "error"; message: string };
export const GOOGLE_CALLBACK_RESULTS = ["newUser", "returning", "cancelled", "error"] as const;
export type GoogleCallbackResult = (typeof GOOGLE_CALLBACK_RESULTS)[number];
export type ResetTokenStatus = { status: "valid"; email: string } | { status: "expired" };
/** "expired": link reset sudah kedaluwarsa atau sudah dipakai, termasuk kalau habis saat form sedang diisi. */
export type ResetPasswordResult = "done" | "expired";

/**
 * Port autentikasi. Implementasinya HttpAuthGateway (backend, AUTH_MODE=api) dan
 * MockAuthGateway (mode prototipe).
 */
export interface AuthGateway {
  currentUser(): Promise<UserProfile>;
  signInWithPassword(input: { email: string; password: string; remember: boolean }): Promise<PasswordSignInResult>;
  signInWithGoogle(): Promise<GoogleSignInResult>;
  completeGoogleCallback(input: { code?: string; state?: string; error?: string }): Promise<GoogleCallbackResult>;
  register(input: { name: string; email: string; password: string }): Promise<UserProfile>;
  /** Mengganti nama user yang sedang login (PATCH /auth/me), dari langkah "Nama tampilan" di onboarding. */
  updateName(name: string): Promise<UserProfile>;
  requestPasswordReset(email: string): Promise<void>;
  verifyResetToken(token: string): Promise<ResetTokenStatus>;
  resetPassword(input: { token: string; password: string }): Promise<ResetPasswordResult>;
  signOut(): Promise<void>;
}
