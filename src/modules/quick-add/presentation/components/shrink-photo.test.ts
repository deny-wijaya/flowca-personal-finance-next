import { describe, expect, it } from "vitest";
import { fitWithin, MAX_PHOTO_SIDE } from "./shrink-photo";

describe("fitWithin", () => {
  it("memperkecil sisi terpanjang tanpa mengubah rasio", () => {
    expect(fitWithin(3024, 4032, MAX_PHOTO_SIDE)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(4032, 3024, MAX_PHOTO_SIDE)).toEqual({ width: 1600, height: 1200 });
  });

  it("tidak memperbesar foto kecil dan tidak menghasilkan sisi 0", () => {
    expect(fitWithin(800, 600, MAX_PHOTO_SIDE)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1, 10_000, MAX_PHOTO_SIDE)).toEqual({ width: 1, height: 1600 });
  });
});
