import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { GetAccountBalances } from "@/modules/account/application/get-account-balances";
import { CreateAccount } from "@/modules/account/application/create-account";
import { DeleteAccount, UpdateAccount } from "@/modules/account/application/edit-account";
import type { AccountRepository } from "@/modules/account/domain/account";
import { HttpAccountRepository } from "@/modules/account/infrastructure/http-account-repository";
import { InMemoryAccountRepository } from "@/modules/account/infrastructure/in-memory-account-repository";
import { AuthUseCases } from "@/modules/auth/application/auth-use-cases";
import type { AuthGateway } from "@/modules/auth/domain/auth-gateway";
import { HttpAuthGateway } from "@/modules/auth/infrastructure/http-auth-gateway";
import { MockAuthGateway } from "@/modules/auth/infrastructure/mock-auth-gateway";
import { GetBudgetOverview } from "@/modules/budget/application/get-budget-overview";
import { CreateCategoryBudget, DeleteBudget, SetBudget } from "@/modules/budget/application/set-budget";
import type { BudgetRepository } from "@/modules/budget/domain/budget";
import { HttpBudgetRepository } from "@/modules/budget/infrastructure/http-budget-repository";
import { InMemoryBudgetRepository } from "@/modules/budget/infrastructure/in-memory-budget-repository";
import { ParseQuickEntry, ReadReceipt, SaveQuickDrafts } from "@/modules/quick-add/application/quick-add-use-cases";
import type { QuickEntryParser, ReceiptReader } from "@/modules/quick-add/domain/quick-draft";
import { HttpQuickEntryParser } from "@/modules/quick-add/infrastructure/http-quick-entry-parser";
import { HttpReceiptReader } from "@/modules/quick-add/infrastructure/http-receipt-reader";
import { MockReceiptReader, RuleBasedQuickEntryParser } from "@/modules/quick-add/infrastructure/rule-based-quick-entry-parser";
import { CreateCategory } from "@/modules/transaction/application/create-category";
import { CreateTransaction } from "@/modules/transaction/application/create-transaction";
import { DeleteCategory, RenameCategory } from "@/modules/transaction/application/edit-category";
import { BulkEditTransactions, DeleteTransaction, GetTransaction, UpdateTransaction } from "@/modules/transaction/application/edit-transaction";
import { GetMonthlySummary } from "@/modules/transaction/application/get-monthly-summary";
import { ListCategories } from "@/modules/transaction/application/list-categories";
import { ListTransactions } from "@/modules/transaction/application/list-transactions";
import type { CategoryRepository } from "@/modules/transaction/domain/category-repository";
import { HttpCategoryRepository } from "@/modules/transaction/infrastructure/http-category-repository";
import { InMemoryCategoryRepository } from "@/modules/transaction/infrastructure/in-memory-category-repository";
import type { TransactionRepository } from "@/modules/transaction/domain/transaction-repository";
import { HttpTransactionRepository } from "@/modules/transaction/infrastructure/http-transaction-repository";
import {
  createSeedTransactions,
  InMemoryTransactionRepository,
} from "@/modules/transaction/infrastructure/in-memory-transaction-repository";
import { env } from "@/shared/config/env";
import { HttpClient } from "@/shared/infrastructure/http/http-client";
import { createAccessTokenCookie } from "@/shared/infrastructure/session/access-token-cookie";
import { createGoogleAttemptCookie } from "@/shared/infrastructure/session/google-attempt-cookie";

/**
 * Composition root: satu-satunya tempat yang memilih implementasi konkret.
 * Ganti DATA_SOURCE=mock ke DATA_SOURCE=api di .env.local, dan transaksi
 * otomatis memakai backend tanpa mengubah use case maupun komponen.
 *
 * Auth: AUTH_MODE=api membuat semua fitur auth, termasuk masuk dengan Google, memanggil backend.
 * Token disimpan di cookie httpOnly dan dikirim ke backend di setiap request lewat HttpClient.
 * Catat cepat memakai POST /quick-entries/parse (Claude Haiku di backend) saat DATA_SOURCE=api.
 * Foto nota juga: POST /quick-entries/receipt saat DATA_SOURCE=api, atau contoh nota tetap saat mock.
 */

// Disimpan di globalThis supaya data mock tidak ter-reset setiap hot reload saat development.
const globalForMock = globalThis as unknown as {
  mockTransactionRepository?: InMemoryTransactionRepository;
  mockCategoryRepository?: InMemoryCategoryRepository;
  mockAccountRepository?: InMemoryAccountRepository;
  mockBudgetRepository?: InMemoryBudgetRepository;
};

const accessTokenCookie = createAccessTokenCookie({ secure: env.NODE_ENV === "production" });
const googleAttemptCookie = createGoogleAttemptCookie({ secure: env.NODE_ENV === "production" });

