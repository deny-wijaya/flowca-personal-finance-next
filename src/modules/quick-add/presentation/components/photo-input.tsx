"use client";

import type { RefObject } from "react";

/**
 * Pemilih foto nota yang tidak terlihat, dibuka lewat `ref.current.click()` dari tombol foto.
 * Sengaja tanpa atribut `capture`: atribut itu langsung membuka kamera, jadi user tidak bisa memilih dari galeri.
 */
export function PhotoInput({ ref, onPick }: { ref: RefObject<HTMLInputElement | null>; onPick: (file: File) => void }) {
  return (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      hidden
      aria-label="Pilih foto nota"
      onChange={(event) => {
        const file = event.target.files?.[0];
        // Dikosongkan supaya foto yang sama bisa dipilih lagi.
        event.target.value = "";
        if (file) onPick(file);
      }}
    />
  );
}
