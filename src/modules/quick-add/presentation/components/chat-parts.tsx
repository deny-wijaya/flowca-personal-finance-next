import { cva } from "class-variance-authority";
import Image from "next/image";
import Link from "next/link";
import { Amount } from "@/modules/transaction/presentation/components/amount";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/primitives/badge";
import { Button, ButtonLink } from "@/shared/ui/primitives/button";
import { CategoryTile } from "@/shared/ui/primitives/category-tile";
import { Icon } from "@/shared/ui/primitives/icon";
import { Notice } from "@/shared/ui/primitives/notice";
import { draftEditHref } from "../view-models/draft-edit-href";
import type { ChatMessage, ChatPhoto, DraftMessage } from "./chat-messages";

const bubbleVariants = cva("border-3 border-ink px-3 py-2.5 leading-[1.45] text-ink", {
  variants: {
    from: {
      ai: "self-start rounded-2xl rounded-bl-xs bg-paper shadow-hard-1",
      user: "self-end rounded-2xl rounded-br-xs bg-cyan leading-[1.4] shadow-hard-1",
    },
    size: { md: "text-15", sm: "text-14" },
  },
  defaultVariants: { from: "ai", size: "md" },
});

export function ChatBubble({ from, size, className, children }: { from: "ai" | "user"; size?: "md" | "sm"; className?: string; children: React.ReactNode }) {
  return <div className={cn(bubbleVariants({ from, size }), className)}>{children}</div>;
}

export function TypingBubble({ text }: { text: string }) {
  return (
    <div role="status" className="flex items-center gap-2 self-start rounded-2xl rounded-bl-xs border-3 border-ink bg-paper px-3 py-2.5 text-13 text-ink-600">
      <span aria-hidden="true" className="flex gap-1">
        <span className="size-1.5 animate-pixel-blink bg-ink" />
        <span className="size-1.5 animate-pixel-blink bg-ink [animation-delay:0.2s]" />
        <span className="size-1.5 animate-pixel-blink bg-ink [animation-delay:0.4s]" />
      </span>
      <span>{text}</span>
    </div>
  );
}

/** Foto nota yang dikirim user. */
export function ReceiptPhoto({ photo }: { photo: ChatPhoto }) {
  return (
    <div className="flex flex-col items-end gap-1 self-end">
      <div className="rounded-2xl rounded-br-xs border-3 border-ink bg-cyan p-2 shadow-hard-1">
        {/* unoptimized: foto hanya ada di browser (blob:), jadi tidak lewat optimasi gambar di server. */}
        <Image unoptimized src={photo.url} width={photo.width} height={photo.height} alt="Foto nota yang kamu kirim" className="block h-39 w-30 bg-sand-200 object-cover" />
      </div>
      <div className="max-w-39 truncate text-11 font-bold text-ink-600">{photo.name} · foto</div>
    </div>
  );
}

/**
 * Kartu draf hasil AI: selalu butuh konfirmasi (Simpan) sebelum masuk riwayat.
 * Draf dari teks dan foto punya tombol Ubah yang membuka form. Draf dari suara punya tombol Batal,
 * supaya user bisa langsung mengulang di chat.
 */
