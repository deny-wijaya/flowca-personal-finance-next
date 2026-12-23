import { z } from "zod";
import { formatThousands, toDateInputValue, toTimeInputValue } from "@/shared/lib/format";
import type { TransactionFormInitial } from "../components/add-transaction-form";
import type { CategoryOptionVM } from "./transaction-view-model";

/** Query string /transactions/new dari tombol Ubah di Catat cepat. */
const prefillSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.string().regex(/^[1-9]\d{0,12}$/),
  category: z.string().catch(""),
  account: z.string().catch(""),
  date: z.union([z.enum(["today", "yesterday"]), z.iso.date()]).catch("today"),
  note: z.string().catch(""),
});

type PrefillContext = { accounts: { id: string }[]; categories: CategoryOptionVM[]; now: Date };

/**
 * Isi awal form dari query string, atau undefined kalau tidak ada (form kosong seperti biasa).
 * Alamat bisa diubah siapa saja, jadi kategori dan akun yang tidak dimiliki user diabaikan.
 */
export function parseTransactionPrefill(params: Record<string, string | string[] | undefined>, { accounts, categories, now }: PrefillContext): TransactionFormInitial | undefined {
  const parsed = prefillSchema.safeParse(params);
  if (!parsed.success) return undefined;
  const { type, amount, category, account, date, note } = parsed.data;
  return {
    type: type === "income" ? "in" : "out",
    amount: formatThousands(Number(amount)),
    categoryId: categories.some((item) => item.id === category && item.type === type) ? category : "",
    accountId: accounts.some((item) => item.id === account) ? account : (accounts[0]?.id ?? ""),
    toAccountId: "",
    date: resolveDate(date, now),
    time: toTimeInputValue(now),
    note: note.slice(0, 200),
  };
}

function resolveDate(date: string, now: Date): string {
  if (date === "today") return toDateInputValue(now);
  if (date === "yesterday") return toDateInputValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  return date;
}
