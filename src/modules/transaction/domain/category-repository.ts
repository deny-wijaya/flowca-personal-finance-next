import type { Page, PageRequest } from "@/shared/domain/pagination";
import type { Category, NewCategory } from "./category";
import type { CategoryType } from "./category";

/** Kontrak penyimpanan kategori. Implementasinya HTTP (/categories) dan in-memory (mock). */
export interface CategoryRepository {
  /** Kategori bawaan lalu kategori kustom milik user yang login, satu halaman. */
  list(filter: { type?: CategoryType }, page: PageRequest): Promise<Page<Category>>;
  /** Melempar ValidationError di field "name" kalau nama sudah ada untuk jenis yang sama. */
  create(input: NewCategory): Promise<Category>;
  /** Mengganti nama kategori kustom. Melempar ValidationError di field "name" kalau nama tidak valid atau sudah ada. */
  rename(id: string, name: string): Promise<Category>;
  /** Menghapus kategori kustom beserta anggarannya. Melempar ValidationError kalau masih dipakai transaksi. */
  delete(id: string): Promise<void>;
}
