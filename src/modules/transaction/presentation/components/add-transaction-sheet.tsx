"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { Dialog } from "@/shared/ui/primitives/dialog";
import { AddTransactionForm } from "./add-transaction-form";

/**
 * Bottom sheet penuh (mobile) / panel kanan 400px (desktop) berisi form tambah transaksi.
 *
 * Dengan Cache Components, Next menyimpan halaman yang pernah dibuka di dalam React <Activity>, termasuk
 * isi form. Tanpa `key`, membuka "Tambah transaksi" atau "Transfer antar akun" untuk kedua kalinya
 * menampilkan isian lama, jam lama, dan pesan "Tersimpan!" dari transfer sebelumnya.
 * `bfcacheId` berganti setiap kali halaman dibuka lewat <Link> atau router.push, jadi form dibuat ulang
 * dari awal. Saat user menekan tombol back/forward browser, nilainya tetap, jadi isian yang belum disimpan tidak hilang.
 */
export function AddTransactionSheet(props: ComponentProps<typeof AddTransactionForm>) {
  const router = useRouter();
  return (
    <Dialog side="responsive" labelledBy="add-title" onClose={() => router.push(props.closeHref)} className="open:flex open:flex-col">
      <div aria-hidden="true" className="mt-2.5 h-1.5 w-12 flex-none self-center bg-ink lg:hidden" />
      <AddTransactionForm key={router.bfcacheId} {...props} />
    </Dialog>
  );
}
