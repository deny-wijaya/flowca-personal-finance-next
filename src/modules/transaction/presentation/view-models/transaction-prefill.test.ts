import { describe, expect, it } from "vitest";
import { draftEditHref } from "@/modules/quick-add/presentation/view-models/draft-edit-href";
import { parseTransactionPrefill } from "./transaction-prefill";

const context = {
  accounts: [{ id: "acc_tunai" }, { id: "acc_bca" }],
  categories: [
    { id: "cat_expense_makanan", name: "Makanan", type: "expense" as const },
    { id: "cat_income_gaji", name: "Gaji", type: "income" as const },
  ],
  now: new Date(2026, 11, 1, 9, 5),
};
const draft = { name: "Belanja di Paya & Co", category: "Makanan", categoryId: "cat_expense_makanan", accountId: "acc_bca", type: "expense" as const, amount: 36_800, day: "today" as const };
const fromHref = (href: string) => parseTransactionPrefill(Object.fromEntries(new URL(href, "http://app.test").searchParams), context);

describe("parseTransactionPrefill", () => {
  it("mengisi form dari tautan Ubah, termasuk tanggal nota", () => {
    expect(fromHref(draftEditHref({ ...draft, receiptDate: "2026-11-13" }))).toEqual({
      type: "out",
      amount: "36.800",
      categoryId: "cat_expense_makanan",
      accountId: "acc_bca",
      toAccountId: "",
      date: "2026-11-13",
      time: "09:05",
      note: "Belanja di Paya & Co",
    });
  });

  it("memakai hari ini atau kemarin kalau draf tidak punya tanggal nota", () => {
    expect(fromHref(draftEditHref(draft))?.date).toBe("2026-12-01");
    expect(fromHref(draftEditHref({ ...draft, day: "yesterday" }))?.date).toBe("2026-11-30");
  });

  it("mengabaikan kategori dan akun yang tidak dikenal atau salah jenis", () => {
    expect(fromHref(draftEditHref({ ...draft, categoryId: "cat_income_gaji", accountId: "acc_orang_lain" }))).toMatchObject({ categoryId: "", accountId: "acc_tunai" });
  });

  it("membiarkan form kosong kalau query string tidak ada atau nominalnya tidak valid", () => {
    expect(parseTransactionPrefill({}, context)).toBeUndefined();
    expect(parseTransactionPrefill({ type: "expense", amount: "-5" }, context)).toBeUndefined();
  });
});
