import type { CreateCategory } from "@/modules/transaction/application/create-category";
import { ValidationError } from "@/shared/domain/errors";
import type { Budget, BudgetRepository } from "../domain/budget";

const MAX_BUDGET = 1_000_000_000_000;

function assertBudgetAmount(limit: number): void {
  // Dicek juga di backend. Di sini supaya pesan muncul tanpa menunggu request.
  if (!Number.isInteger(limit) || limit <= 0) throw new ValidationError("Nominal anggaran harus bilangan bulat lebih dari 0", "amount");
  if (limit > MAX_BUDGET) throw new ValidationError("Nominal anggaran melebihi batas Rp 1.000.000.000.000", "amount");
}

/** Membuat atau mengubah anggaran satu kategori dari menu Anggaran. */
export class SetBudget {
  constructor(private readonly budgets: BudgetRepository) {}

  async execute(categoryId: string, limit: number): Promise<Budget> {
    assertBudgetAmount(limit);
    return this.budgets.set(categoryId, limit);
  }
}

/**
 * Pilihan "+ Kategori baru" di form "Tambah anggaran kategori" (menu Anggaran): membuat kategori pengeluaran
 * kustom (POST /categories), lalu langsung menyimpan batasnya (PUT /budgets/:category_id).
 * Nominal dicek lebih dulu, supaya kategori tidak terlanjur dibuat kalau nominalnya salah.
 */
export class CreateCategoryBudget {
  constructor(
    private readonly createCategory: CreateCategory,
    private readonly budgets: BudgetRepository,
  ) {}

  async execute(name: string, limit: number): Promise<Budget> {
    assertBudgetAmount(limit);
    const category = await this.createCategory.execute({ name, type: "expense" });
    return this.budgets.set(category.id, limit);
  }
}

/** Menghapus anggaran satu kategori dari menu Anggaran. */
export class DeleteBudget {
  constructor(private readonly budgets: BudgetRepository) {}

  execute(categoryId: string): Promise<void> {
    return this.budgets.delete(categoryId);
  }
}
