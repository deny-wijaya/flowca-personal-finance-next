"use client";

import { useRef, useState, useTransition } from "react";
import type { QuickDraft } from "../../domain/quick-draft";
import { parseQuickEntryAction, readReceiptAction, saveQuickDraftsAction, type QuickReply } from "../actions";
import type { DraftVM } from "../view-models/draft-view-model";
import { shrinkPhoto } from "./shrink-photo";

/** Foto nota di chat. `url` adalah blob: di memori browser, jadi foto hilang saat halaman dimuat ulang. */
export type ChatPhoto = { url: string; width: number; height: number; name: string };

export type ChatMessage =
  | { id: number; kind: "ai-text"; text: string }
  | { id: number; kind: "user-text"; text: string; voice: boolean }
  | { id: number; kind: "user-photo"; photo: ChatPhoto }
  | { id: number; kind: "typing"; text: string }
  | { id: number; kind: "draft"; intro: string; note?: string; filledByAi: boolean; drafts: QuickDraft[]; view: DraftVM; status: "pending" | "saving" | "saved"; error?: string;
      /** Indeks draf yang sudah dibuka di form Ubah. Draf ini tidak ikut tombol Simpan, supaya tidak tercatat dua kali. */
      edited: number[] };

/** State percakapan Catat cepat: kirim teks / foto, terima draf, konfirmasi simpan. */
export function useQuickAddChat(greeting: string) {
  const nextId = useRef(1);
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 0, kind: "ai-text", text: greeting }]);
  const [, startTransition] = useTransition();

  const id = () => nextId.current++;
  const push = (message: ChatMessage) => setMessages((list) => [...list, message]);
  const replaceTyping = (message: ChatMessage) => setMessages((list) => [...list.filter((item) => item.kind !== "typing"), message]);

  function handleReply(reply: QuickReply) {
    replaceTyping(
      reply.kind === "draft"
        ? { id: id(), kind: "draft", intro: reply.intro, note: reply.note, filledByAi: reply.filledByAi, drafts: reply.drafts, view: reply.view, status: "pending", edited: [] }
        : { id: id(), kind: "ai-text", text: reply.text },
    );
  }

  function sendText(text: string, voice = false) {
    const trimmed = text.trim();
    if (!trimmed) return;
    push({ id: id(), kind: "user-text", text: trimmed, voice });
    push({ id: id(), kind: "typing", text: "Koko sedang membaca…" });
    startTransition(async () => handleReply(await parseQuickEntryAction(trimmed)));
  }

  function sendPhoto(file: File) {
    push({ id: id(), kind: "typing", text: "Menyiapkan foto…" });
    startTransition(async () => {
      let shrunk;
      try {
        shrunk = await shrinkPhoto(file);
      } catch {
        replaceTyping({ id: id(), kind: "ai-text", text: "File itu tidak bisa dibuka sebagai foto. Coba pakai foto JPG atau PNG, ya." });
        return;
      }
      // URL sengaja tidak di-revoke: chat tetap hidup saat user pindah halaman lalu kembali (cacheComponents).
      const { blob, width, height } = shrunk;
      replaceTyping({ id: id(), kind: "user-photo", photo: { url: URL.createObjectURL(blob), width, height, name: file.name } });
      push({ id: id(), kind: "typing", text: "Membaca nota…" });

      const formData = new FormData();
      formData.set("photo", blob, "nota.jpg");
      handleReply(await readReceiptAction(formData));
    });
  }

  function saveDraft(messageId: number) {
    const message = messages.find((item) => item.id === messageId);
    if (!message || message.kind !== "draft" || message.status !== "pending") return;
    const update = (patch: Partial<Extract<ChatMessage, { kind: "draft" }>>) =>
      setMessages((list) => list.map((item) => (item.id === messageId && item.kind === "draft" ? { ...item, ...patch } : item)));

    const remaining = message.drafts.filter((_, index) => !message.edited.includes(index));
    if (remaining.length === 0) return;
    update({ status: "saving", error: undefined });
    startTransition(async () => {
      const result = await saveQuickDraftsAction(remaining);
      if (!result.ok) {
        update({ status: "pending", error: result.message });
        return;
      }
      update({ status: "saved" });
      push({ id: id(), kind: "ai-text", text: "Sip, sudah dicatat! Ada lagi yang mau ditambahkan?" });
    });
  }

  function markEdited(messageId: number, index: number) {
    setMessages((list) =>
      list.map((item) => (item.id === messageId && item.kind === "draft" && !item.edited.includes(index) ? { ...item, edited: [...item.edited, index] } : item)),
    );
  }

  return { messages, sendText, sendPhoto, saveDraft, markEdited };
}
