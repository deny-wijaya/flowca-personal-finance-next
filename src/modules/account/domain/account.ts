import { ValidationError } from "@/shared/domain/errors";
import type { Page, PageRequest } from "@/shared/domain/pagination";

/** Tempat uang disimpan (tunai, rekening bank, e-wallet, kartu kredit). */
export const ACCOUNT_KINDS = ["cash", "bank", "ewallet", "credit"] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

/** Akun dari GET /accounts (API-CONTRACT.md bagian 4.8). */
export type Account = {
  id: string;
  name: string;
  kind: AccountKind;
  /** Saldo saat akun mulai dicatat. Tidak berubah oleh transaksi. */
  openingBalance: number;
  /** Saldo saat ini: saldo awal + pemasukan − pengeluaran, dihitung backend. Boleh negatif. */
  balance: number;
};

export type NewAccount = Pick<Account, "name" | "kind" | "openingBalance">;

export const MAX_ACCOUNT_NAME_LENGTH = 40;

/** Merapikan spasi lalu memeriksa nama. Dicek juga di backend; di sini supaya pesan muncul tanpa menunggu request. */
export function cleanAccountName(input: string): string {
  const name = input.trim().replace(/\s+/g, " ");
  if (!name) throw new ValidationError("Nama akun wajib diisi", "name");
  if (name.length > MAX_ACCOUNT_NAME_LENGTH) throw new ValidationError(`Nama akun maksimal ${MAX_ACCOUNT_NAME_LENGTH} karakter`, "name");
  return name;
}

/** Port penyimpanan akun. Implementasinya HTTP (/accounts) dan in-memory (mock). */
export interface AccountRepository {
  /** Akun milik user yang login beserta saldonya, satu halaman, urut dari yang paling lama dibuat. */
  list(page: PageRequest): Promise<Page<Account>>;
  /** Melempar ValidationError di field "name" kalau nama sudah dipakai. */
  create(input: NewAccount): Promise<Account>;
  /** Melempar ValidationError di field "name" kalau nama sudah dipakai akun lain. */
  update(id: string, input: NewAccount): Promise<Account>;
  /** Melempar ValidationError (tanpa field) kalau akun masih dipakai transaksi. */
  delete(id: string): Promise<void>;
}
