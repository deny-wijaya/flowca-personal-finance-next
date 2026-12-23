"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { container } from "@/di/container";
import { ValidationError } from "@/shared/domain/errors";
import { HttpError } from "@/shared/infrastructure/http/http-error";
import { parseThousands } from "@/shared/lib/format";
import { ACCOUNT_KINDS, type NewAccount } from "../domain/account";

type AccountErrorState = { status: "error"; message: string; fieldErrors?: Record<string, string[] | undefined> };

export type CreateAccountState =
  | { status: "idle" }
  | { status: "success"; savedAt: number; name: string }
  | AccountErrorState;

const formSchema = z.object({
  name: z.string().trim().min(1, "Nama akun wajib diisi").max(40, "Nama akun maksimal 40 karakter"),
  kind: z.enum(ACCOUNT_KINDS, { error: "Pilih jenis akun" }),
  /** "2.000.000" dari MoneyInput. */
  openingBalance: z.string(),
  /** "on" kalau saldo awal adalah utang (kartu kredit), sehingga disimpan negatif. */
  isDebt: z.string().optional(),
});

/** Server Action untuk form "Tambah akun" di menu Akun. */
export async function createAccountAction(_prev: CreateAccountState, formData: FormData): Promise<CreateAccountState> {
  const parsed = formSchema.safeParse({
    name: formData.get("name") ?? "",
    kind: formData.get("kind"),
    openingBalance: String(formData.get("openingBalance") ?? ""),
    isDebt: formData.get("isDebt") ?? undefined,
  });
  if (!parsed.success) return invalidForm(parsed.error);

  try {
    const account = await container.createAccount().execute(toNewAccount(parsed.data));
    revalidatePath("/", "layout");
    return { status: "success", savedAt: Date.now(), name: account.name };
  } catch (error) {
    return toErrorState(error, "[createAccountAction]");
  }
}

export type EditAccountResult = { status: "success" } | AccountErrorState;

/** Server Action untuk tombol "Simpan" di kartu akun (menu Akun). */
export async function updateAccountAction(
  id: string,
  input: { name: string; kind: string; openingBalance: string; isDebt: boolean },
): Promise<EditAccountResult> {
  const parsed = formSchema.safeParse({ ...input, isDebt: input?.isDebt ? "on" : undefined });
  if (!parsed.success) return invalidForm(parsed.error);

  try {
    await container.updateAccount().execute(String(id), toNewAccount(parsed.data));
  } catch (error) {
    return toErrorState(error, "[updateAccountAction]");
  }
  // Nama dan saldo akun tampil di Dashboard, Transaksi, dan semua form.
  revalidatePath("/", "layout");
  return { status: "success" };
}

/** Server Action untuk "Ya, hapus" di kartu akun, setelah user mengonfirmasi. */
export async function deleteAccountAction(id: string): Promise<EditAccountResult> {
  try {
    await container.deleteAccount().execute(String(id));
  } catch (error) {
    return toErrorState(error, "[deleteAccountAction]");
  }
  revalidatePath("/", "layout");
  return { status: "success" };
}

function invalidForm(error: z.ZodError<z.infer<typeof formSchema>>): AccountErrorState {
  return { status: "error", message: "Periksa kembali isian form.", fieldErrors: z.flattenError(error).fieldErrors };
}

function toNewAccount({ name, kind, openingBalance, isDebt }: z.infer<typeof formSchema>): NewAccount {
  const amount = parseThousands(openingBalance);
  return { name, kind, openingBalance: isDebt === "on" ? -amount : amount };
}

/** Menerjemahkan error use case menjadi pesan. Error yang tidak dikenal dilempar ke error boundary. */
function toErrorState(error: unknown, tag: string): AccountErrorState {
  if (error instanceof ValidationError) {
    return { status: "error", message: error.message, fieldErrors: error.field ? { [error.field]: [error.message] } : undefined };
  }
  if (error instanceof HttpError) {
    console.error(tag, error.status, error.code, error.message);
    return { status: "error", message: error.status === 404 ? "Akun ini sudah tidak ada." : "Server sedang bermasalah, coba lagi nanti." };
  }
  throw error;
}
