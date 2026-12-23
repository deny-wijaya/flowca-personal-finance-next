import { cleanAccountName, type Account, type AccountRepository, type NewAccount } from "../domain/account";

/** Mengubah nama, jenis, atau saldo awal akun dari menu Akun. */
export class UpdateAccount {
  constructor(private readonly repository: Pick<AccountRepository, "update">) {}

  async execute(id: string, input: NewAccount): Promise<Account> {
    return this.repository.update(id, { ...input, name: cleanAccountName(input.name) });
  }
}

/** Menghapus akun dari menu Akun. Akun yang masih dipakai transaksi ditolak backend. */
export class DeleteAccount {
  constructor(private readonly repository: Pick<AccountRepository, "delete">) {}

  async execute(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