function getHttpClient() {
  return new HttpClient({
    baseUrl: env.API_BASE_URL!,
    timeoutMs: env.API_TIMEOUT_MS,
    // Token dari cookie httpOnly dikirim sebagai header Authorization: Bearer <token>.
    getAccessToken: () => accessTokenCookie.read(),
    // Token ditolak backend: hapus cookie lewat Route Handler /auth/expired, lalu ke Login.
    onUnauthorized: () => redirect("/auth/expired"),
    // IP browser dari request yang masuk ke Next (alamat pertama di X-Forwarded-For), diteruskan ke backend.
    getClientIp: async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || undefined,
    // Di Vercel, IP browser juga dikirim di X-Client-Ip bersama rahasia ini. Kosong di lokal.
    proxySecret: env.API_PROXY_SECRET,
  });
}

function getTransactionRepository(): TransactionRepository {
  if (env.DATA_SOURCE === "api") {
    return new HttpTransactionRepository(getHttpClient());
  }
  globalForMock.mockTransactionRepository ??= new InMemoryTransactionRepository(createSeedTransactions(), getMockCategoryRepository());
  return globalForMock.mockTransactionRepository;
}

function getMockCategoryRepository(): InMemoryCategoryRepository {
  globalForMock.mockCategoryRepository ??= new InMemoryCategoryRepository((id) => globalForMock.mockTransactionRepository?.usesCategory(id) ?? false);
  return globalForMock.mockCategoryRepository;
}

function getAccountRepository(): AccountRepository {
  if (env.DATA_SOURCE === "api") return new HttpAccountRepository(getHttpClient());
  // Mode mock: saldo dihitung dari transaksi di repository transaksi mock.
  globalForMock.mockAccountRepository ??= new InMemoryAccountRepository(() => (getTransactionRepository() as InMemoryTransactionRepository).netByAccount());
  return globalForMock.mockAccountRepository;
}

function getCategoryRepository(): CategoryRepository {
  return env.DATA_SOURCE === "api" ? new HttpCategoryRepository(getHttpClient()) : getMockCategoryRepository();
}

function getBudgetRepository(): BudgetRepository {
  if (env.DATA_SOURCE === "api") return new HttpBudgetRepository(getHttpClient());
  globalForMock.mockBudgetRepository ??= new InMemoryBudgetRepository();
  return globalForMock.mockBudgetRepository;
}
const mockAuthGateway = new MockAuthGateway();

function getAuthGateway(): AuthGateway {
  return env.AUTH_MODE === "api" ? new HttpAuthGateway(getHttpClient(), accessTokenCookie, googleAttemptCookie) : mockAuthGateway;
}
const ruleBasedQuickEntryParser = new RuleBasedQuickEntryParser();

function getQuickEntryParser(): QuickEntryParser {
  return env.DATA_SOURCE === "api" ? new HttpQuickEntryParser(getHttpClient()) : ruleBasedQuickEntryParser;
}
const mockReceiptReader = new MockReceiptReader();

function getReceiptReader(): ReceiptReader {
  return env.DATA_SOURCE === "api" ? new HttpReceiptReader(getHttpClient()) : mockReceiptReader;
}

export const container = {
  /** true selama autentikasi masih tiruan; dipakai untuk menampilkan pita MODE PROTOTIPE. */
  isPrototypeMode: () => env.AUTH_MODE === "mock",

  listTransactions: () => new ListTransactions(getTransactionRepository()),
  createTransaction: () => new CreateTransaction(getTransactionRepository()),
  getTransaction: () => new GetTransaction(getTransactionRepository()),
  updateTransaction: () => new UpdateTransaction(getTransactionRepository()),
  deleteTransaction: () => new DeleteTransaction(getTransactionRepository()),
  bulkEditTransactions: () => new BulkEditTransactions(getTransactionRepository()),
  getMonthlySummary: () => new GetMonthlySummary(getTransactionRepository()),
  listCategories: () => new ListCategories(getCategoryRepository()),
  createCategory: () => new CreateCategory(getCategoryRepository()),
  renameCategory: () => new RenameCategory(getCategoryRepository()),
  deleteCategory: () => new DeleteCategory(getCategoryRepository()),

  getAccountBalances: () => new GetAccountBalances(getAccountRepository()),
  createAccount: () => new CreateAccount(getAccountRepository()),
  updateAccount: () => new UpdateAccount(getAccountRepository()),
  deleteAccount: () => new DeleteAccount(getAccountRepository()),
  getBudgetOverview: () => new GetBudgetOverview(getBudgetRepository(), getTransactionRepository()),
  setBudget: () => new SetBudget(getBudgetRepository()),
  deleteBudget: () => new DeleteBudget(getBudgetRepository()),
  createCategoryBudget: () => new CreateCategoryBudget(new CreateCategory(getCategoryRepository()), getBudgetRepository()),

  auth: () => new AuthUseCases(getAuthGateway()),

  parseQuickEntry: () => new ParseQuickEntry(getQuickEntryParser()),
  readReceipt: () => new ReadReceipt(getReceiptReader()),
  saveQuickDrafts: () => new SaveQuickDrafts(new CreateTransaction(getTransactionRepository())),
};
