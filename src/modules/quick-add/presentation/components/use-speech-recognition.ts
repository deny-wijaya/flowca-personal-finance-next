"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { drainSession, isIos, microphoneReady, prepareMicrophone, takeCue } from "./ios-microphone";

/**
 * Status pengenalan suara di panel "MENDENGARKAN…" Catat cepat.
 * - starting: menunggu izin mikrofon.
 * - listening: mikrofon aktif.
 * - ended: browser berhenti mendengarkan (biasanya setelah user diam beberapa detik).
 * - unsupported: browser tidak punya Web Speech API, misalnya Firefox.
 * - insecure: halaman dibuka lewat http selain localhost (misalnya http://192.168.1.5:3200 dari HP),
 *   jadi browser memblokir mikrofon. Di production app selalu HTTPS.
 * - denied: izin mikrofon ditolak atau tidak ada mikrofon.
 * - no-speech: mikrofon aktif tapi tidak ada suara yang terdengar.
 * - error: layanan pengenalan suara gagal, misalnya koneksi internet putus.
 * - timeout: mikrofon tidak juga aktif, misalnya browser diam-diam tidak menjalankan Web Speech API (Brave, Arc).
 */
export type SpeechStatus = "starting" | "listening" | "ended" | "unsupported" | "insecure" | "denied" | "no-speech" | "error" | "timeout";

/** Batas tunggu mikrofon aktif. Lebih lama dari ini, panel menampilkan pesan, bukan diam di "Menyiapkan mikrofon". */
const START_TIMEOUT_MS = 12_000;

/** Mikrofon aktif selama ini tanpa satu kata pun: user diberi saran, karena di iOS suara bisa tidak masuk tanpa pesan error. */
const SILENCE_HINT_MS = 8_000;

/** Hasil pengenalan suara dari browser. TypeScript belum menyediakan tipe Web Speech API, jadi bentuknya ditulis di sini. */
type SpeechResult = { isFinal: boolean; 0?: { transcript: string } };
type SpeechResultList = { length: number; [index: number]: SpeechResult };

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: { results: SpeechResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type RecognitionConstructor = new () => Recognition;

/**
 * Menggabungkan semua hasil dalam satu sesi. Hasil `isFinal` sudah pasti, sedangkan hasil lain
 * masih tebakan sementara yang bisa berubah saat user lanjut bicara.
 */
export function joinTranscript(results: SpeechResultList): { final: string; interim: string } {
  const final: string[] = [];
  const interim: string[] = [];
  for (let index = 0; index < results.length; index++) {
    const result = results[index];
    const text = result?.[0]?.transcript.trim();
    if (!result || !text) continue;
    (result.isFinal ? final : interim).push(text);
  }
  return { final: final.join(" "), interim: interim.join(" ") };
}

/** Kode error Web Speech API -> status yang ditampilkan. `aborted` diabaikan karena itu dari kode kita sendiri. */
export function statusFromError(error: string): SpeechStatus | null {
  if (error === "aborted") return null;
  if (error === "not-allowed" || error === "service-not-allowed" || error === "audio-capture") return "denied";
  if (error === "no-speech") return "no-speech";
  return "error";
}

function getRecognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const scope = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

function initialStatus(): SpeechStatus {
  if (typeof window === "undefined") return "starting";
  if (!window.isSecureContext) return "insecure";
  return getRecognitionConstructor() ? "starting" : "unsupported";
}

const EMPTY_TEXT = { final: "", interim: "" };

/**
 * Speech-to-text di browser dengan Web Speech API, gratis dan tanpa backend. Teks hasilnya dikirim
 * ke Catat cepat seperti teks yang diketik. Di Chrome, suara diproses di server Google. API ini butuh
 * HTTPS atau localhost. Mikrofon mulai mendengarkan saat hook ini dipasang dan berhenti saat hook dilepas.
 * Tombol yang memasang hook ini harus memanggil `prepareMicrophone()` dulu (lihat ios-microphone.ts).
 */
export function useSpeechRecognition(lang = "id-ID") {
  // Panel suara baru dirender setelah tombol mikrofon diklik, jadi `window` sudah ada di sini.
  const [status, setStatus] = useState<SpeechStatus>(initialStatus);
  const [text, setText] = useState(EMPTY_TEXT);
  // Setiap "Coba lagi" menaikkan angka ini, lalu effect di bawah membuat sesi pengenalan suara baru.
  const [attempt, setAttempt] = useState(0);
  const [silent, setSilent] = useState(false);
  const recognitionRef = useRef<Recognition | null>(null);

  useEffect(() => {
    const Recognition = getRecognitionConstructor();
    if (!Recognition || !window.isSecureContext) return;

    const recognition = new Recognition();
    recognition.lang = lang;
    // Di iOS sesi harus bisa berhenti sendiri, lihat ios-microphone.ts.
    const ios = isIos();
    recognition.continuous = !ios;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    // Handler dari sesi lama (misalnya setelah "Coba lagi") tidak boleh mengubah state sesi baru.
    const isCurrent = () => recognitionRef.current === recognition;
    recognition.onstart = () => isCurrent() && setStatus("listening");
    recognition.onresult = (event) => isCurrent() && setText(joinTranscript(event.results));
    recognition.onerror = (event) => {
      // Dicatat di console supaya kode error asli dari browser kelihatan saat mencari masalah.
      console.warn("[Catat cepat] pengenalan suara error:", event.error);
      const next = statusFromError(event.error);
      if (isCurrent() && next) setStatus(next);
    };
    let running = false;
    recognition.onend = () => {
      running = false;
      if (isCurrent()) setStatus((current) => (current === "listening" || current === "starting" ? "ended" : current));
    };

    recognitionRef.current = recognition;
    const start = () => {
      if (!isCurrent()) return;
      if (ios && !takeCue()) {
        setStatus("ended");
        return;
      }
      running = true;
      recognition.start();
    };
    if (ios) void microphoneReady().then(start);
    else start();
    return () => {
      if (recognitionRef.current === recognition) recognitionRef.current = null;
      if (!running) return;
      if (ios) drainSession(recognition);
      else recognition.abort();
    };
  }, [lang, attempt]);

  useEffect(() => {
    if (status !== "starting") return;
    const timer = setTimeout(() => setStatus((current) => (current === "starting" ? "timeout" : current)), START_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status, attempt]);

  const transcript = [text.final, text.interim].filter(Boolean).join(" ");
  const waiting = status === "listening" && !transcript;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSilent(true), SILENCE_HINT_MS);
    return () => {
      clearTimeout(timer);
      setSilent(false);
    };
  }, [waiting, attempt]);

  const restart = useCallback(() => {
    prepareMicrophone();
    setText(EMPTY_TEXT);
    setStatus("starting");
    setAttempt((count) => count + 1);
  }, []);

  return { status, transcript, silent, restart };
}
