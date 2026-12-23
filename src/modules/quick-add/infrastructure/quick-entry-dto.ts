import { z } from "zod";
import type { QuickDraft, QuickEntryReading, ReceiptReading } from "../domain/quick-draft";

const quickDraftDtoSchema = z.object({
  name: z.string(),
  type: z.enum(["income", "expense"]),
  amount: z.number().int().positive(),
  category_id: z.string(),
  account_id: z.string(),
  day: z.enum(["today", "yesterday"]),
});

/** Bentuk QuickEntryResultDto sesuai kontrak backend (API-CONTRACT.md bagian 4.14). */
export const quickEntryResultDtoSchema = z.object({
  intent: z.enum(["transaction", "need_amount", "off_topic"]),
  source: z.enum(["ai", "rule"]),
  drafts: z.array(quickDraftDtoSchema),
});

/** Bentuk ReceiptResultDto sesuai kontrak backend (API-CONTRACT.md bagian 4.15). `draft` hanya terisi untuk intent `receipt`. */
export const receiptResultDtoSchema = z.discriminatedUnion("intent", [
  z.object({ intent: z.literal("receipt"), source: z.literal("ai"), draft: quickDraftDtoSchema, receipt_date: z.iso.date().nullish(), note: z.string().nullable() }),
  z.object({ intent: z.enum(["not_receipt", "unreadable"]) }),
]);

/**
 * Backend hanya mengirim id kategori. Nama kategori untuk DraftCard diisi Server Action Catat cepat
 * dari daftar kategori user, jadi di sini `category` sementara dikosongkan.
 */
function toQuickDraft(dto: z.infer<typeof quickDraftDtoSchema>): QuickDraft {
  return {
    name: dto.name,
    category: "",
    categoryId: dto.category_id,
    accountId: dto.account_id,
    type: dto.type,
    amount: dto.amount,
    day: dto.day,
  };
}

export function toQuickEntryReading(dto: z.infer<typeof quickEntryResultDtoSchema>): QuickEntryReading {
  return { intent: dto.intent, source: dto.source, drafts: dto.drafts.map(toQuickDraft) };
}

export function toReceiptReading(dto: z.infer<typeof receiptResultDtoSchema>): ReceiptReading {
  if (dto.intent !== "receipt") return { intent: dto.intent };
  return { intent: "receipt", source: dto.source, draft: { ...toQuickDraft(dto.draft), receiptDate: dto.receipt_date ?? undefined }, note: dto.note ?? undefined };
}
