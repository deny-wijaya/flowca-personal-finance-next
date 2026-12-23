import { ButtonLink } from "@/shared/ui/primitives/button";
import { Card } from "@/shared/ui/primitives/card";
import { EmptyState } from "@/shared/ui/primitives/empty-state";
import { Icon } from "@/shared/ui/primitives/icon";
import { AccountCard } from "../components/account-card";
import { AddAccountForm } from "../components/add-account-form";
import type { AccountsScreenVM } from "../view-models/account-view-model";

/**
 * Layar Akun: total saldo, daftar akun (bisa diubah dan dihapus), dan form tambah akun.
 * Belum ada desain khusus di design/*.dc.html, jadi tata letaknya mengikuti layar Anggaran.
 */
export function AccountsScreen({ vm }: { vm: AccountsScreenVM }) {
  return (
    <div className="mx-auto flex w-full max-w-160 flex-col lg:pt-4">
      <header className="flex flex-col gap-0.5 px-5 pt-4 pb-2.5">
        <h1 className="m-0 font-display text-28 font-bold">Akun</h1>
        <div className="text-13 font-semibold text-ink-600">{vm.subtitle}</div>
      </header>

      <div className="flex flex-col gap-4 px-5 pt-1.5 pb-5">
        <Card as="section" aria-label="Total saldo" tone="cyan" className="flex flex-col gap-1.5 p-4.5">
          <div className="text-13 font-bold">Total saldo</div>
          <div className="fc-num text-34 leading-none font-bold">{vm.total}</div>
        </Card>

        {/* Transfer butuh akun asal dan akun tujuan yang berbeda, jadi tombolnya baru muncul kalau ada dua akun. */}
        {vm.rows.length >= 2 && (
          <ButtonLink href="/accounts/transfer" tone="pink" block>
            <Icon name="transfer" size={22} />
            <span>Transfer antar akun</span>
          </ButtonLink>
        )}

        {vm.rows.length === 0 ? (
          <EmptyState withKoko={false} title="Belum ada akun" body="Tambahkan akun tempat uangmu disimpan, misalnya Tunai atau rekening bank." />
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {vm.rows.map((row) => (
              <li key={row.id}>
                <AccountCard row={row} />
              </li>
            ))}
          </ul>
        )}

        <AddAccountForm defaultOpen={vm.rows.length === 0} />
      </div>
    </div>
  );
}
