import { describe, expect, it } from "vitest";
import { joinTranscript, statusFromError } from "./use-speech-recognition";

const result = (transcript: string, isFinal: boolean) => ({ isFinal, 0: { transcript } });

describe("joinTranscript", () => {
  it("memisahkan hasil yang sudah pasti dari tebakan sementara", () => {
    expect(joinTranscript([result("kopi susu 22 ribu ", true), result(" pakai", false)])).toEqual({ final: "kopi susu 22 ribu", interim: "pakai" });
  });

  it("menggabungkan beberapa hasil pasti dalam satu sesi dan melewati hasil kosong", () => {
    expect(joinTranscript([result("makan siang 85 ribu", true), result("  ", true), result("parkir 5 ribu", true)])).toEqual({
      final: "makan siang 85 ribu parkir 5 ribu",
      interim: "",
    });
  });
});

describe("statusFromError", () => {
  it("memetakan kode error Web Speech API ke status panel", () => {
    expect(statusFromError("not-allowed")).toBe("denied");
    expect(statusFromError("audio-capture")).toBe("denied");
    expect(statusFromError("no-speech")).toBe("no-speech");
    expect(statusFromError("network")).toBe("error");
    expect(statusFromError("aborted")).toBeNull();
  });
});
