import { z } from "zod";
import type { Category } from "../domain/category";

/** Bentuk CategoryDto sesuai kontrak backend (API-CONTRACT.md bagian 4.6). */
export const categoryDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  // Kategori hanya pemasukan atau pengeluaran. Transfer tidak memakai kategori.
  type: z.enum(["income", "expense"]),
  is_default: z.boolean(),
});

export function toCategory(dto: z.infer<typeof categoryDtoSchema>): Category {
  return { id: dto.id, name: dto.name, type: dto.type, isDefault: dto.is_default };
}
