"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { container } from "@/di/container";
import { ValidationError } from "@/shared/domain/errors";
import { RECEIPT_MEDIA_TYPES, type QuickDraft, type ReceiptMediaType } from "../domain/quick-draft";
import { toDraftVM, type DraftVM } from "./view-models/draft-view-model";

export type QuickReply =
  | { kind: "draft"; drafts: QuickDraft[]; view: DraftVM; intro: string; note?: string; filledByAi: boolean }
  | { kind: "not-understood"; text: string };

async function loadAccounts() {
  const { accounts } = await container.getAccountBalances().execute();
  return accounts;
}

const NO_ACCOUNT_REPLY: QuickReply = {
  kind: "not-understood",
  text: "Kamu belum punya akun untuk mencatat transaksi. Tambahkan dulu di menu Akun, ya.",
};

const NEED_AMOUNT_REPLY: QuickReply = {
  kind: "not-understood",
  text: "Hmm, aku belum menangkap nominalnya. Berapa jumlahnya? Contoh: “bensin 30 ribu tunai”.",
};

const OFF_TOPIC_REPLY: QuickReply = {
  kind: "not-understood",
  text: "Aku cuma bisa bantu mencatat transaksi. Coba ketik seperti: “bensin 30 ribu tunai”.",
};

type UserAccount = Awaited<ReturnType<typeof loadAccounts>>[number];
type UserCategory = Awaited<ReturnType<ReturnType<typeof container.listCategories>["execute"]>>[number];

/**
 * Draf dari backend sudah membawa id akun dan id kategori milik user, jadi yang perlu diisi hanya nama
 * kategori untuk DraftCard. Draf dari parser regex (mode mock) hanya menebak JENIS akun ("pakai qris"
 * berarti bank, selain itu tunai), jadi tebakan itu diganti akun pertama dengan jenis yang cocok.
 */
function withUserData(drafts: QuickDraft[], accounts: UserAccount[], categories: UserCategory[]): QuickDraft[] {
  return drafts.map((draft) => {
    const account =
      accounts.find((item) => item.id === draft.accountId) ?? accounts.find((item) => item.kind === draft.accountId) ?? accounts[0];
    const category = categories.find((item) => item.id === draft.categoryId);
    return { ...draft, accountId: account?.id ?? draft.accountId, category: category?.name ?? (draft.category || "Lainnya") };
  });
}

/** `filledByAi` menentukan label "diisi AI" di DraftCard. Draf dari regex atau nota tiruan tidak memakai label itu. */
function draftReply(drafts: QuickDraft[], accounts: UserAccount[], intro: string, filledByAi: boolean, note?: string): QuickReply {
  const view = toDraftVM(drafts, new Map(accounts.map((account) => [account.id, account.name])));
  return { kind: "draft", drafts, view, intro, note, filledByAi };
}

/** Kalimat bebas -> draf transaksi yang perlu dikonfirmasi. */
export async function parseQuickEntryAction(text: string): Promise<QuickReply> {
  // Akun dicek lebih dulu: tanpa akun, draf tidak bisa disimpan, jadi kalimatnya tidak perlu dikirim ke AI.
  const accounts = await loadAccounts();
  if (accounts.length === 0) return NO_ACCOUNT_REPLY;

  const reading = await container.parseQuickEntry().execute(String(text).slice(0, 200));
  if (reading.intent === "off_topic") return OFF_TOPIC_REPLY;
  if (reading.intent === "need_amount" || reading.drafts.length === 0) return NEED_AMOUNT_REPLY;

  const categories = await container.listCategories().execute();
  const drafts = withUserData(reading.drafts, accounts, categories);
  return draftReply(drafts, accounts, drafts.length > 1 ? `Aku pisahkan jadi ${drafts.length} transaksi. Cek dulu, ya:` : "Ini yang aku tangkap. Sudah benar?", reading.source === "ai");
}

const receiptPhotoSchema = z.file().max(1_500_000).mime([...RECEIPT_MEDIA_TYPES]);

const RECEIPT_PROBLEM = {
  not_receipt: "Sepertinya itu bukan foto nota. Coba foto notanya lagi, ya.",
  unreadable: "Notanya kurang jelas, totalnya tidak terbaca. Coba foto ulang dengan cahaya lebih terang, atau ketik totalnya saja.",
} as const;

/** Foto nota (field `photo`, sudah diperkecil di browser) -> satu draf pengeluaran. Fotonya tidak disimpan. */
export async function readReceiptAction(formData: FormData): Promise<QuickReply> {
  const photo = receiptPhotoSchema.safeParse(formData.get("photo"));
  if (!photo.success) return { kind: "not-understood", text: "Foto itu tidak bisa dipakai. Coba pilih foto lain, ya." };

  const accounts = await loadAccounts();
  if (accounts.length === 0) return NO_ACCOUNT_REPLY;

  const reading = await container.readReceipt().execute({
    base64: Buffer.from(await photo.data.arrayBuffer()).toString("base64"),
    mediaType: photo.data.type as ReceiptMediaType,
  });
  if (reading.intent === "unavailable") return { kind: "not-understood", text: reading.message };
  if (reading.intent !== "receipt") return { kind: "not-understood", text: RECEIPT_PROBLEM[reading.intent] };

  const categories = await container.listCategories().execute();
  const drafts = withUserData([reading.draft], accounts, categories);
  return draftReply(drafts, accounts, "Notanya terbaca. Totalnya aku catat sebagai satu pengeluaran:", reading.source === "ai", reading.note);
}

const draftSchema = z.object({
  name: z.string().min(1).max(200),
  category: z.string().min(1),
  categoryId: z.string().min(1),
  accountId: z.string().min(1),
  // Catat cepat hanya membuat pemasukan dan pengeluaran, belum transfer.
  type: z.enum(["income", "expense"]),
  amount: z.number().int().positive(),
  day: z.enum(["today", "yesterday"]),
});

/** Simpan draf yang sudah dikonfirmasi pengguna. */
export async function saveQuickDraftsAction(drafts: QuickDraft[]): Promise<{ ok: true } | { ok: false; message: string }> {
  const parsed = z.array(draftSchema).min(1).max(20).safeParse(drafts);
  if (!parsed.success) return { ok: false, message: "Draf tidak valid. Coba catat ulang, ya." };
  try {
    await container.saveQuickDrafts().execute(parsed.data);
  } catch (error) {
    if (error instanceof ValidationError) return { ok: false, message: error.message };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
