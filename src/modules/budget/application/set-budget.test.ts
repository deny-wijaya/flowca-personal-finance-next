import { describe, expect, it } from "vitest";
import { CreateCategory } from "@/modules/transaction/application/create-category";
import { ListCategories } from "@/modules/transaction/application/list-categories";
import { InMemoryCategoryRepository } from "@/modules/transaction/infrastructure/in-memory-category-repository";
import { InMemoryBudgetRepository } from "../infrastructure/in-memory-budget-repository";
import { CreateCategoryBudget } from "./set-budget";

function setup() {
  const categories = new InMemoryCategoryRepository();
  const budgets = new InMemoryBudgetRepository([]);
  const useCase = new CreateCategoryBudget(new CreateCategory(categories), budgets);
  const expenseNames = async () => (await new ListCategories(categories).execute("expense")).map((category) => category.name);
  const budgetIds = async () => (await budgets.list({ limit: 100 })).items.map((budget) => budget.categoryId);
  return { useCase, expenseNames, budgetIds };
}

describe("CreateCategoryBudget", () => {
  it("membuat kategori pengeluaran baru lalu menyimpan batasnya dengan id kategori itu", async () => {
    const { useCase, expenseNames, budgetIds } = setup();

    const budget = await useCase.execute("  Kos ", 1_500_000);

    expect(budget.limit).toBe(1_500_000);
    expect(await expenseNames()).toContain("Kos");
    expect(await budgetIds()).toEqual([budget.categoryId]);
  });

  it("menolak nominal salah sebelum kategori dibuat", async () => {
    const { useCase, expenseNames, budgetIds } = setup();
    const before = await expenseNames();

    await expect(useCase.execute("Kos", 0)).rejects.toMatchObject({ field: "amount" });

    expect(await expenseNames()).toEqual(before);
    expect(await budgetIds()).toEqual([]);
  });

  it("menolak nama yang sudah ada di field name tanpa menyimpan anggaran", async () => {
    const { useCase, budgetIds } = setup();

    await expect(useCase.execute("makanan", 500_000)).rejects.toMatchObject({ field: "name", message: "Kategori makanan sudah ada" });

    expect(await budgetIds()).toEqual([]);
  });
});
