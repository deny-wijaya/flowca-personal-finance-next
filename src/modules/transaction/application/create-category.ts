import { cleanCategoryName, type Category, type NewCategory } from "../domain/category";
import type { CategoryRepository } from "../domain/category-repository";

/** Membuat kategori kustom dari chip "+ Kategori baru" di form Tambah transaksi, atau dari menu Pengaturan. */
export class CreateCategory {
  constructor(private readonly repository: CategoryRepository) {}

  async execute(input: NewCategory): Promise<Category> {
    return this.repository.create({ name: cleanCategoryName(input.name), type: input.type });
  }
}
