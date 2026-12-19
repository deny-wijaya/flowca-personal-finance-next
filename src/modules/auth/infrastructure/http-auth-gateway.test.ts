import { afterEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/shared/domain/errors";
import { HttpClient } from "@/shared/infrastructure/http/http-client";
import type { AccessTokenStore } from "@/shared/infrastructure/session/access-token-cookie";
import type { GoogleAttempt, GoogleAttemptStore } from "@/shared/infrastructure/session/google-attempt-cookie";
import { HttpAuthGateway } from "./http-auth-gateway";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function setup(fetchImpl: typeof fetch) {
  const fetchMock = vi.fn(fetchImpl);
  vi.stubGlobal("fetch", fetchMock);
  const http = new HttpClient({ baseUrl: "https://api.example.test/api/v1", timeoutMs: 1_000 });
  // Penyimpan token palsu: mencatat apa yang disimpan, tanpa cookie sungguhan.
  const saved: { token?: string; maxAge?: number; cleared: boolean } = { cleared: false };
  const tokens: AccessTokenStore = {
    read: async () => saved.token,
    save: async (token, maxAge) => {
      saved.token = token;
      saved.maxAge = maxAge;
    },
    clear: async () => {
      saved.cleared = true;
    },
  };
  const google: { attempt?: GoogleAttempt } = {};
  const googleAttempts: GoogleAttemptStore = {
    save: async (attempt) => {
      google.attempt = attempt;
    },
    take: async () => {
      const { attempt } = google;
      google.attempt = undefined;
      return attempt;
    },
  };
  return { fetchMock, saved, google, gateway: new HttpAuthGateway(http, tokens, googleAttempts) };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const rani = { name: "Rani Putri", email: "rani@email.com", password: "rahasia123" };

/** Menangkap error yang dilempar supaya bisa diperiksa field dan pesannya. */
async function errorOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Seharusnya melempar error");
}

describe("HttpAuthGateway.register", () => {
  it("mengirim POST /auth/register dan memetakan UserDto ke UserProfile", async () => {
    const { fetchMock, gateway } = setup(async () =>
      jsonResponse(
        { data: { id: "usr_1", name: "Rani Putri", email: "rani@email.com", google_connected: false, created_at: "2026-11-21T03:00:00.000Z" } },
        201,
      ),
    );

    const user = await gateway.register(rani);

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.test/api/v1/auth/register");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ ...rani, terms_accepted: true });
    expect(user).toEqual({ id: "usr_1", name: "Rani Putri", email: "rani@email.com", signInMethod: "email" });
  });

  it("409 EMAIL_ALREADY_REGISTERED menjadi ValidationError di field email", async () => {
    const message = "Email sudah terdaftar. Silakan masuk.";
    const { gateway } = setup(async () =>
      jsonResponse(
        { error: { code: "EMAIL_ALREADY_REGISTERED", message, details: { fieldErrors: { email: [message] } } } },
        409,
      ),
    );

    const error = await errorOf(gateway.register(rani));
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ field: "email", message });
  });

  it("400 dari aturan password menjadi ValidationError di field password", async () => {
    const message = "Password harus mengandung huruf dan angka";
    const { gateway } = setup(async () =>
      jsonResponse({ error: { code: "VALIDATION_ERROR", message, details: { fieldErrors: { password: [message] } } } }, 400),
    );

    expect(await errorOf(gateway.register({ ...rani, password: "rahasiasekali" }))).toMatchObject({
      field: "password",
      message,
    });
  });

  it("backend mati menjadi ValidationError di field form", async () => {
    const { gateway } = setup(async () => {
      throw new TypeError("fetch failed");
    });

    const error = await errorOf(gateway.register(rani));
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ field: "form" });
  });

  it("error 500 menjadi pesan di form, bukan halaman error penuh", async () => {
    const { gateway } = setup(async () =>
      jsonResponse({ error: { code: "INTERNAL_ERROR", message: "Terjadi kesalahan di server" } }, 500),
    );

    const error = await errorOf(gateway.register(rani));
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ field: "form", message: "Server sedang bermasalah. Coba lagi sebentar lagi." });
  });

  it("mengirim terms_accepted: true, dan error terms_accepted tampil di field terms", async () => {
    const { fetchMock, gateway } = setup(async () =>
      jsonResponse(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Data request tidak valid",
            details: { fieldErrors: { terms_accepted: ["Kamu perlu menyetujui Syarat Layanan dan Kebijakan Privasi"] } },
          },
        },
        400,
      ),
    );
    const error = await errorOf(gateway.register(rani));
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({ terms_accepted: true });
    expect(error).toMatchObject({ field: "terms" });
  });
});

