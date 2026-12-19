import { z } from "zod";
import type { QuickEntryReading } from "../domain/quick-draft";

/** Bentuk QuickEntryResultDto sesuai kontrak backend (API-CONTRACT.md bagian 4.14). */
export const quickEntryResultDtoSchema = z.object({
  intent: z.enum(["transaction", "need_amount", "off_topic"]),
  source: z.enum(["ai", "rule"]),
  drafts: z.array(
    z.object({
      name: z.string(),
      type: z.enum(["income", "expense"]),
      amount: z.number().int().positive(),
      category_id: z.string(),
      account_id: z.string(),
      day: z.enum(["today", "yesterday"]),
    }),
  ),
});

/**
 * Backend hanya mengirim id kategori. Nama kategori untuk DraftCard diisi Server Action Catat cepat
 * dari daftar kategori user, jadi di sini `category` sementara dikosongkan.
 */
export function toQuickEntryReading(dto: z.infer<typeof quickEntryResultDtoSchema>): QuickEntryReading {
  return {
    intent: dto.intent,
    source: dto.source,
    drafts: dto.drafts.map((draft) => ({
      name: draft.name,
      category: "",
      categoryId: draft.category_id,
      accountId: draft.account_id,
      type: draft.type,
      amount: draft.amount,
      day: draft.day,
    })),
  };
}
