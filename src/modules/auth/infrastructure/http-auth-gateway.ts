import { ValidationError } from "@/shared/domain/errors";
import type { HttpClient } from "@/shared/infrastructure/http/http-client";
import { HttpError } from "@/shared/infrastructure/http/http-error";
import type { AccessTokenStore } from "@/shared/infrastructure/session/access-token-cookie";
import type { GoogleAttemptStore } from "@/shared/infrastructure/session/google-attempt-cookie";
import type { AuthGateway, GoogleCallbackResult, GoogleSignInResult, PasswordSignInResult, ResetPasswordResult, ResetTokenStatus } from "../domain/auth-gateway";
import type { UserProfile } from "../domain/user";
import { accessTokenDtoSchema, googleSignInDtoSchema, googleStartDtoSchema, resetTokenDtoSchema, toFieldMessages, toRegisterBody, toUserProfile, userDtoSchema } from "./user-dto";

/**
 * Gateway auth yang memanggil backend (dipakai saat AUTH_MODE=api).
 * `tokens` menyimpan sesi login, `googleAttempts` menyimpan satu percobaan masuk dengan Google yang sedang berjalan.
 */
export class HttpAuthGateway implements AuthGateway {
  constructor(
    private readonly http: HttpClient,
    private readonly tokens: AccessTokenStore,
    private readonly googleAttempts: GoogleAttemptStore,
  ) {}

  /**
   * Login dengan email. Token dari backend disimpan di cookie httpOnly.
   * "Ingat saya" dicentang: cookie berlaku selama `expires_in` (1 hari).
   * Tidak dicentang: session cookie yang hilang saat browser ditutup.
   */
  async signInWithPassword(input: { email: string; password: string; remember: boolean }): Promise<PasswordSignInResult> {
    try {
      const dto = await this.http.request("/auth/login", {
        method: "POST",
        body: { email: input.email, password: input.password },
        schema: accessTokenDtoSchema,
      });
      await this.tokens.save(dto.access_token, input.remember ? dto.expires_in : undefined);
      return { status: "signed-in" };
    } catch (error) {
      if (error instanceof HttpError && error.code === "INVALID_CREDENTIALS") return { status: "invalid-credentials" };
      throw toFormError(error);
    }
  }

  async signOut() {
    await this.tokens.clear();
  }

  async register(input: { name: string; email: string; password: string }): Promise<UserProfile> {
    try {
      const dto = await this.http.request("/auth/register", {
        method: "POST",
        body: toRegisterBody(input),
        schema: userDtoSchema,
      });
      return toUserProfile(dto);
    } catch (error) {
      throw toFormError(error);
    }
  }

  /** PATCH /auth/me. Nama kosong atau terlalu panjang (400) menjadi ValidationError di field name. */
  async updateName(name: string): Promise<UserProfile> {
    try {
      const dto = await this.http.request("/auth/me", { method: "PATCH", body: { name }, schema: userDtoSchema });
      return toUserProfile(dto);
    } catch (error) {
      throw toFormError(error);
    }
  }

  /** Profil user pemilik token di cookie (`GET /auth/me`). Dipakai kartu profil dan sapaan Catat cepat. */
  async currentUser(): Promise<UserProfile> {
    const dto = await this.http.request("/auth/me", { schema: userDtoSchema });
    return toUserProfile(dto);
  }

  /** Tombol "Lanjutkan dengan Google": meminta alamat Google ke backend dan mengingat `state` untuk dicocokkan saat kembali. */
  async signInWithGoogle(): Promise<GoogleSignInResult> {
    try {
      const dto = await this.http.request("/auth/google/start", { method: "POST", schema: googleStartDtoSchema });
      await this.googleAttempts.save({ state: dto.state, codeVerifier: dto.code_verifier });
      return { status: "redirect", url: dto.authorization_url };
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      const message = error.code === "GOOGLE_UNAVAILABLE" ? error.message : "Server sedang tidak bisa dihubungi. Coba lagi sebentar lagi.";
      return { status: "error", message };
    }
  }