describe("HttpAuthGateway.signInWithPassword", () => {
  const login = { email: "rani@email.com", password: "rahasia123", remember: true };

  it("mengirim POST /auth/login dan menyimpan token selama expires_in kalau Ingat saya dicentang", async () => {
    const { fetchMock, saved, gateway } = setup(async () =>
      jsonResponse({ data: { access_token: "eyJ.token.rani", expires_in: 86_400 } }),
    );

    expect(await gateway.signInWithPassword(login)).toEqual({ status: "signed-in" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.test/api/v1/auth/login");
    expect(JSON.parse(String(init?.body))).toEqual({ email: "rani@email.com", password: "rahasia123" });
    expect(saved).toMatchObject({ token: "eyJ.token.rani", maxAge: 86_400 });
  });

  it("tanpa Ingat saya, token disimpan sebagai session cookie (tanpa maxAge)", async () => {
    const { saved, gateway } = setup(async () => jsonResponse({ data: { access_token: "eyJ.token.rani", expires_in: 86_400 } }));
    await gateway.signInWithPassword({ ...login, remember: false });
    expect(saved).toMatchObject({ token: "eyJ.token.rani", maxAge: undefined });
  });

  it("401 INVALID_CREDENTIALS menjadi status invalid-credentials dan tidak menyimpan token", async () => {
    const { saved, gateway } = setup(async () =>
      jsonResponse({ error: { code: "INVALID_CREDENTIALS", message: "Email atau password salah." } }, 401),
    );
    expect(await gateway.signInWithPassword(login)).toEqual({ status: "invalid-credentials" });
    expect(saved.token).toBeUndefined();
  });

  it("backend mati menjadi ValidationError di field form", async () => {
    const { gateway } = setup(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await errorOf(gateway.signInWithPassword(login))).toMatchObject({ field: "form" });
  });

  it("signOut menghapus cookie token", async () => {
    const { saved, gateway } = setup(async () => jsonResponse({}));
    await gateway.signOut();
    expect(saved.cleared).toBe(true);
  });
});

describe("HttpAuthGateway.currentUser", () => {
  it("memanggil GET /auth/me dan memetakan UserDto ke UserProfile", async () => {
    const { fetchMock, gateway } = setup(async () =>
      jsonResponse({ data: { id: "usr_1", name: "Rani Putri", email: "rani@email.com", google_connected: false, created_at: "2026-11-21T03:00:00.000Z" } }),
    );

    expect(await gateway.currentUser()).toEqual({ id: "usr_1", name: "Rani Putri", email: "rani@email.com", signInMethod: "email" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.test/api/v1/auth/me");
    expect(init?.method).toBe("GET");
  });
});

describe("HttpAuthGateway rate limit login", () => {
  it("429 TOO_MANY_REQUESTS menjadi ValidationError di field form dengan pesan dari backend", async () => {
    const message = "Terlalu banyak percobaan masuk. Coba lagi dalam 1 menit.";
    const { gateway } = setup(async () => jsonResponse({ error: { code: "TOO_MANY_REQUESTS", message } }, 429));

    const error = await errorOf(gateway.signInWithPassword({ email: "rani@email.com", password: "salah1234", remember: true }));
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ field: "form", message });
  });
});

describe("HttpAuthGateway.updateName", () => {
  const userDto = { id: "usr_1", name: "Rani", email: "rani@email.com", google_connected: false, created_at: "2026-11-21T03:00:00.000Z" };

  it("mengirim PATCH /auth/me dengan { name } dan mengembalikan profil baru", async () => {
    const { fetchMock, gateway } = setup(async () => jsonResponse({ data: userDto }));

    const profile = await gateway.updateName("Rani");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.test/api/v1/auth/me");
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({ name: "Rani" });
    expect(profile).toMatchObject({ name: "Rani", email: "rani@email.com" });
  });

  it("400 nama kosong menjadi ValidationError di field name", async () => {
    const { gateway } = setup(async () =>
      jsonResponse(
        { error: { code: "VALIDATION_ERROR", message: "Data request tidak valid", details: { fieldErrors: { name: ["Nama wajib diisi"] } } } },
        400,
      ),
    );
    const error = await errorOf(gateway.updateName(" "));
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ field: "name", message: "Nama wajib diisi" });
  });
});

