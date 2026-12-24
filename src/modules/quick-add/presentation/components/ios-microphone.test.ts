import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Utterance = { text: string; onend: (() => void) | null };

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15";

/** Modul menyimpan state sesi terakhir, jadi setiap test memuat salinan baru. */
async function setup(userAgent: string, maxTouchPoints = 5) {
  vi.resetModules();
  const spoken: Utterance[] = [];
  const synthesis = { speaking: false, pending: false, speak: (utterance: Utterance) => spoken.push(utterance), cancel: vi.fn() };
  vi.stubGlobal("navigator", { userAgent, maxTouchPoints });
  vi.stubGlobal("window", { speechSynthesis: synthesis });
  vi.stubGlobal("SpeechSynthesisUtterance", class { onend = null; constructor(public text: string) {} });
  return { spoken, synthesis, microphone: await import("./ios-microphone") };
}

function session() {
  return { onstart: vi.fn(), onresult: vi.fn(), onerror: vi.fn(), onend: null as (() => void) | null, abort: vi.fn() };
}

/** Mencatat apakah promise sudah selesai, setelah semua microtask jalan. */
async function isDone(promise: Promise<void>) {
  let done = false;
  void promise.then(() => (done = true));
  await vi.advanceTimersByTimeAsync(0);
  return done;
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("isIos", () => {
  it("mengenali iPhone dan iPad, tapi bukan Mac", async () => {
    expect((await setup(IPHONE)).microphone.isIos()).toBe(true);
    expect((await setup(MAC, 5)).microphone.isIos()).toBe(true);
    expect((await setup(MAC, 0)).microphone.isIos()).toBe(false);
  });
});

describe("prepareMicrophone", () => {
  it("menunggu kalimat pembuka selesai sebelum sesi dimulai", async () => {
    const { spoken, microphone } = await setup(IPHONE);
    microphone.prepareMicrophone();
    expect(spoken).toHaveLength(1);
    const ready = microphone.microphoneReady();
    expect(await isDone(ready)).toBe(false);
    spoken[0].onend?.();
    expect(await isDone(ready)).toBe(true);
  });

  it("tetap lanjut kalau iOS tidak pernah melaporkan kalimatnya selesai", async () => {
    const { synthesis, microphone } = await setup(IPHONE);
    microphone.prepareMicrophone();
    const ready = microphone.microphoneReady();
    await vi.advanceTimersByTimeAsync(3_000);
    expect(await isDone(ready)).toBe(true);
    expect(synthesis.cancel).toHaveBeenCalled();
  });

  it("tidak mengucapkan apa pun di luar iOS", async () => {
    const { spoken, microphone } = await setup(MAC, 0);
    microphone.prepareMicrophone();
    expect(spoken).toHaveLength(0);
    expect(await isDone(microphone.microphoneReady())).toBe(true);
  });
});

describe("takeCue", () => {
  it("satu ketukan hanya berlaku untuk satu sesi", async () => {
    const { microphone } = await setup(IPHONE);
    expect(microphone.takeCue()).toBe(false);
    microphone.prepareMicrophone();
    expect(microphone.takeCue()).toBe(true);
    expect(microphone.takeCue()).toBe(false);
  });
});

describe("drainSession", () => {
  it("tidak memutus sesi lama, dan sesi baru menunggu sampai sesi lama berhenti", async () => {
    const { spoken, microphone } = await setup(IPHONE);
    const old = session();
    microphone.drainSession(old);
    microphone.prepareMicrophone();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(spoken).toHaveLength(0);
    old.onend?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(spoken).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(old.abort).not.toHaveBeenCalled();
  });

  it("memutus sesi yang tidak berhenti sendiri, supaya mikrofon tidak terus menyala", async () => {
    const { microphone } = await setup(IPHONE);
    const old = session();
    microphone.drainSession(old);
    await vi.advanceTimersByTimeAsync(4_000);
    expect(old.abort).toHaveBeenCalledOnce();
    expect(await isDone(microphone.microphoneReady())).toBe(true);
  });
});
