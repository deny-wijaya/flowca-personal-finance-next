import { cleanCategoryName, type Category } from "../domain/category";
import type { CategoryRepository } from "../domain/category-repository";

/** Mengganti nama kategori kustom dari menu Pengaturan. */
export class RenameCategory {
  constructor(private readonly repository: Pick<CategoryRepository, "rename">) {}

  async execute(id: string, name: string): Promise<Category> {
    return this.repository.rename(id, cleanCategoryName(name));
  }
}

/** Menghapus kategori kustom dari menu Pengaturan. Kategori yang masih dipakai transaksi ditolak backend. */
export class DeleteCategory {
  constructor(private readonly repository: Pick<CategoryRepository, "delete">) {}

  async execute(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
