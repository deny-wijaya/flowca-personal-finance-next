"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { parseQuickEntryAction, readReceiptAction, saveQuickDraftsAction, type QuickReply } from "../actions";
import { replaceMessage, type ChatMessage, type DraftMessage } from "./chat-messages";
import { shrinkPhoto } from "./shrink-photo";

const CONNECTION_PROBLEM = "Pesan ini gagal kubaca. Cek koneksi internetmu, lalu kirim lagi, ya.";

/** State percakapan Catat cepat: kirim teks / foto, terima draf, konfirmasi simpan. Pesan baru boleh dikirim kapan saja. */
export function useQuickAddChat(greeting: string) {
  const nextId = useRef(1);
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 0, kind: "ai-text", text: greeting }]);
  const [, startTransition] = useTransition();

  const id = () => nextId.current++;
  const push = (...added: ChatMessage[]) => setMessages((list) => [...list, ...added]);
  const replace = (messageId: number, ...replacement: ChatMessage[]) => setMessages((list) => replaceMessage(list, messageId, ...replacement));
  const updateDraft = (messageId: number, patch: Partial<DraftMessage>) =>
    setMessages((list) => list.map((item) => (item.id === messageId && item.kind === "draft" ? { ...item, ...patch } : item)));

  /** Menunggu balasan, lalu menaruhnya di gelembung "sedang membaca" milik pesan itu. */
  async function showReply(typingId: number, request: () => Promise<QuickReply>, voice = false) {
    let reply: QuickReply;
    try {
      reply = await request();
    } catch (error) {
      // Redirect ke Login (sesi habis) dikirim Next sebagai error, jadi harus diteruskan.
      unstable_rethrow(error);
      reply = { kind: "not-understood", text: CONNECTION_PROBLEM };
    }
    replace(
      typingId,
      reply.kind === "draft"
        ? { id: typingId, kind: "draft", intro: reply.intro, note: reply.note, filledByAi: reply.filledByAi, drafts: reply.drafts, view: reply.view, voice, status: "pending", edited: [] }
        : { id: typingId, kind: "ai-text", text: reply.text },
    );
  }

  function sendText(text: string, voice = false) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const typingId = id();
    push({ id: id(), kind: "user-text", text: trimmed, voice }, { id: typingId, kind: "typing", text: "Koko sedang membaca…" });
    startTransition(() => showReply(typingId, () => parseQuickEntryAction(trimmed), voice));
  }

  function sendPhoto(file: File) {
    const typingId = id();
    push({ id: typingId, kind: "typing", text: "Menyiapkan foto…" });
    startTransition(async () => {
      let shrunk;
      try {
        shrunk = await shrinkPhoto(file);
      } catch {
        replace(typingId, { id: typingId, kind: "ai-text", text: "File itu tidak bisa dibuka sebagai foto. Coba pakai foto JPG atau PNG, ya." });
        return;
      }
      // URL sengaja tidak di-revoke: chat tetap hidup saat user pindah halaman lalu kembali (cacheComponents).
      const { blob, width, height } = shrunk;
      replace(
        typingId,
        { id: id(), kind: "user-photo", photo: { url: URL.createObjectURL(blob), width, height, name: file.name } },
        { id: typingId, kind: "typing", text: "Membaca nota…" },
      );

      const formData = new FormData();
      formData.set("photo", blob, "nota.jpg");
      await showReply(typingId, () => readReceiptAction(formData));
    });
  }

  function saveDraft(messageId: number) {
    const message = messages.find((item) => item.id === messageId);
    if (!message || message.kind !== "draft" || message.status !== "pending") return;

    const remaining = message.drafts.filter((_, index) => !message.edited.includes(index));
    if (remaining.length === 0) return;
    updateDraft(messageId, { status: "saving", error: undefined });
    startTransition(async () => {
      const result = await saveQuickDraftsAction(remaining);
      if (!result.ok) {
        updateDraft(messageId, { status: "pending", error: result.message });
        return;
      }
      updateDraft(messageId, { status: "saved" });
      push({ id: id(), kind: "ai-text", text: "Sip, sudah dicatat! Ada lagi yang mau ditambahkan?" });
    });
  }

  /** Tombol Batal di draf dari suara: draf tidak disimpan, dan user mengulang di chat tanpa pindah ke form. */
  function cancelDraft(messageId: number) {
    const message = messages.find((item) => item.id === messageId);
    if (!message || message.kind !== "draft" || message.status !== "pending") return;
    updateDraft(messageId, { status: "cancelled", error: undefined });
    push({ id: id(), kind: "ai-text", text: "Oke, tidak jadi kucatat. Tekan mikrofon untuk mengulang, atau ketik saja." });
  }

  function markEdited(messageId: number, index: number) {
    setMessages((list) =>
      list.map((item) => (item.id === messageId && item.kind === "draft" && !item.edited.includes(index) ? { ...item, edited: [...item.edited, index] } : item)),
    );
  }

  return { messages, sendText, sendPhoto, saveDraft, cancelDraft, markEdited };
}
