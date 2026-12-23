"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "./button";

type ConfirmDeleteProps = {
  title: string;
  /** Akibat penghapusan, ditulis di bawah judul. */
  body?: string;
  error?: string;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Kotak konfirmasi hapus di tempat yang sama dengan tombolnya. Saat muncul, fokus pindah ke Batal
 * (pilihan yang aman), supaya Enter yang tertekan tidak langsung menghapus.
 */
export function ConfirmDelete({ title, body, error, pending, onConfirm, onCancel }: ConfirmDeleteProps) {
  const id = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    boxRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    cancelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={boxRef} role="alertdialog" aria-labelledby={`${id}-title`} aria-describedby={body ? `${id}-body` : undefined} className="flex flex-col gap-2.5 rounded-xl border-3 border-ink bg-coral-50 p-3.5">
      <div id={`${id}-title`} className="text-15 font-bold break-words">
        {title}
      </div>
      {body && (
        <div id={`${id}-body`} className="text-14">
          {body}
        </div>
      )}
      {error && (
        <div role="alert" className="text-14 font-semibold text-danger">
          {error}
        </div>
      )}
      <div className="flex gap-2">
        <Button tone="coral" size={44} font="body-xs" loading={pending} onClick={onConfirm}>
          Ya, hapus
        </Button>
        <Button ref={cancelRef} tone="paper" size={44} font="body-xs" disabled={pending} onClick={onCancel}>
          Batal
        </Button>
      </div>
    </div>
  );
}
