import { describe, expect, it } from "vitest";
import { RuleBasedQuickEntryParser } from "./rule-based-quick-entry-parser";

const parser = new RuleBasedQuickEntryParser();

describe("RuleBasedQuickEntryParser", () => {
  it("memecah satu kalimat menjadi beberapa draf beserta id kategori bawaannya", async () => {
    expect(await parser.parse("kopi 22rb, ojek 18rb pakai bank")).toEqual({
      intent: "transaction",
      source: "rule",
      drafts: [
        { name: "Kopi", category: "Makanan", categoryId: "cat_expense_makanan", accountId: "cash", type: "expense", amount: 22_000, day: "today" },
        { name: "Ojek", category: "Transportasi", categoryId: "cat_expense_transportasi", accountId: "bank", type: "expense", amount: 18_000, day: "today" },
      ],
    });
  });

  it("mengenali pemasukan, satuan juta, dan kata kemarin", async () => {
    expect((await parser.parse("Gaji masuk 6,5jt ke bank")).drafts).toMatchObject([
      { type: "income", category: "Gaji", categoryId: "cat_income_gaji", amount: 6_500_000, accountId: "bank" },
    ]);
    expect((await parser.parse("Token listrik 150rb kemarin")).drafts).toMatchObject([{ category: "Tagihan", amount: 150_000, day: "yesterday" }]);
  });

  it("membalas need_amount bila nominal tidak terbaca", async () => {
    expect(await parser.parse("beli kopi tadi pagi")).toEqual({ intent: "need_amount", source: "rule", drafts: [] });
  });
});
