"use client";

import { useActionState, useState } from "react";
import { Button } from "@/shared/ui/primitives/button";
import { Card } from "@/shared/ui/primitives/card";
import { Icon } from "@/shared/ui/primitives/icon";
import { Notice } from "@/shared/ui/primitives/notice";
import { createAccountAction, type CreateAccountState } from "../actions";
import { EMPTY_ACCOUNT_FORM } from "../view-models/account-view-model";
import { AccountFields } from "./account-fields";

const initialState: CreateAccountState = { status: "idle" };

/**
 * Form "Tambah akun" di menu Akun. Tertutup sebagai tombol "Tambah akun", sama seperti "Tambah anggaran kategori"
 * di menu Anggaran. Batal menutup form dan mengosongkan isiannya. Setelah tersimpan, daftar akun di atasnya ikut
 * diperbarui (Server Action memanggil revalidatePath), form ditutup, dan muncul pesan "Akun ... tersimpan."
 *
 * `defaultOpen`: form langsung terbuka saat user belum punya akun sama sekali.
 */
export function AddAccountForm({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [state, formAction, pending] = useActionState(createAccountAction, initialState);
  const [open, setOpen] = useState(defaultOpen);
  // Semua field dikontrol state. React 19 mengosongkan input yang tidak dikontrol setiap kali
  // <form action> selesai, termasuk saat hasilnya error, sehingga nama yang sudah diketik akan hilang.
  const [values, setValues] = useState(EMPTY_ACCOUNT_FORM);
  // Form dikosongkan setiap kali satu akun berhasil disimpan.
  const [resetFor, setResetFor] = useState<number>();
  /** Error dari percobaan simpan terakhir disembunyikan setelah Batal, supaya tidak muncul lagi saat form dibuka. */
  const [dismissedError, setDismissedError] = useState<CreateAccountState>();
  const errors = state.status === "error" && state !== dismissedError ? state.fieldErrors : undefined;
  const showError = state.status === "error" && state !== dismissedError;

  if (state.status === "success" && state.savedAt !== resetFor) {
    setResetFor(state.savedAt);
    setValues(EMPTY_ACCOUNT_FORM);
    setOpen(false);
  }

  if (!open) {
    return (
      <div className="flex flex-col gap-3">
        {state.status === "success" && <Notice tone="success">Akun {state.name} tersimpan.</Notice>}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fc-press flex h-12.5 cursor-pointer items-center justify-center gap-2 rounded-xl border-3 border-dashed border-ink bg-transparent font-body text-15 font-bold text-ink"
        >
          <Icon name="plus" size={16} />
          <span>Tambah akun</span>
        </button>
      </div>
    );
  }

  function cancel() {
    setValues(EMPTY_ACCOUNT_FORM);
    setDismissedError(state);
    setOpen(false);
  }

  return (
    <Card as="section" aria-labelledby="add-account-title" elevation={2} className="flex flex-col gap-4 p-4.5">
      <h2 id="add-account-title" className="m-0 font-display text-20 font-bold">
        Tambah akun
      </h2>
      <form action={formAction} noValidate className="m-0 flex flex-col gap-4">
        <AccountFields
          idPrefix="account"
          values={values}
          onChange={setValues}
          errors={errors}
          balanceLabel={values.isDebt ? "Utang saat ini" : "Saldo saat ini"}
          balanceHint="Saldo saat akun mulai dicatat. Transaksi berikutnya akan menambah atau menguranginya."
        />

        {showError && !errors && <Notice tone="error">{state.message}</Notice>}

        <div className="flex gap-2">
          <Button type="submit" tone="orange" size={50} loading={pending} className="flex-1">
            {pending ? "Menyimpan…" : "Simpan akun"}
          </Button>
          <Button tone="paper" size={50} disabled={pending} onClick={cancel}>
            Batal
          </Button>
        </div>
      </form>
    </Card>
  );
}