export function DraftCard({ message, onSave, onCancel, onEdit, size = "md" }: { message: DraftMessage; onSave: () => void; onCancel: () => void; onEdit: (index: number) => void; size?: "md" | "sm" }) {
  const saved = message.status === "saved";
  const cancelled = message.status === "cancelled";
  const many = message.drafts.length > 1;
  const remaining = message.drafts.length - message.edited.length;
  const pendingLabel = remaining === 0 ? "Dilanjutkan di form" : message.edited.length > 0 ? `Draf · sisa ${remaining} transaksi` : message.view.pendingLabel;
  const sm = size === "sm";
  return (
    <div className={cn("flex flex-col gap-2 self-start", sm ? "w-full" : "w-[92%]")}>
      <ChatBubble from="ai" size={size}>
        {message.intro}
      </ChatBubble>
      <div className="overflow-hidden rounded-2xl border-3 border-ink bg-paper shadow-hard-2">
        <div className={cn("flex items-center justify-between gap-2 border-b-3 border-ink px-3 py-2 text-12 font-bold", saved ? "bg-green-100" : cancelled ? "bg-sand-100" : "bg-orange-100")}>
          <span>{saved ? "Tersimpan" : cancelled ? "Dibatalkan" : pendingLabel}</span>
          {message.filledByAi && <Badge tone="neutral">diisi AI</Badge>}
        </div>
        <ul className="m-0 list-none p-0 [&>li+li]:border-t-2 [&>li+li]:border-dashed [&>li+li]:border-sand-200">
          {message.view.items.map((item, index) => (
            <li key={index} className="flex items-center gap-2.5 px-3 py-2.5">
              <CategoryTile initial={item.initial} tone={item.tone} size={sm ? 34 : 38} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-14 font-bold">{item.name}</span>
                <span className="text-12 text-ink-600">{item.meta}</span>
              </span>
              <span className="flex flex-none flex-col items-end gap-1">
                <Amount value={item.amount} direction={item.direction} />
                {many && !message.voice && message.status === "pending" && (
                  <Link href={draftEditHref(message.drafts[index])} onClick={() => onEdit(index)} aria-label={`Ubah ${item.name}`} className="py-1 text-13 font-bold text-ink underline">
                    {message.edited.includes(index) ? "Buka lagi" : "Ubah"}
                  </Link>
                )}
                {saved && message.edited.includes(index) && <span className="text-12 text-ink-600">lewat form</span>}
              </span>
            </li>
          ))}
        </ul>
        {message.note && <div className="border-t-2 border-dashed border-sand-200 px-3 py-2 text-12 text-ink-600">{message.note}</div>}
        {message.error && (
          <Notice tone="error" className="mx-3 mt-2">
            {message.error}
          </Notice>
        )}
        {saved ? (
          <div role="status" className="flex items-center gap-2 border-t-2 border-dashed border-sand-200 px-3 py-2.5 text-13 font-bold text-income">
            <Icon name="check" size={16} strokeWidth={3.4} />
            <span>Tersimpan ke riwayat</span>
          </div>
        ) : cancelled || (many && remaining === 0) ? null : (
          <div className="flex gap-2 border-t-2 border-dashed border-sand-200 px-3 pt-2.5 pb-3">
            {remaining > 0 && (
              <Button tone="orange" size={sm ? 42 : 44} font="body-xs" elevation={1} className="flex-1" loading={message.status === "saving"} onClick={onSave}>
                {message.edited.length > 0 ? "Simpan sisanya" : message.view.saveLabel}
              </Button>
            )}
            {message.voice && message.status === "pending" && (
              <Button tone="paper" size={sm ? 42 : 44} font="body-xs" elevation={1} onClick={onCancel}>
                Batal
              </Button>
            )}
            {!many && !message.voice && message.status === "pending" && (
              <ButtonLink href={draftEditHref(message.drafts[0])} onClick={() => onEdit(0)} tone="paper" size={sm ? 42 : 44} font="body-xs" elevation={1}>
                {remaining === 0 ? "Buka form lagi" : "Ubah"}
              </ButtonLink>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Render satu pesan sesuai jenisnya. */
export function ChatMessageView({ message, onSave, onCancel, onEdit, size = "md" }: { message: ChatMessage; onSave: (id: number) => void; onCancel: (id: number) => void; onEdit: (id: number, index: number) => void; size?: "md" | "sm" }) {
  switch (message.kind) {
    case "ai-text":
      return (
        <ChatBubble from="ai" size={size} className={size === "sm" ? "max-w-[88%]" : "max-w-[85%]"}>
          {message.text}
        </ChatBubble>
      );
    case "user-text":
      return (
        <div className="flex max-w-[80%] flex-col items-end gap-1 self-end">
          <ChatBubble from="user" size={size}>
            {message.text}
          </ChatBubble>
          {message.voice && (
            <div className="flex items-center gap-1 text-11 font-bold text-ink-600">
              <Icon name="mic" size={12} strokeWidth={3} />
              via suara
            </div>
          )}
        </div>
      );
    case "user-photo":
      return <ReceiptPhoto photo={message.photo} />;
    case "typing":
      return <TypingBubble text={message.text} />;
    case "draft":
      return <DraftCard message={message} size={size} onSave={() => onSave(message.id)} onCancel={() => onCancel(message.id)} onEdit={(index) => onEdit(message.id, index)} />;
  }
}
