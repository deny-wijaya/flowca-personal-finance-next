import type { QuickDraft } from "../../domain/quick-draft";

/** Alamat form Tambah transaksi yang sudah terisi dari draf. Dibaca `parseTransactionPrefill` di modul transaction. */
export function draftEditHref(draft: QuickDraft): string {
  const params = new URLSearchParams({
    type: draft.type,
    amount: String(draft.amount),
    category: draft.categoryId,
    account: draft.accountId,
    date: draft.receiptDate ?? draft.day,
    note: draft.name,
  });
  return `/transactions/new?${params}`;
}
