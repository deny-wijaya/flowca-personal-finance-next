"use client";

import { useState, useTransition } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/primitives/button";
import { Card } from "@/shared/ui/primitives/card";
import { CategoryTile } from "@/shared/ui/primitives/category-tile";
import { ConfirmDelete } from "@/shared/ui/primitives/confirm-delete";
import { Icon } from "@/shared/ui/primitives/icon";
import { Notice } from "@/shared/ui/primitives/notice";
import { deleteAccountAction, updateAccountAction, type EditAccountResult } from "../actions";
import type { AccountRowVM } from "../view-models/account-view-model";
import { AccountFields } from "./account-fields";

/**
 * Kartu satu akun di menu Akun. Tombol "Ubah" membuka form di dalam kartu yang sama, seperti kartu Anggaran.
 * Hapus meminta konfirmasi dulu. Akun yang masih dipakai transaksi ditolak backend, dan pesannya tampil di
 * kotak konfirmasi.
 */
export function AccountCard({ row }: { row: AccountRowVM }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [values, setValues] = useState(row.form);
  const [error, setError] = useState<Extract<EditAccountResult, { status: "error" }>>();
  const [pending, startTransition] = useTransition();

  function open(next: "view" | "edit" | "delete") {
    setError(undefined);
    setMode(next);
  }

  function run(action: () => Promise<EditAccountResult>) {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.status === "error") setError(result);
      else setMode("view");
    });
  }

  return (
    <Card as="div" elevation={2} radius="xl" className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-center gap-3">
        <CategoryTile initial={row.initial} tone="paper" size={36} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-15 font-bold">{row.name}</span>
          <span className="text-12 text-ink-600">{row.kindLabel}</span>
        </div>
        <span className={cn("fc-num text-16 font-bold", row.negative && "text-danger")}>{row.balance}</span>
      </div>
      <div className="flex min-h-9 items-center justify-between gap-2">
        <span className="fc-num text-12 text-ink-600">{row.caption}</span>
        {mode === "view" && (
          <button
            type="button"
            onClick={() => {
              setValues(row.form);
              open("edit");
            }}
            aria-label={`Ubah akun ${row.name}`}
            className="flex h-9 flex-none cursor-pointer items-center gap-1 rounded-md border-2 border-ink bg-paper px-2.5 font-body text-13 font-bold text-ink hover:bg-orange-50"
          >
            <Icon name="pencil" size={14} />
            Ubah
          </button>
        )}
      </div>

      {mode === "edit" && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            run(() => updateAccountAction(row.id, { name: values.name, kind: values.kind, openingBalance: values.balance, isDebt: values.isDebt }));
          }}
          className="m-0 flex flex-col gap-4 border-t-2 border-dashed border-sand-200 pt-3"
        >
          <AccountFields
            idPrefix={`account-${row.id}`}
            values={values}
            onChange={setValues}
            errors={error?.fieldErrors}
            balanceLabel="Saldo awal"
            balanceHint="Saldo saat akun mulai dicatat. Kalau diubah, saldo sekarang ikut bergeser."
          />
          {error && !error.fieldErrors && <Notice tone="error">{error.message}</Notice>}
          <div className="flex gap-2">
            <Button type="submit" tone="cyan" size={44} font="body-xs" loading={pending}>
              Simpan
            </Button>
            <Button tone="paper" size={44} font="body-xs" disabled={pending} onClick={() => open("view")}>
              Batal
            </Button>
            <Button tone="coral" size={44} font="body-xs" disabled={pending} className="ml-auto" onClick={() => open("delete")}>
              Hapus
            </Button>
          </div>
        </form>
      )}

      {mode === "delete" && (
        <ConfirmDelete
          title={`Hapus akun ${row.name}?`}
          body="Saldonya tidak lagi dihitung di Total saldo."
          error={error?.message}
          pending={pending}
          onConfirm={() => run(() => deleteAccountAction(row.id))}
          onCancel={() => open("view")}
        />
      )}
    </Card>
  );
}
