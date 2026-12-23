import type { HttpClient } from "@/shared/infrastructure/http/http-client";
import { HttpError } from "@/shared/infrastructure/http/http-error";
import type { ReceiptImage, ReceiptReader, ReceiptReading } from "../domain/quick-draft";
import { receiptResultDtoSchema, toReceiptReading } from "./quick-entry-dto";

/** Backend memberi Claude 20 detik dengan 1 kali retry, jadi batas di sini harus lebih lama dari itu. */
const RECEIPT_TIMEOUT_MS = 45_000;

/** Pembaca foto nota dari backend: POST /quick-entries/receipt (API-CONTRACT.md bagian 4.15). */
export class HttpReceiptReader implements ReceiptReader {
  constructor(private readonly http: HttpClient) {}

  async read(image: ReceiptImage): Promise<ReceiptReading> {
    try {
      const dto = await this.http.request("/quick-entries/receipt", {
        method: "POST",
        body: { image_base64: image.base64, media_type: image.mediaType },
        schema: receiptResultDtoSchema,
        timeoutMs: RECEIPT_TIMEOUT_MS,
      });
      return toReceiptReading(dto);
    } catch (error) {
      const message = unavailableMessage(error);
      if (message) return { intent: "unavailable", message };
      throw error;
    }
  }
}

/** Kegagalan yang wajar terjadi dan bisa diatasi user. Error lain dibiarkan sampai ke error boundary. */
function unavailableMessage(error: unknown): string | undefined {
  if (!(error instanceof HttpError)) return undefined;
  // Pesan backend sudah membedakan kuota harian habis dan AI yang sedang bermasalah.
  if (error.code === "AI_UNAVAILABLE") return error.message;
  if (error.status === 429) return "Fotonya terlalu cepat dikirim berturut-turut. Tunggu sebentar, lalu coba lagi.";
  if (error.isNetworkError) return "Aku belum berhasil membaca notanya karena koneksi bermasalah. Coba lagi, atau ketik totalnya saja.";
  return undefined;
}
