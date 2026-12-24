import type { QuickDraft } from "../../domain/quick-draft";
import type { DraftVM } from "../view-models/draft-view-model";

/** Foto nota di chat. `url` adalah blob: di memori browser, jadi foto hilang saat halaman dimuat ulang. */
export type ChatPhoto = { url: string; width: number; height: number; name: string };

export type DraftMessage = {
  id: number;
  kind: "draft";
  intro: string;
  note?: string;
  filledByAi: boolean;
  drafts: QuickDraft[];
  view: DraftVM;
  /** Draf dari suara memakai tombol Batal (ucapkan ulang), draf lain memakai tombol Ubah (buka form). */
  voice: boolean;
  status: "pending" | "saving" | "saved" | "cancelled";
  error?: string;
  /** Indeks draf yang sudah dibuka di form Ubah. Draf ini tidak ikut tombol Simpan, supaya tidak tercatat dua kali. */
  edited: number[];
};

export type ChatMessage =
  | { id: number; kind: "ai-text"; text: string }
  | { id: number; kind: "user-text"; text: string; voice: boolean }
  | { id: number; kind: "user-photo"; photo: ChatPhoto }
  | { id: number; kind: "typing"; text: string }
  | DraftMessage;

/**
 * Mengganti satu pesan di tempatnya, biasanya gelembung "Koko sedang membaca…" menjadi balasannya.
 * User boleh mengirim beberapa pesan sebelum Koko selesai membalas, jadi gelembung milik pesan lain
 * tidak boleh ikut hilang, dan setiap balasan harus tetap tampil tepat di bawah pesannya.
 */
export function replaceMessage(list: ChatMessage[], id: number, ...replacement: ChatMessage[]): ChatMessage[] {
  return list.flatMap((message) => (message.id === id ? replacement : [message]));
}
