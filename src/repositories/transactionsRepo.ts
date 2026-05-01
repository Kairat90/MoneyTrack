import type { AppDatabase } from '../db/appDatabase';
import * as Crypto from 'expo-crypto';
import type { CategoryExpenseSummary, PeriodTotals, Transaction, TransactionWithLabels } from '../types/models';

function mapTx(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    categoryId: String(row.category_id),
    amountCents: Number(row.amount_cents),
    note: String(row.note ?? ''),
    date: String(row.date),
    createdAt: String(row.created_at),
  };
}

export async function listTransactionsInRange(
  db: AppDatabase,
  start: string,
  end: string
): Promise<TransactionWithLabels[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT t.*, a.name AS account_name, a.currency_code, c.name AS category_name, c.type AS category_type,
            c.icon AS category_icon, c.color AS category_color
     FROM transactions t
     JOIN accounts a ON a.id = t.account_id
     JOIN categories c ON c.id = t.category_id
     WHERE t.date >= ? AND t.date <= ?
     ORDER BY t.date DESC, t.created_at DESC`,
    [start, end]
  );
  return rows.map((row) => ({
    id: String(row.id),
    accountId: String(row.account_id),
    categoryId: String(row.category_id),
    amountCents: Number(row.amount_cents),
    note: String(row.note ?? ''),
    date: String(row.date),
    createdAt: String(row.created_at),
    accountName: String(row.account_name),
    categoryName: String(row.category_name),
    categoryType: row.category_type as TransactionWithLabels['categoryType'],
    categoryIcon: String(row.category_icon),
    categoryColor: String(row.category_color),
    currencyCode: String(row.currency_code),
  }));
}

export async function getTransaction(db: AppDatabase, id: string): Promise<Transaction | null> {
  const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM transactions WHERE id = ?', [id]);
  return row ? mapTx(row) : null;
}

export async function createTransaction(
  db: AppDatabase,
  input: {
    accountId: string;
    categoryId: string;
    amountCents: number;
    note: string;
    date: string;
  }
): Promise<Transaction> {
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO transactions (id, account_id, category_id, amount_cents, note, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.accountId, input.categoryId, input.amountCents, input.note.trim(), input.date, now]
  );
  const t = await getTransaction(db, id);
  if (!t) throw new Error('Transaction not found after insert');
  return t;
}

export async function updateTransaction(
  db: AppDatabase,
  id: string,
  input: {
    accountId: string;
    categoryId: string;
    amountCents: number;
    note: string;
    date: string;
  }
): Promise<void> {
  await db.runAsync(
    `UPDATE transactions SET account_id = ?, category_id = ?, amount_cents = ?, note = ?, date = ? WHERE id = ?`,
    [input.accountId, input.categoryId, input.amountCents, input.note.trim(), input.date, id]
  );
}

export async function deleteTransaction(db: AppDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}

/** Сводка доходов/расходов по валютам за период. */
export async function getPeriodTotalsByCurrency(
  db: AppDatabase,
  start: string,
  end: string
): Promise<PeriodTotals[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT a.currency_code AS currency_code,
      SUM(CASE WHEN c.type = 'income' THEN t.amount_cents ELSE 0 END) AS income_cents,
      SUM(CASE WHEN c.type = 'expense' THEN t.amount_cents ELSE 0 END) AS expense_cents
     FROM transactions t
     JOIN accounts a ON a.id = t.account_id
     JOIN categories c ON c.id = t.category_id
     WHERE t.date >= ? AND t.date <= ?
     GROUP BY a.currency_code
     ORDER BY a.currency_code`,
    [start, end]
  );
  return rows.map((row) => ({
    currencyCode: String(row.currency_code),
    incomeCents: Number(row.income_cents ?? 0),
    expenseCents: Number(row.expense_cents ?? 0),
  }));
}

/** Топ расходов по категориям за период (по одной валюте — фильтр на уровне счетов). */
export async function getExpenseByCategory(
  db: AppDatabase,
  start: string,
  end: string,
  currencyCode: string
): Promise<CategoryExpenseSummary[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT c.id AS category_id, c.name AS category_name, c.color AS color,
      SUM(t.amount_cents) AS expense_cents
     FROM transactions t
     JOIN accounts a ON a.id = t.account_id
     JOIN categories c ON c.id = t.category_id
     WHERE t.date >= ? AND t.date <= ? AND c.type = 'expense' AND a.currency_code = ?
     GROUP BY c.id
     ORDER BY expense_cents DESC
     LIMIT 8`,
    [start, end, currencyCode]
  );
  return rows.map((row) => ({
    categoryId: String(row.category_id),
    categoryName: String(row.category_name),
    color: String(row.color),
    expenseCents: Number(row.expense_cents ?? 0),
  }));
}

/** Сумма расходов по категории в периоде (для бюджета). */
export async function sumExpenseForCategoryInRange(
  db: AppDatabase,
  categoryId: string,
  start: string,
  end: string,
  currencyCode: string
): Promise<number> {
  const row = await db.getFirstAsync<{ s: number | null }>(
    `SELECT SUM(t.amount_cents) AS s
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     JOIN accounts a ON a.id = t.account_id
     WHERE t.category_id = ? AND t.date >= ? AND t.date <= ? AND c.type = 'expense' AND a.currency_code = ?`,
    [categoryId, start, end, currencyCode]
  );
  return row?.s ?? 0;
}
