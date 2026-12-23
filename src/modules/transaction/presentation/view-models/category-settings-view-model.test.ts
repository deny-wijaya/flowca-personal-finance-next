import { expect, it } from "vitest";
import { toCategorySettings } from "./category-settings-view-model";

it("memisahkan kategori per jenis, dan kategori kustom dari bawaan", () => {
  const vm = toCategorySettings([
    { id: "cat_expense_makanan", name: "Makanan", type: "expense", isDefault: true },
    { id: "cat_income_gaji", name: "Gaji", type: "income", isDefault: true },
    { id: "cat_1", name: "Kos", type: "expense", isDefault: false },
  ]);

  expect(vm).toEqual({
    expense: { custom: [{ id: "cat_1", name: "Kos" }], defaults: ["Makanan"] },
    income: { custom: [], defaults: ["Gaji"] },
  });
});
