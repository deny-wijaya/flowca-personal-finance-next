import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpClient } from "@/shared/infrastructure/http/http-client";
import { HttpReceiptReader } from "./http-receipt-reader";

const image = { base64: "/9j/4AAQ", mediaType: "image/jpeg" as const };

function setup(fetchImpl: typeof fetch) {
  const fetchMock = vi.fn(fetchImpl);
  vi.stubGlobal("fetch", fetchMock);
  const http = new HttpClient({ baseUrl: "https://api.example.test/api/v1", timeoutMs: 1_000, getAccessToken: async () => "token-123" });
  return { fetchMock, reader: new HttpReceiptReader(http) };
}

const respond = (body: unknown, status = 200) => async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const errorBody = (code: string, message: string) => ({ error: { code, message } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("HttpReceiptReader", () => {
  it("POST /quick-entries/receipt mengirim foto dan memetakan draf snake_case", async () => {
    const { fetchMock, reader } = setup(
      respond({
        data: {
          intent: "receipt",
          source: "ai",
          draft: { name: "Belanja di Paya", type: "expense", amount: 36_800, category_id: "cat_expense_makanan", account_id: "acc_bca", day: "today" },
          receipt_date: "2026-12-13",
          note: "1 item terbaca: Americano.",
        },
      }),
    );

    const reading = await reader.read(image);

    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/quick-entries/receipt");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ image_base64: "/9j/4AAQ", media_type: "image/jpeg" });
    expect(reading).toEqual({
      intent: "receipt",
      source: "ai",
      draft: { name: "Belanja di Paya", category: "", categoryId: "cat_expense_makanan", accountId: "acc_bca", type: "expense", amount: 36_800, day: "today", receiptDate: "2026-12-13" },
      note: "1 item terbaca: Americano.",
    });
  });

  it.each(["not_receipt", "unreadable"] as const)("meneruskan %s tanpa draf", async (intent) => {
    const { reader } = setup(respond({ data: { intent, source: "ai", draft: null, note: null } }));
    expect(await reader.read(image)).toEqual({ intent });
  });

  it("meneruskan pesan backend kalau kuota habis atau AI bermasalah", async () => {
    const { reader } = setup(respond(errorBody("AI_UNAVAILABLE", "Batas baca nota hari ini sudah habis."), 503));
    expect(await reader.read(image)).toEqual({ intent: "unavailable", message: "Batas baca nota hari ini sudah habis." });
  });

  it("membalas unavailable kalau terlalu sering atau koneksi putus", async () => {
    const limited = setup(respond(errorBody("TOO_MANY_REQUESTS", "Terlalu banyak"), 429));
    expect(await limited.reader.read(image)).toMatchObject({ intent: "unavailable", message: expect.stringContaining("Tunggu sebentar") });

    const offline = setup(async () => Promise.reject(new TypeError("fetch failed")));
    expect(await offline.reader.read(image)).toMatchObject({ intent: "unavailable", message: expect.stringContaining("koneksi") });
  });

  it("melempar error yang tidak terduga", async () => {
    const { reader } = setup(respond(errorBody("INTERNAL_ERROR", "Rusak"), 500));
    await expect(reader.read(image)).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
  });
});
