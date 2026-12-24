/**
 * Pengaman untuk bug iOS 27 (https://bugs.webkit.org/show_bug.cgi?id=321436): setelah satu sesi pengenalan
 * suara diputus dengan stop() atau abort(), sesi berikutnya terlihat aktif tapi tidak menerima suara sampai
 * app ditutup paksa. Cara yang berhasil menurut laporan di sana, dan keduanya harus dipakai bersama:
 * 1. iPhone mengucapkan kalimat pendek sebelum setiap sesi, lalu sesi dimulai setelah kalimatnya selesai.
 * 2. Sesi tidak diputus, tapi dibiarkan berhenti sendiri setelah user diam (`continuous = false`).
 */

const CUE_TEXT = "Silakan bicara";
/** Kadang iOS tidak pernah melaporkan kalimatnya selesai. Lewat dari ini, sesi tetap dimulai. */
const CUE_TIMEOUT_MS = 3_000;
/** Batas menunggu sesi lama berhenti sendiri. Lewat dari ini sesi diputus, supaya mikrofon tidak terus menyala. */
const DRAIN_TIMEOUT_MS = 4_000;

type DrainableSession = {
  onstart: unknown;
  onresult: unknown;
  onerror: unknown;
  onend: (() => void) | null;
  abort(): void;
};

/** Sesi lama yang sedang ditunggu berhenti, dan kalimat pembuka untuk sesi berikutnya. */
let drained: Promise<void> | null = null;
let cue: Promise<void> = Promise.resolve();
/** Satu kalimat pembuka hanya berlaku untuk satu sesi. */
let cueAvailable = false;

/** iPhone dan iPad, termasuk Chrome di iOS yang memakai mesin yang sama. iPadOS mengaku sebagai Mac, tapi punya layar sentuh. */
export function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

function speakCue(): Promise<void> {
  if (!("speechSynthesis" in window)) return Promise.resolve();
  return new Promise((resolve) => {
    const synthesis = window.speechSynthesis;
    // Antrean yang macet membuat kalimat baru tidak pernah diucapkan.
    if (synthesis.speaking || synthesis.pending) synthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(CUE_TEXT);
    utterance.lang = "id-ID";
    utterance.rate = 1.2;
    const timer = setTimeout(() => {
      synthesis.cancel();
      resolve();
    }, CUE_TIMEOUT_MS);
    utterance.onend = utterance.onerror = () => {
      clearTimeout(timer);
      resolve();
    };
    synthesis.speak(utterance);
  });
}

/** Dipanggil langsung di handler klik tombol mikrofon: iOS hanya mengizinkan suara pertama dari ketukan user. */
export function prepareMicrophone(): void {
  if (!isIos()) return;
  cueAvailable = true;
  cue = drained ? drained.then(speakCue) : speakCue();
}

/** Selesai saat sesi baru aman dimulai. */
export async function microphoneReady(): Promise<void> {
  await drained;
  await cue;
}

/**
 * Memakai kalimat pembuka untuk satu sesi. `false` artinya user belum menekan tombol, misalnya saat kembali ke
 * halaman yang panel suaranya masih terbuka. Sesi seperti itu pasti tuli, jadi tidak boleh dimulai.
 */
export function takeCue(): boolean {
  const available = cueAvailable;
  cueAvailable = false;
  return available;
}

/** Melepas sesi tanpa memutusnya. Hasil yang datang belakangan diabaikan. */
export function drainSession(session: DrainableSession): void {
  session.onstart = session.onresult = session.onerror = null;
  const current = new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      session.abort();
      resolve();
    }, DRAIN_TIMEOUT_MS);
    session.onend = () => {
      clearTimeout(timer);
      resolve();
    };
  }).then(() => {
    if (drained === current) drained = null;
  });
  drained = current;
}
