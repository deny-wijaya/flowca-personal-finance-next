import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { container } from "@/di/container";
import { AccountsScreen } from "@/modules/account/presentation/screens/accounts-screen";
import { toAccountsScreenVM } from "@/modules/account/presentation/view-models/account-view-model";
import { AddTransactionSheet } from "@/modules/transaction/presentation/components/add-transaction-sheet";
import { toCategoryOptions } from "@/modules/transaction/presentation/view-models/transaction-view-model";
import { toDateInputValue, toTimeInputValue } from "@/shared/lib/format";
import { ScreenSkeleton } from "../../_components/screen-skeleton";

export const metadata: Metadata = { title: "Transfer antar akun" };

/**
 * Tombol "Transfer antar akun" di menu Akun membuka halaman ini. Isinya form Tambah transaksi dalam mode
 * khusus transfer (tanpa tab Pengeluaran dan Pemasukan). Desktop: panel kanan di atas layar Akun. Mobile: bottom sheet penuh.
 * Tombol tutup dan "Kembali ke Akun" kembali ke /accounts, tempat saldo kedua akun langsung terlihat berubah.
 */
export default function AccountTransferPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <AccountTransferContent />
    </Suspense>
  );
}

async function AccountTransferContent() {
  await connection();
  const now = new Date();
  const [balances, categories] = await Promise.all([container.getAccountBalances().execute(), container.listCategories().execute()]);
  return (
    <>
      <div aria-hidden="true" className="hidden lg:block">
        <AccountsScreen vm={toAccountsScreenVM(balances)} />
      </div>
      <AddTransactionSheet
        transferOnly
        accounts={balances.accounts.map(({ id, name }) => ({ id, name }))}
        categories={toCategoryOptions(categories)}
        defaultDate={toDateInputValue(now)}
        defaultTime={toTimeInputValue(now)}
        closeHref="/accounts"
        closeLabel="Kembali ke Akun"
      />
    </>
  );
}
