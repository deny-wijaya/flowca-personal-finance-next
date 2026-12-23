"use client";

import { useState, useTransition } from "react";
import { Button } from "@/shared/ui/primitives/button";
import { CategoryTile } from "@/shared/ui/primitives/category-tile";
import { Chip } from "@/shared/ui/primitives/chip";
import { ConfirmDelete } from "@/shared/ui/primitives/confirm-delete";
import { Icon } from "@/shared/ui/primitives/icon";
import { TextField } from "@/shared/ui/primitives/text-field";
import type { CategoryType } from "../../domain/category";
import { createCategoryAction, deleteCategoryAction, renameCategoryAction } from "../actions";
import type { CategorySettingsVM } from "../view-models/category-settings-view-model";
import { categoryInitial, categoryTone } from "../view-models/category-tone";

const TYPES: { id: CategoryType; label: string; tone: "coral" | "cyan" }[] = [
  { id: "expense", label: "Pengeluaran", tone: "coral" },
  { id: "income", label: "Pemasukan", tone: "cyan" },
];

/** Kelola kategori di menu Pengaturan: tambah, ganti nama, dan hapus kategori kustom. */
export function CategoryManager({ vm }: { vm: CategorySettingsVM }) {
  const [type, setType] = useState<CategoryType>("expense");
  const { custom, defaults } = vm[type];

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Jenis kategori" className="grid grid-cols-2 gap-0.75 rounded-xl border-3 border-ink bg-paper p-0.75">
        {TYPES.map((item) => (
          <Chip key={item.id} behavior="radio" shape="segment" activeTone={item.tone} selected={type === item.id} onClick={() => setType(item.id)}>
            {item.label}
          </Chip>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="m-0 text-14 font-bold">Buatanmu</h3>
        {custom.length === 0 ? (
          <p className="m-0 text-14 text-ink-600">Belum ada kategori buatanmu untuk jenis ini.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {custom.map((category) => (
              <CategoryRow key={category.id} category={category} />
            ))}
          </ul>
        )}
        {/* key: isian yang belum disimpan dikosongkan saat jenisnya diganti. */}
        <AddCategory key={type} type={type} />
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="m-0 text-14 font-bold">Bawaan Flowca</h3>
        <p className="m-0 text-14 text-ink-600">{defaults.join(", ")}. Kategori ini tidak bisa diubah.</p>
      </div>
    </div>
  );
}

function CategoryRow({ category }: { category: { id: string; name: string } }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function open(next: "view" | "edit" | "delete") {
    setError(undefined);
    setMode(next);
  }

  function run(action: () => Promise<{ status: "success" } | { status: "error"; message: string }>) {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.status === "error") setError(result.message);
      else setMode("view");
    });
  }

  return (
    <li className="flex flex-col gap-2.5 rounded-xl border-2 border-ink bg-paper p-2.5">
      <div className="flex items-center gap-2.5">
        <CategoryTile initial={categoryInitial(category.name)} tone={categoryTone(category.name)} size={34} />
        <span className="min-w-0 flex-1 text-15 font-bold break-words">{category.name}</span>
        {mode === "view" && (
          <button
            type="button"
            onClick={() => {
              setName(category.name);
              open("edit");
            }}
            aria-label={`Ubah kategori ${category.name}`}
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
            run(() => renameCategoryAction(category.id, name));
          }}
          className="m-0 flex flex-col gap-2.5"
        >
          <TextField id={`category-${category.id}`} label="Nama kategori" value={name} onChange={(event) => setName(event.target.value)} maxLength={30} size={46} error={error} autoFocus />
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
          title={`Hapus kategori ${category.name}?`}
          body="Anggaran untuk kategori ini ikut terhapus."
          error={error}
          pending={pending}
          onConfirm={() => run(() => deleteCategoryAction(category.id))}
          onCancel={() => open("view")}
        />
      )}
    </li>
  );
}

function AddCategory({ type }: { type: CategoryType }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setError(undefined);
        startTransition(async () => {
          const result = await createCategoryAction({ name, type });
          if (result.status === "error") setError(result.message);
          else setName("");
        });
      }}
      className="m-0 flex items-start gap-2"
    >
      <TextField
        id="settings-new-category"
        label="Nama kategori baru"
        labelClassName="fc-sr-only"
        placeholder={type === "income" ? "Misal: Jualan online" : "Misal: Kos"}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setError(undefined);
        }}
        maxLength={30}
        size={46}
        error={error}
        className="min-w-0 flex-1"
      />
      <Button type="submit" tone="orange" size={46} font="body-xs" loading={pending}>
        Tambah
      </Button>
    </form>
  );
}
