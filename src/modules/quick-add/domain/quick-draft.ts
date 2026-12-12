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
};

export type ReceiptReading = {
  draft: QuickDraft;
  /** Ringkasan item yang terbaca dari nota. */
  note: string;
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

/** Port: membaca foto nota menjadi satu draf pengeluaran. */
export interface ReceiptReader {
  read(): Promise<ReceiptReading>;
}
