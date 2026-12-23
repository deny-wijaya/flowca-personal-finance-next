import { cleanAccountName, type Account, type NewAccount } from "../domain/account";

/** Membuat akun dari menu Akun atau dari langkah terakhir onboarding. */
export class CreateAccount {
  constructor(private readonly repository: { create(input: NewAccount): Promise<Account> }) {}

  async execute(input: NewAccount): Promise<Account> {
    return this.repository.create({ ...input, name: cleanAccountName(input.name) });
  }
}
