import type { Category, CategoryType } from "../../domain/category";

export type CategorySettingsVM = Record<CategoryType, { custom: { id: string; name: string }[]; defaults: string[] }>;

/** Kategori per jenis untuk menu Pengaturan. Kategori bawaan hanya ditampilkan namanya, karena tidak bisa diubah. */
export function toCategorySettings(categories: Category[]): CategorySettingsVM {
  const group = (type: CategoryType) => {
    const rows = categories.filter((category) => category.type === type);
    return {
      custom: rows.filter((category) => !category.isDefault).map(({ id, name }) => ({ id, name })),
      defaults: rows.filter((category) => category.isDefault).map(({ name }) => name),
    };
  };
  return { expense: group("expense"), income: group("income") };
}
