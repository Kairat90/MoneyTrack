import type { AppDatabase } from '../db/appDatabase';
import * as Crypto from 'expo-crypto';
import type { Account } from '../types/models';

function mapAccount(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    name: String(row.name),
    currencyCode: String(row.currency_code),
    initialBalanceCents: Number(row.initial_balance_cents),
    sortOrder: Number(row.sort_order),
    createdAt: String(row.created_at),
  };
}

export async function listAccounts(db: AppDatabase): Promise<Account[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM accounts ORDER BY sort_order ASC, created_at ASC'
  );
  return rows.map(mapAccount);
}

export async function getAccount(db: AppDatabase, id: string): Promise<Account | null> {
  const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM accounts WHERE id = ?', [id]);
  return row ? mapAccount(row) : null;
}

export async function createAccount(
  db: AppDatabase,
  input: { name: string; currencyCode: string; initialBalanceCents: number }
): Promise<Account> {
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  const maxRow = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(sort_order) AS m FROM accounts');
  const sortOrder = (maxRow?.m ?? -1) + 1;
  await db.runAsync(
    `INSERT INTO accounts (id, name, currency_code, initial_balance_cents, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, input.name.trim(), input.currencyCode.trim().toUpperCase(), input.initialBalanceCents, sortOrder, now]
  );
  const a = await getAccount(db, id);
  if (!a) throw new Error('Account not found after insert');
  return a;
}

export async function updateAccount(
  db: AppDatabase,
  id: string,
  input: { name: string; currencyCode: string; initialBalanceCents: number }
): Promise<void> {
  await db.runAsync(
    `UPDATE accounts SET name = ?, currency_code = ?, initial_balance_cents = ? WHERE id = ?`,
    [input.name.trim(), input.currencyCode.trim().toUpperCase(), input.initialBalanceCents, id]
  );
}

export async function deleteAccount(db: AppDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
}

/** Текущий баланс счёта: начальный + сумма транзакций с учётом типа категории. */
export async function getAccountBalanceCents(db: AppDatabase, accountId: string): Promise<number> {
  const acc = await getAccount(db, accountId);
  if (!acc) return 0;
  const row = await db.getFirstAsync<{ s: number | null }>(
    `SELECT COALESCE(SUM(
      CASE WHEN c.type = 'income' THEN t.amount_cents ELSE -t.amount_cents END
    ), 0) AS s
    FROM transactions t
    JOIN categories c ON c.id = t.category_id
    WHERE t.account_id = ?`,
    [accountId]
  );
  return acc.initialBalanceCents + (row?.s ?? 0);
}
