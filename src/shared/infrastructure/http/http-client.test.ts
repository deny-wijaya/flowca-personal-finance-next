import { z } from "zod";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpClient } from "./http-client";
import { HttpError } from "./http-error";

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Meniru redirect() milik Next, yang menghentikan eksekusi dengan melempar error. */
class RedirectSignal extends Error {}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("HttpClient 401", () => {
  function setup(body: unknown) {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(body, 401)));
    const onUnauthorized = vi.fn((): never => {
      throw new RedirectSignal();
    });
    const http = new HttpClient({ baseUrl: "https://api.example.test/api/v1", timeoutMs: 1_000, onUnauthorized });
    return { http, onUnauthorized };
  }

  it("401 UNAUTHORIZED memanggil onUnauthorized (redirect ke /auth/expired)", async () => {
    const { http, onUnauthorized } = setup({ error: { code: "UNAUTHORIZED", message: "Sesi kamu sudah habis." } });
    await expect(http.request("/transactions", { schema: { safeParse: () => ({}) } as never })).rejects.toThrow(RedirectSignal);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("401 INVALID_CREDENTIALS (password salah) tidak memanggil onUnauthorized", async () => {
    const { http, onUnauthorized } = setup({ error: { code: "INVALID_CREDENTIALS", message: "Email atau password salah." } });
    await expect(http.request("/auth/login", { method: "POST", body: {}, schema: { safeParse: () => ({}) } as never })).rejects.toThrow(
      HttpError,
    );
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});

describe("HttpClient X-Forwarded-For", () => {
  it("meneruskan IP browser dari getClientIp", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: null }, 200));
    vi.stubGlobal("fetch", fetchMock);
    const http = new HttpClient({
      baseUrl: "https://api.example.test/api/v1",
      timeoutMs: 1_000,
      getClientIp: async () => "203.0.113.10",
    });

    await http.request("/auth/login", { method: "POST", body: {}, schema: z.unknown() });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get("X-Forwarded-For")).toBe("203.0.113.10");
  });

  it("mengirim X-Client-Ip dan X-Proxy-Secret saat proxySecret diisi (Vercel)", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: null }, 200));
    vi.stubGlobal("fetch", fetchMock);
    const http = new HttpClient({
      baseUrl: "https://api.example.test/api/v1",
      timeoutMs: 1_000,
      getClientIp: async () => "203.0.113.10",
      proxySecret: "rahasia-bersama-next-dan-express-minimal-32-karakter",
    });

    await http.request("/auth/login", { method: "POST", body: {}, schema: z.unknown() });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get("X-Client-Ip")).toBe("203.0.113.10");
    expect(headers.get("X-Proxy-Secret")).toBe("rahasia-bersama-next-dan-express-minimal-32-karakter");
  });

  it("tidak mengirim X-Proxy-Secret saat proxySecret kosong (lokal)", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: null }, 200));
    vi.stubGlobal("fetch", fetchMock);
    const http = new HttpClient({ baseUrl: "https://api.example.test/api/v1", timeoutMs: 1_000, getClientIp: async () => "203.0.113.10" });

    await http.request("/auth/login", { method: "POST", body: {}, schema: z.unknown() });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).has("X-Proxy-Secret")).toBe(false);
  });
});
