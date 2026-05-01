import type { AppDatabase } from '../db/appDatabase';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as accountsRepo from '../repositories/accountsRepo';
import * as budgetsRepo from '../repositories/budgetsRepo';
import * as categoriesRepo from '../repositories/categoriesRepo';
import * as exchangeRatesRepo from '../repositories/exchangeRatesRepo';
import * as recurringRepo from '../repositories/recurringRepo';
import * as settingsRepo from '../repositories/settingsRepo';
import * as transactionsRepo from '../repositories/transactionsRepo';

export type FullExport = {
  exportedAt: string;
  settings: { key: string; value: string }[];
  accounts: Awaited<ReturnType<typeof accountsRepo.listAccounts>>;
  categories: Awaited<ReturnType<typeof categoriesRepo.listCategories>>;
  transactions: Awaited<ReturnType<typeof transactionsRepo.listTransactionsInRange>>;
  budgets: Awaited<ReturnType<typeof budgetsRepo.listBudgets>>;
  exchangeRates: Awaited<ReturnType<typeof exchangeRatesRepo.listRates>>;
  recurringRules: Awaited<ReturnType<typeof recurringRepo.listRecurring>>;
};

/** Собирает полный снимок данных (транзакции — за всё время). */
export async function buildFullExport(db: AppDatabase): Promise<FullExport> {
  const settingsRows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const accounts = await accountsRepo.listAccounts(db);
  const categories = await categoriesRepo.listCategories(db);
  const transactions = await transactionsRepo.listTransactionsInRange(db, '1970-01-01', '2999-12-31');
  const budgets = await budgetsRepo.listBudgets(db);
  const exchangeRates = await exchangeRatesRepo.listRates(db);
  const recurringRules = await recurringRepo.listRecurring(db);
  return {
    exportedAt: new Date().toISOString(),
    settings: settingsRows,
    accounts,
    categories,
    transactions,
    budgets,
    exchangeRates,
    recurringRules,
  };
}

export async function shareJsonExport(db: AppDatabase): Promise<void> {
  const data = await buildFullExport(db);
  const json = JSON.stringify(data, null, 2);
  const path = `${FileSystem.cacheDirectory}fin-mobile-export.json`;
  await FileSystem.writeAsStringAsync(path, json);
  await Sharing.shareAsync(path, { mimeType: 'application/json', dialogTitle: 'Экспорт Fin Mobile' });
}

function csvEscape(s: string): string {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function shareCsvTransactions(db: AppDatabase): Promise<void> {
  const rows = await transactionsRepo.listTransactionsInRange(db, '1970-01-01', '2999-12-31');
  const header = ['date', 'amount_cents', 'currency', 'account', 'category', 'category_type', 'note'];
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.date,
        String(r.amountCents),
        r.currencyCode,
        csvEscape(r.accountName),
        csvEscape(r.categoryName),
        r.categoryType,
        csvEscape(r.note),
      ].join(',')
    ),
  ];
  const path = `${FileSystem.cacheDirectory}fin-mobile-transactions.csv`;
  await FileSystem.writeAsStringAsync(path, lines.join('\n'));
  await Sharing.shareAsync(path, { mimeType: 'text/csv', dialogTitle: 'Экспорт операций CSV' });
}
