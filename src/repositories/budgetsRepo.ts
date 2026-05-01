import type { AppDatabase } from '../db/appDatabase';
import * as Crypto from 'expo-crypto';
import type { Budget } from '../types/models';
import * as transactionsRepo from './transactionsRepo';

function mapBudget(row: Record<string, unknown>): Budget {
  return {
    id: String(row.id),
    categoryId: String(row.category_id),
    periodStart: String(row.period_start),
    periodEnd: String(row.period_end),
    limitCents: Number(row.limit_cents),
    currencyCode: String(row.currency_code ?? 'KZT'),
    createdAt: String(row.created_at),
  };
}

export async function listBudgets(db: AppDatabase): Promise<Budget[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM budgets ORDER BY period_start DESC, created_at DESC'
  );
  return rows.map(mapBudget);
}

export async function getBudget(db: AppDatabase, id: string): Promise<Budget | null> {
  const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM budgets WHERE id = ?', [id]);
  return row ? mapBudget(row) : null;
}

export async function createBudget(
  db: AppDatabase,
  input: { categoryId: string; periodStart: string; periodEnd: string; limitCents: number; currencyCode: string }
): Promise<Budget> {
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO budgets (id, category_id, period_start, period_end, limit_cents, currency_code, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.categoryId, input.periodStart, input.periodEnd, input.limitCents, input.currencyCode, now]
  );
  const b = await getBudget(db, id);
  if (!b) throw new Error('Budget not found after insert');
  return b;
}

export async function updateBudget(
  db: AppDatabase,
  id: string,
  input: { categoryId: string; periodStart: string; periodEnd: string; limitCents: number; currencyCode: string }
): Promise<void> {
  await db.runAsync(
    `UPDATE budgets SET category_id = ?, period_start = ?, period_end = ?, limit_cents = ?, currency_code = ? WHERE id = ?`,
    [input.categoryId, input.periodStart, input.periodEnd, input.limitCents, input.currencyCode, id]
  );
}

export async function deleteBudget(db: AppDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
}

export interface BudgetProgress {
  budget: Budget;
  spentCents: number;
  categoryName: string;
  color: string;
}

export async function listBudgetsWithProgress(db: AppDatabase): Promise<BudgetProgress[]> {
  const budgets = await listBudgets(db);
  const result: BudgetProgress[] = [];
  for (const b of budgets) {
    const spent = await transactionsRepo.sumExpenseForCategoryInRange(
      db,
      b.categoryId,
      b.periodStart,
      b.periodEnd,
      b.currencyCode
    );
    const cat = await db.getFirstAsync<Record<string, unknown>>('SELECT name, color FROM categories WHERE id = ?', [
      b.categoryId,
    ]);
    result.push({
      budget: b,
      spentCents: spent,
      categoryName: cat ? String(cat.name) : '—',
      color: cat ? String(cat.color) : '#64748b',
    });
  }
  return result;
}
