import { describe, expect, it } from "vitest";
import type { Account } from "../../domain/account";
import { toAccountsScreenVM } from "./account-view-model";

const bca: Account = { id: "acc_1", name: "BCA", kind: "bank", openingBalance: 2_000_000, balance: 1_936_000 };
const kartu: Account = { id: "acc_2", name: "Kartu kredit", kind: "credit", openingBalance: -250_000, balance: -300_000 };

describe("toAccountsScreenVM", () => {
  it("memformat saldo dan menyiapkan isi form Ubah", () => {
    const vm = toAccountsScreenVM({ accounts: [bca, kartu], total: 1_636_000 });

    expect(vm.subtitle).toBe("2 akun");
    expect(vm.rows[0]).toMatchObject({
      balance: "Rp 1.936.000",
      negative: false,
      caption: "Saldo awal Rp 2.000.000",
      form: { name: "BCA", kind: "bank", balance: "2.000.000", isDebt: false },
    });
  });

  it("saldo awal minus menjadi nominal tanpa tanda dengan isDebt true", () => {
    const [row] = toAccountsScreenVM({ accounts: [kartu], total: -300_000 }).rows;
    expect(row).toMatchObject({ balance: "−Rp 300.000", negative: true, form: { balance: "250.000", isDebt: true } });
  });
});
