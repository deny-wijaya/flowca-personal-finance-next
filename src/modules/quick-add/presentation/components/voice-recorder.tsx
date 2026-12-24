"use client";

import { cva } from "class-variance-authority";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/primitives/button";
import { useSpeechRecognition, type SpeechStatus } from "./use-speech-recognition";

const BAR_TONES = ["ink", "coral", "orange", "cyan", "pink"] as const;

const barVariants = cva("h-8 w-1.5 origin-center", {
  variants: {
    tone: { ink: "bg-ink", coral: "bg-coral", orange: "bg-orange", cyan: "bg-cyan", pink: "bg-pink" },
    active: { true: "animate-pixel-wave", false: "scale-y-25 opacity-40" },
  },
});

const HEADING: Record<SpeechStatus, string> = {
  starting: "MENYIAPKAN MIKROFON…",
  listening: "MENDENGARKAN…",
  ended: "SELESAI MENDENGARKAN",
  unsupported: "SUARA TIDAK TERSEDIA",
  insecure: "SUARA BUTUH HTTPS",
  denied: "MIKROFON TIDAK BISA DIPAKAI",
  "no-speech": "SUARA TIDAK TERDENGAR",
  error: "SUARA TIDAK TERBACA",
  timeout: "MIKROFON BELUM AKTIF",
};

const PROBLEM: Partial<Record<SpeechStatus, string>> = {
  unsupported: "Browser ini belum mendukung input suara. Coba pakai Chrome atau Safari, atau ketik saja.",
  insecure: "Browser hanya mengizinkan mikrofon di halaman HTTPS. Buka app lewat alamat https, atau ketik saja.",
  denied: "Izin mikrofon ditolak. Izinkan mikrofon untuk situs ini di pengaturan browser, lalu coba lagi.",
  "no-speech": "Aku belum mendengar suaramu. Tekan Coba lagi, lalu mulai bicara.",
  error: "Pengenalan suara sedang bermasalah. Coba lagi, atau ketik saja.",
  ended: "Aku belum menangkap kalimatnya. Tekan Coba lagi, lalu mulai bicara.",
  timeout: "Mikrofon belum aktif. Pastikan browser mengizinkan mikrofon untuk situs ini. Kalau memakai Brave atau Arc, coba di Chrome atau Safari.",
};

const SILENCE_HINT = "Belum ada suara yang masuk. Kalau kamu sudah bicara, tekan Batal lalu coba lagi, atau ketik saja.";

/**
 * Panel "MENDENGARKAN…" di menu Catat cepat, muncul setelah tombol mikrofon ditekan.
 * Kalimat yang terdengar tampil langsung saat user bicara, lalu dikirim lewat "Selesai bicara".
 */
export function VoiceRecorder({ onCancel, onFinish }: { onCancel: () => void; onFinish: (transcript: string) => void }) {
  const speech = useSpeechRecognition();
  const listening = speech.status === "listening";
  const heard = speech.transcript;
  const problem = heard ? undefined : speech.silent ? SILENCE_HINT : PROBLEM[speech.status];
  const canRetry = !heard && (speech.status === "ended" || speech.status === "no-speech" || speech.status === "error" || speech.status === "timeout");
  const blocked = speech.status === "unsupported" || speech.status === "insecure" || speech.status === "denied";

  return (
    <div role="status" className="flex flex-col items-center gap-3 border-t-3 border-ink bg-orange-100 px-4 pt-4 pb-5">
      <div className="text-12 font-bold tracking-[0.08em]">{HEADING[heard && speech.status === "ended" ? "ended" : speech.status]}</div>
      <div aria-hidden="true" className="flex h-9 items-center gap-1">
        {Array.from({ length: 14 }, (_, index) => (
          <span key={index} className={barVariants({ tone: BAR_TONES[index % 5], active: listening })} style={{ animationDelay: `${((index * 137) % 900) / 1000}s` }} />
        ))}
      </div>
      <div
        aria-live="polite"
        className={cn("min-h-11 w-full rounded-xl border-3 border-ink bg-paper px-3 py-2.5 text-center", problem ? "text-14 text-ink-700" : "text-16", heard ? "text-ink" : !problem && "text-ink-500")}
      >
        {heard || problem || (speech.status === "starting" ? "Tunggu sebentar…" : "Mulai bicara…")}
      </div>
      <div className="flex w-full gap-2.5">
        <Button tone="paper" size={50} font="body-sm" elevation={1} className="flex-1" onClick={onCancel}>
          {blocked ? "Ketik saja" : "Batal"}
        </Button>
        {canRetry ? (
          <Button tone="coral" size={50} font="body-sm" elevation={1} className="flex-2" onClick={speech.restart}>
            Coba lagi
          </Button>
        ) : (
          !blocked && (
            <Button tone="coral" size={50} font="body-sm" elevation={1} className="flex-2" disabled={!heard} onClick={() => onFinish(heard)}>
              Selesai bicara
            </Button>
          )
        )}
      </div>
    </div>
  );
}