  /** Pengguna kembali dari Google. Semua kegagalan menjadi hasil "error" supaya layar callback yang menjelaskannya. */
  async completeGoogleCallback(input: { code?: string; state?: string; error?: string }): Promise<GoogleCallbackResult> {
    const attempt = await this.googleAttempts.take();
    if (input.error === "access_denied") return "cancelled";
    // `state` harus berasal dari browser ini. Tanpa pemeriksaan ini, orang lain bisa mengirim link callback
    // berisi `code` miliknya, dan korban tanpa sadar mencatat keuangan di akun orang itu (login CSRF).
    if (input.error || !input.code || !attempt || input.state !== attempt.state) return "error";

    try {
      const dto = await this.http.request("/auth/google", {
        method: "POST",
        body: { code: input.code, code_verifier: attempt.codeVerifier },
        schema: googleSignInDtoSchema,
      });
      await this.tokens.save(dto.access_token, dto.expires_in);
      return dto.is_new_user ? "newUser" : "returning";
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      console.error("[completeGoogleCallback]", error.status, error.code, error.message);
      return "error";
    }
  }

  /**
   * Tombol "Kirim link reset" dan "Kirim ulang email" di layar Lupa password.
   * Backend selalu membalas 202, baik email terdaftar maupun tidak (API-CONTRACT.md bagian 4.13).
   * Format email salah (400) dan terlalu banyak permintaan (429) menjadi ValidationError untuk form.
   */
  async requestPasswordReset(email: string): Promise<void> {
    try {
      await this.http.requestNoContent("/auth/password-reset/request", { method: "POST", body: { email } });
    } catch (error) {
      throw toFormError(error);
    }
  }

  /** Dipanggil saat link reset dari email dibuka (halaman /reset-password?token=...). */
  async verifyResetToken(token: string): Promise<ResetTokenStatus> {
    // Link tanpa token tidak perlu dikirim ke backend, hasilnya pasti tidak berlaku.
    if (!token) return { status: "expired" };
    try {
      const dto = await this.http.request("/auth/password-reset/verify", { method: "POST", body: { token }, schema: resetTokenDtoSchema });
      return { status: "valid", email: dto.email };
    } catch (error) {
      if (isInvalidResetToken(error)) return { status: "expired" };
      throw error;
    }
  }

  /** Tombol "Simpan password" di layar Reset password. Setelah berhasil, semua sesi lama dikeluarkan backend. */
  async resetPassword(input: { token: string; password: string }): Promise<ResetPasswordResult> {
    try {
      await this.http.requestNoContent("/auth/password-reset/confirm", { method: "POST", body: input });
      return "done";
    } catch (error) {
      // Link habis saat form sedang diisi (lewat 30 menit, atau sudah dipakai di tab lain).
      if (isInvalidResetToken(error)) return "expired";
      throw toFormError(error);
    }
  }
}

/**
 * Menerjemahkan error HTTP menjadi ValidationError, supaya Server Action bisa menampilkannya
 * di bawah field yang tepat tanpa tahu apa pun soal HTTP.
 * Dipakai oleh register dan login.
 * - 400 VALIDATION_ERROR dan 409 EMAIL_ALREADY_REGISTERED: pesan per field dari `details.fieldErrors`.
 * - Backend mati atau timeout: pesan umum di field "form".
 * - 429 TOO_MANY_REQUESTS (terlalu banyak login gagal): pesan dari backend di field "form".
 * Error lain (500, INVALID_RESPONSE) diteruskan apa adanya ke error boundary.
 */
function toFormError(error: unknown): unknown {
  if (!(error instanceof HttpError)) return error;
  if (error.isNetworkError) {
    return new ValidationError("Server sedang tidak bisa dihubungi. Coba lagi sebentar lagi.", "form");
  }
  if (error.status === 429) return new ValidationError(error.message, "form");
  if (error.status === 400 || error.status === 409) {
    const [first] = toFieldMessages(error.details);
    return new ValidationError(first?.message ?? error.message, toFormField(first?.field));
  }
  // Server error (misalnya database mati): tampilkan pesan di form, bukan halaman error penuh,
  // supaya user tetap di layar Login atau Daftar dan bisa mencoba lagi.
  if (error.status >= 500) return new ValidationError("Server sedang bermasalah. Coba lagi sebentar lagi.", "form");
  return error;
}

function isInvalidResetToken(error: unknown): boolean {
  return error instanceof HttpError && error.code === "INVALID_RESET_TOKEN";
}

/** Nama field backend menjadi nama field di form Daftar ("terms_accepted" ditampilkan di bawah centang "terms"). */
function toFormField(field: string | undefined): string {
  if (!field) return "form";
  return field === "terms_accepted" ? "terms" : field;
}
