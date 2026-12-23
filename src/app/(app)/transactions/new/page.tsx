import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { container } from "@/di/container";
import { AddTransactionSheet } from "@/modules/transaction/presentation/components/add-transaction-sheet";
import { TransactionsScreen } from "@/modules/transaction/presentation/screens/transactions-screen";
import { toDateInputValue, toTimeInputValue } from "@/shared/lib/format";
import { parseTransactionFilters, toCategoryOptions } from "@/modules/transaction/presentation/view-models/transaction-view-model";
import { parseTransactionPrefill } from "@/modules/transaction/presentation/view-models/transaction-prefill";
import { ScreenSkeleton } from "../../_components/screen-skeleton";
import { loadTransactionsScreen } from "../load";

export const metadata: Metadata = { title: "Tambah transaksi" };

/** Mobile: bottom sheet penuh. Desktop: panel kanan 400px di atas layar Transaksi. */
export default function NewTransactionPage({ searchParams }: PageProps<"/transactions/new">) {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <NewTransactionContent searchParams={searchParams} />
    </Suspense>
  );
}

async function NewTransactionContent({ searchParams }: Pick<PageProps<"/transactions/new">, "searchParams">) {
  await connection();
  const now = new Date();
  const [params, vm, balances, categories] = await Promise.all([
    searchParams,
    loadTransactionsScreen(parseTransactionFilters({}, now), now),
    container.getAccountBalances().execute(),
    container.listCategories().execute(),
  ]);
  const categoryOptions = toCategoryOptions(categories);
  // Terisi kalau dibuka dari tombol Ubah di Catat cepat. Tombol tutupnya kembali ke percakapan itu.
  const prefill = parseTransactionPrefill(params, { accounts: balances.accounts, categories: categoryOptions, now });
  return (
    <>
      <div aria-hidden="true" className="hidden lg:block">
        <TransactionsScreen vm={vm} />
      </div>
      <AddTransactionSheet
        accounts={balances.accounts.map(({ id, name }) => ({ id, name }))}
        categories={categoryOptions}
        prefill={prefill}
        defaultDate={toDateInputValue(now)}
        defaultTime={toTimeInputValue(now)}
        closeHref={prefill ? "/quick-add" : "/dashboard"}
        closeLabel={prefill ? "Kembali ke Catat cepat" : undefined}
      />
    </>
  );
}
