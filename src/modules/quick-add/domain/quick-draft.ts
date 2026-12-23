import type { CategoryType } from "@/modules/transaction/domain/category";

/** Hasil tebakan AI/parser dari satu kalimat. Selalu perlu konfirmasi pengguna sebelum disimpan. */
export type QuickDraft = {
  name: string;
  /** Nama kategori untuk ditampilkan di DraftCard. */
  category: string;
  /** Id kategori yang disimpan. Dari backend bisa kategori kustom milik user. */
  categoryId: string;
  /**
   * Dari backend sudah berisi id akun milik user. Dari parser regex (mode mock) berisi tebakan jenis akun
   * ("cash" atau "bank"), lalu Server Action Catat cepat menggantinya dengan id akun milik user.
   */
  accountId: string;
  type: CategoryType;
  amount: number;
  day: "today" | "yesterday";
  /** Tanggal di nota (YYYY-MM-DD). Hanya mengisi form Ubah. Tombol Simpan tetap memakai `day`. */
  receiptDate?: string;
};

/**
 * - transaction: ada minimal satu draf.
 * - need_amount: kalimatnya tanpa nominal.
 * - off_topic: bukan soal transaksi, misalnya "resep rendang 1 kg daging".
 */
export type QuickEntryIntent = "transaction" | "need_amount" | "off_topic";

/** Siapa yang membaca kalimatnya: "ai" (Claude di backend) atau "rule" (parser regex). */
export type QuickEntrySource = "ai" | "rule";

export type QuickEntryReading = { intent: QuickEntryIntent; source: QuickEntrySource; drafts: QuickDraft[] };

/** Port: mengubah kalimat bebas ("kopi 22rb pakai bank") menjadi draf transaksi. */
export interface QuickEntryParser {
  parse(text: string): Promise<QuickEntryReading>;
}

/** Format foto yang diterima backend. Browser selalu mengirim JPEG hasil pengecilan foto. */
export const RECEIPT_MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ReceiptMediaType = (typeof RECEIPT_MEDIA_TYPES)[number];

/** Foto nota dalam base64, tanpa awalan "data:image/...;base64,". */
export type ReceiptImage = { base64: string; mediaType: ReceiptMediaType };

/**
 * - receipt: nota terbaca, ada satu draf. `note` berisi ringkasan item yang terbaca.
 * - not_receipt: foto bukan nota.
 * - unreadable: foto nota, tapi totalnya tidak terbaca.
 * - unavailable: foto tidak bisa dibaca sekarang (kuota habis, AI bermasalah, koneksi putus). `message` untuk user.
 */
export type ReceiptReading =
  | { intent: "receipt"; source: QuickEntrySource; draft: QuickDraft; note?: string }
  | { intent: "not_receipt" | "unreadable" }
  | { intent: "unavailable"; message: string };

/** Port: membaca foto nota menjadi satu draf pengeluaran. */
export interface ReceiptReader {
  read(image: ReceiptImage): Promise<ReceiptReading>;
}
