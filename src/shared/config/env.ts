import "server-only";
import { z } from "zod";

/**
 * Satu-satunya tempat yang membaca `process.env`.
 * Env divalidasi saat server start, jadi salah konfigurasi langsung ketahuan
 * (bukan baru error ketika request pertama ke API).
 */
const envSchema = z
  .object({
    // Diisi otomatis oleh Next: "development" saat `next dev`, "production" saat `next build`/`next start`.
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATA_SOURCE: z.enum(["mock", "api"]).default("mock"),
    API_BASE_URL: z.url().optional(),
    API_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
    // "mock": autentikasi tiruan, layar auth & Catat cepat menampilkan pita MODE PROTOTIPE.
    // "api": register, login email, dan keluar memanggil backend; Google dan reset password masih tiruan.
    AUTH_MODE: z.enum(["mock", "api"]).default("mock"),
    // Rahasia bersama dengan backend untuk deploy di Vercel, nilainya sama dengan PROXY_SECRET di backend.
    // Dipakai supaya backend bisa membaca IP browser untuk rate limit login. Kosongkan di lokal.
    API_PROXY_SECRET: z
      .string()
      .optional()
      .transform((value) => value?.trim() || undefined)
      .refine((value) => value === undefined || value.length >= 32, "API_PROXY_SECRET minimal 32 karakter"),
  })
  .superRefine((env, ctx) => {
    if ((env.DATA_SOURCE === "api" || env.AUTH_MODE === "api") && !env.API_BASE_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["API_BASE_URL"],
        message: "API_BASE_URL wajib diisi jika DATA_SOURCE=api atau AUTH_MODE=api",
      });
    }
    // Endpoint transaksi di backend wajib login, jadi data dari API butuh token dari login sungguhan.
    if (env.DATA_SOURCE === "api" && env.AUTH_MODE !== "api") {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_MODE"],
        message: "AUTH_MODE wajib api jika DATA_SOURCE=api (endpoint transaksi butuh token login)",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Env tidak valid:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Konfigurasi env tidak valid. Cek .env.local (lihat .env.example).");
}

export const env = parsed.data;
