"use client";

import { useActionState, useState } from "react";
import { Button } from "@/shared/ui/primitives/button";
import { Notice } from "@/shared/ui/primitives/notice";
import { TextField } from "@/shared/ui/primitives/text-field";
import { updateNameAction, type UpdateNameState } from "../actions";
import type { UserVM } from "../view-models/user-view-model";

const initialState: UpdateNameState = { status: "idle" };

/** Bagian Profil di menu Pengaturan. Hanya nama yang bisa diubah; email dipakai untuk masuk. */
export function ProfileForm({ user }: { user: UserVM }) {
  const [state, formAction, pending] = useActionState(updateNameAction, initialState);
  // Dikontrol state supaya nama yang sudah diketik tidak hilang saat hasilnya error (lihat AddAccountForm).
  const [name, setName] = useState(user.name);
  /** Pesan dari percobaan terakhir disembunyikan begitu nama diketik lagi. */
  const [editedAfter, setEditedAfter] = useState<UpdateNameState>();
  const fresh = state !== editedAfter;

  return (
    <form action={formAction} noValidate className="m-0 flex flex-col gap-3.5">
      <TextField
        id="settings-name"
        name="name"
        label="Nama"
        autoComplete="name"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setEditedAfter(state);
        }}
        maxLength={100}
        size={46}
        error={fresh && state.status === "error" ? state.message : undefined}
      />
      <div className="flex flex-col gap-0.5 text-14">
        <span className="font-bold">Email</span>
        <span className="break-words text-ink-600">{user.email}</span>
        {user.viaGoogle && <span className="text-13 text-ink-600">Terhubung ke Google</span>}
      </div>
      {fresh && state.status === "success" && <Notice tone="success">Nama tersimpan.</Notice>}
      <Button type="submit" tone="cyan" size={46} font="body-xs" loading={pending} className="self-start">
        Simpan nama
      </Button>
    </form>
  );
}
