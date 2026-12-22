/** Sisi terpanjang foto nota yang dikirim. Ukuran ini sudah diuji lewat eval foto nota di backend. */
export const MAX_PHOTO_SIDE = 1600;
/** Batas backend 1,5 MB (API-CONTRACT.md bagian 4.15). */
const MAX_PHOTO_BYTES = 1_500_000;
/** Kualitas JPEG yang dicoba berurutan sampai ukurannya di bawah batas. */
const JPEG_QUALITIES = [0.8, 0.6, 0.4];

/** Ukuran baru dengan rasio yang sama. Foto yang sudah kecil tidak diperbesar. */
export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Memperkecil foto di browser dan mengubahnya menjadi JPEG, supaya upload cepat. Lokasi GPS dan metadata
 * lain di foto ikut terbuang. HEIC dari iPhone hanya bisa dibuka kalau browsernya mendukung (Safari).
 * Melempar error kalau file tidak bisa dibuka sebagai gambar.
 */
export async function shrinkPhoto(file: Blob): Promise<{ blob: Blob; width: number; height: number }> {
  const source = await decode(file);
  try {
    const { width, height } = fitWithin(source.width, source.height, MAX_PHOTO_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas tidak tersedia");
    // JPEG tidak punya transparansi. Tanpa latar putih, PNG transparan menjadi hitam dan tulisannya hilang.
    context.fillStyle = "white";
    context.fillRect(0, 0, width, height);
    context.drawImage(source, 0, 0, width, height);

    for (const quality of JPEG_QUALITIES) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_PHOTO_BYTES) return { blob, width, height };
    }
    throw new Error("Foto terlalu besar");
  } finally {
    if ("close" in source) source.close();
  }
}

/** Sebagian browser bisa menampilkan suatu format di <img> tapi tidak lewat createImageBitmap, jadi keduanya dicoba. */
async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file);
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}
