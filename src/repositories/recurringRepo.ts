import type { AppDatabase } from '../db/appDatabase';
import * as Crypto from 'expo-crypto';
import type { RecurringRule } from '../types/models';
import { addDaysISO, toISODate } from '../utils/dates';
import * as transactionsRepo from './transactionsRepo';

function mapRule(row: Record<string, unknown>): RecurringRule {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    categoryId: String(row.category_id),
    amountCents: Number(row.amount_cents),
    title: String(row.title),
    intervalDays: Number(row.interval_days),
    nextRunDate: String(row.next_run_date),
    note: String(row.note ?? ''),
    createdAt: String(row.created_at),
  };
}

export async function listRecurring(db: AppDatabase): Promise<RecurringRule[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM recurring_rules ORDER BY next_run_date ASC'
  );
  return rows.map(mapRule);
}

export async function getRecurring(db: AppDatabase, id: string): Promise<RecurringRule | null> {
  const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM recurring_rules WHERE id = ?', [id]);
  return row ? mapRule(row) : null;
}

export async function createRecurring(
  db: AppDatabase,
  input: {
    accountId: string;
    categoryId: string;
    amountCents: number;
    title: string;
    intervalDays: number;
    nextRunDate: string;
    note: string;
  }
): Promise<RecurringRule> {
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO recurring_rules (id, account_id, category_id, amount_cents, title, interval_days, next_run_date, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.accountId,
      input.categoryId,
      input.amountCents,
      input.title.trim(),
      input.intervalDays,
      input.nextRunDate,
      input.note.trim(),
      now,
    ]
  );
  const r = await getRecurring(db, id);
  if (!r) throw new Error('Recurring not found after insert');
  return r;
}

export async function updateRecurring(
  db: AppDatabase,
  id: string,
  input: {
    accountId: string;
    categoryId: string;
    amountCents: number;
    title: string;
    intervalDays: number;
    nextRunDate: string;
    note: string;
  }
): Promise<void> {
  await db.runAsync(
    `UPDATE recurring_rules SET account_id = ?, category_id = ?, amount_cents = ?, title = ?, interval_days = ?, next_run_date = ?, note = ? WHERE id = ?`,
    [
      input.accountId,
      input.categoryId,
      input.amountCents,
      input.title.trim(),
      input.intervalDays,
      input.nextRunDate,
      input.note.trim(),
      id,
    ]
  );
}

export async function deleteRecurring(db: AppDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM recurring_rules WHERE id = ?', [id]);
}

/**
 * Создаёт операции по всем правилам с датой следующего запуска не позже сегодня.
 * Продвигает next_run_date на ближайшую будущую дату.
 */
export async function processDueRecurring(db: AppDatabase): Promise<number> {
  const today = toISODate(new Date());
  const rules = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM recurring_rules WHERE next_run_date <= ?',
    [today]
  );
  let created = 0;
  for (const raw of rules) {
    const rule = mapRule(raw);
    let runDate = rule.nextRunDate;
    while (runDate <= today) {
      await transactionsRepo.createTransaction(db, {
        accountId: rule.accountId,
        categoryId: rule.categoryId,
        amountCents: rule.amountCents,
        note: rule.note || rule.title,
        date: runDate,
      });
      created += 1;
      runDate = addDaysISO(runDate, rule.intervalDays);
    }
    await db.runAsync('UPDATE recurring_rules SET next_run_date = ? WHERE id = ?', [runDate, rule.id]);
  }
  return created;
}
