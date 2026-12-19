import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpClient } from "@/shared/infrastructure/http/http-client";
import { HttpQuickEntryParser } from "./http-quick-entry-parser";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function setup(fetchImpl: typeof fetch) {
  const fetchMock = vi.fn(fetchImpl);
  vi.stubGlobal("fetch", fetchMock);
  const http = new HttpClient({ baseUrl: "https://api.example.test/api/v1", timeoutMs: 1_000, getAccessToken: async () => "token-123" });
  return { fetchMock, parser: new HttpQuickEntryParser(http) };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("HttpQuickEntryParser", () => {
  it("POST /quick-entries/parse mengirim text dan memetakan draf snake_case", async () => {
    const { fetchMock, parser } = setup(async () =>
      jsonResponse({
        data: {
          intent: "transaction",
          source: "ai",
          drafts: [{ name: "Kopi susu", type: "expense", amount: 22_000, category_id: "cat_expense_makanan", account_id: "acc_bca", day: "today" }],
        },
      }),
    );

    const reading = await parser.parse("kopi susu 22 ribu pakai bca");

    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.example.test/api/v1/quick-entries/parse");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ text: "kopi susu 22 ribu pakai bca" });
    expect(reading).toEqual({
      intent: "transaction",
      source: "ai",
      drafts: [{ name: "Kopi susu", category: "", categoryId: "cat_expense_makanan", accountId: "acc_bca", type: "expense", amount: 22_000, day: "today" }],
    });
  });

  it("meneruskan intent off_topic tanpa draf", async () => {
    const { parser } = setup(async () => jsonResponse({ data: { intent: "off_topic", source: "ai", drafts: [] } }));
    expect(await parser.parse("resep rendang 1 kg daging")).toEqual({ intent: "off_topic", source: "ai", drafts: [] });
  });
});