describe("HttpAuthGateway lupa dan reset password", () => {
  const invalidToken = {
    error: { code: "INVALID_RESET_TOKEN", message: "Link reset sudah kedaluwarsa atau sudah dipakai. Minta link baru, ya." },
  };

  it("requestPasswordReset mengirim POST /auth/password-reset/request dan menerima 202 tanpa body", async () => {
    const { fetchMock, gateway } = setup(async () => new Response(null, { status: 202 }));
    await gateway.requestPasswordReset("rani@email.com");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.test/api/v1/auth/password-reset/request");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ email: "rani@email.com" });
  });

  it("requestPasswordReset: 429 menjadi pesan di field form", async () => {
    const { gateway } = setup(async () =>
      jsonResponse({ error: { code: "TOO_MANY_REQUESTS", message: "Terlalu banyak permintaan reset password. Coba lagi nanti." } }, 429),
    );
    const error = await errorOf(gateway.requestPasswordReset("rani@email.com"));
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ field: "form", message: "Terlalu banyak permintaan reset password. Coba lagi nanti." });
  });

  it("verifyResetToken: 200 menjadi valid dengan email pemilik token", async () => {
    const { fetchMock, gateway } = setup(async () => jsonResponse({ data: { email: "rani@email.com" } }));
    expect(await gateway.verifyResetToken("token-asli")).toEqual({ status: "valid", email: "rani@email.com" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.test/api/v1/auth/password-reset/verify");
    expect(JSON.parse(String(init?.body))).toEqual({ token: "token-asli" });
  });

  it("verifyResetToken: INVALID_RESET_TOKEN menjadi expired, dan token kosong tidak dikirim ke backend", async () => {
    const { fetchMock, gateway } = setup(async () => jsonResponse(invalidToken, 400));
    expect(await gateway.verifyResetToken("token-lama")).toEqual({ status: "expired" });
    expect(await gateway.verifyResetToken("")).toEqual({ status: "expired" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("resetPassword: 204 menjadi done", async () => {
    const { fetchMock, gateway } = setup(async () => new Response(null, { status: 204 }));
    expect(await gateway.resetPassword({ token: "token-asli", password: "passwordBaru99" })).toBe("done");
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.test/api/v1/auth/password-reset/confirm");
    expect(JSON.parse(String(init?.body))).toEqual({ token: "token-asli", password: "passwordBaru99" });
  });

  it("resetPassword: INVALID_RESET_TOKEN menjadi expired, aturan password (400) menjadi ValidationError", async () => {
    const expired = setup(async () => jsonResponse(invalidToken, 400));
    expect(await expired.gateway.resetPassword({ token: "token-lama", password: "passwordBaru99" })).toBe("expired");

    const weak = setup(async () =>
      jsonResponse(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Password harus mengandung huruf dan angka",
            details: { fieldErrors: { password: ["Password harus mengandung huruf dan angka"] } },
          },
        },
        400,
      ),
    );
    const error = await errorOf(weak.gateway.resetPassword({ token: "token-asli", password: "tanpaangka" }));
    expect(error).toMatchObject({ field: "password", message: "Password harus mengandung huruf dan angka" });
  });
});

describe("HttpAuthGateway masuk dengan Google", () => {
  const attempt = { state: "state-asli", codeVerifier: "verifier-asli" };
  const signedIn = (isNewUser: boolean) => async () =>
    jsonResponse({ data: { access_token: "eyJ.token.rani", expires_in: 86_400, is_new_user: isNewUser } });

  it("signInWithGoogle menyimpan percobaan dan mengembalikan alamat Google", async () => {
    const url = "https://accounts.google.com/o/oauth2/v2/auth?state=state-asli";
    const { fetchMock, google, gateway } = setup(async () =>
      jsonResponse({ data: { authorization_url: url, state: "state-asli", code_verifier: "verifier-asli" } }),
    );
    expect(await gateway.signInWithGoogle()).toEqual({ status: "redirect", url });
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/auth/google/start");
    expect(google.attempt).toEqual(attempt);
  });

  it("signInWithGoogle: 503 memakai pesan backend, backend mati memakai pesan umum", async () => {
    const message = "Masuk dengan Google sedang tidak bisa dipakai. Coba lagi nanti, atau pakai email.";
    const unavailable = setup(async () => jsonResponse({ error: { code: "GOOGLE_UNAVAILABLE", message } }, 503));
    expect(await unavailable.gateway.signInWithGoogle()).toEqual({ status: "error", message });

    const offline = setup(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await offline.gateway.signInWithGoogle()).toMatchObject({ status: "error" });
    expect(offline.google.attempt).toBeUndefined();
  });

  it.each([
    [true, "newUser"],
    [false, "returning"],
  ])("callback dengan state yang cocok menyimpan sesi (is_new_user %s menjadi %s)", async (isNewUser, expected) => {
    const { fetchMock, saved, google, gateway } = setup(signedIn(isNewUser));
    google.attempt = attempt;

    expect(await gateway.completeGoogleCallback({ code: "kode", state: "state-asli" })).toBe(expected);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ code: "kode", code_verifier: "verifier-asli" });
    expect(saved).toMatchObject({ token: "eyJ.token.rani", maxAge: 86_400 });
    // Percobaan hanya berlaku sekali.
    expect(await gateway.completeGoogleCallback({ code: "kode", state: "state-asli" })).toBe("error");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each<[string, GoogleAttempt | undefined, { code?: string; state?: string; error?: string }, string]>([
    ["state berbeda", attempt, { code: "kode", state: "state-penyerang" }, "error"],
    ["state kosong", attempt, { code: "kode" }, "error"],
    ["tanpa percobaan di browser ini", undefined, { code: "kode", state: "state-asli" }, "error"],
    ["tanpa percobaan dan tanpa state", undefined, { code: "kode" }, "error"],
    ["tanpa code", attempt, { state: "state-asli" }, "error"],
    ["dibatalkan di Google", attempt, { error: "access_denied", state: "state-asli" }, "cancelled"],
  ])("callback ditolak tanpa memanggil backend: %s", async (_label, stored, input, expected) => {
    const { fetchMock, saved, google, gateway } = setup(signedIn(true));
    google.attempt = stored;
    expect(await gateway.completeGoogleCallback(input)).toBe(expected);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(saved.token).toBeUndefined();
  });

  it("callback yang ditolak backend menjadi error dan tidak menyimpan sesi", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { saved, google, gateway } = setup(async () => jsonResponse({ error: { code: "GOOGLE_SIGN_IN_FAILED", message: "Gagal" } }, 400));
    google.attempt = attempt;
    expect(await gateway.completeGoogleCallback({ code: "kode", state: "state-asli" })).toBe("error");
    expect(saved.token).toBeUndefined();
    log.mockRestore();
  });

  it("akun yang terhubung ke Google mendapat signInMethod google", async () => {
    const { gateway } = setup(async () =>
      jsonResponse({ data: { id: "usr_1", name: "Rani", email: "rani@email.com", google_connected: true, created_at: "2026-11-21T03:00:00.000Z" } }),
    );
    expect(await gateway.currentUser()).toMatchObject({ signInMethod: "google" });
  });
});
