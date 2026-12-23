import { ValidationError } from "@/shared/domain/errors";
import type { Page, PageRequest } from "@/shared/domain/pagination";
import { DEFAULT_CATEGORIES, type Category, type NewCategory } from "../domain/category";
import type { CategoryRepository } from "../domain/category-repository";
import type { CategoryType } from "../domain/category";

/** Kategori tanpa backend (DATA_SOURCE=mock dan unit test). Meniru aturan backend untuk nama dobel. */
export class InMemoryCategoryRepository implements CategoryRepository {
  private categories: Category[] = DEFAULT_CATEGORIES.map((category) => ({ ...category, isDefault: true }));

  /** `isUsed` memberi tahu apakah kategori masih dipakai transaksi (pengganti foreign key di backend). */
  constructor(private readonly isUsed: (id: string) => boolean = () => false) {}

  async list(filter: { type?: CategoryType }, page: PageRequest): Promise<Page<Category>> {
    const rows = this.categories.filter((category) => !filter.type || category.type === filter.type);
    const start = page.cursor ? Number(page.cursor) : 0;
    const end = start + page.limit;
    return { items: rows.slice(start, end), nextCursor: end < rows.length ? String(end) : null };
  }

  async create(input: NewCategory): Promise<Category> {
    this.assertNameFree(input);
    const category: Category = { ...input, id: `cat_${crypto.randomUUID()}`, isDefault: false };
    this.categories.push(category);
    return category;
  }

  async rename(id: string, name: string): Promise<Category> {
    const existing = this.findCustom(id);
    this.assertNameFree({ name, type: existing.type }, id);
    const renamed = { ...existing, name };
    this.categories = this.categories.map((category) => (category.id === id ? renamed : category));
    return renamed;
  }

  async delete(id: string): Promise<void> {
    this.findCustom(id);
    if (this.isUsed(id)) {
      throw new ValidationError("Kategori ini masih dipakai transaksi. Ganti kategori transaksinya atau hapus transaksinya dulu, ya.");
    }
    this.categories = this.categories.filter((category) => category.id !== id);
  }

  private findCustom(id: string): Category {
    const category = this.find(id);
    if (!category || category.isDefault) throw new ValidationError("Kategori ini tidak bisa diubah atau dihapus");
    return category;
  }

  private assertNameFree({ name, type }: NewCategory, exceptId?: string) {
    const taken = this.categories.some((category) => category.id !== exceptId && category.type === type && category.name.toLowerCase() === name.toLowerCase());
    if (taken) throw new ValidationError(`Kategori ${name} sudah ada`, "name");
  }

  /** Untuk InMemoryTransactionRepository: kategori dari id (pengganti JOIN di backend). */
  find(id: string): Category | undefined {
    return this.categories.find((category) => category.id === id);
  }
}
