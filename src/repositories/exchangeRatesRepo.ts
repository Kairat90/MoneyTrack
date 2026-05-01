import type { AppDatabase } from '../db/appDatabase';
import * as Crypto from 'expo-crypto';
import type { ExchangeRate } from '../types/models';

function mapRate(row: Record<string, unknown>): ExchangeRate {
  return {
    id: String(row.id),
    fromCurrency: String(row.from_currency),
    toCurrency: String(row.to_currency),
    rate: Number(row.rate),
    updatedAt: String(row.updated_at),
  };
}

export async function listRates(db: AppDatabase): Promise<ExchangeRate[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM exchange_rates ORDER BY from_currency, to_currency'
  );
  return rows.map(mapRate);
}

/** Курс from → to. Если прямой пары нет, возвращает null. */
export async function getDirectRate(db: AppDatabase, from: string, to: string): Promise<number | null> {
  if (from === to) return 1;
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT rate FROM exchange_rates WHERE from_currency = ? AND to_currency = ?',
    [from, to]
  );
  if (row) return Number(row.rate);
  return null;
}

export async function upsertRate(db: AppDatabase, fromCurrency: string, toCurrency: string, rate: number): Promise<void> {
  const f = fromCurrency.trim().toUpperCase();
  const t = toCurrency.trim().toUpperCase();
  if (f === t) return;
  const now = new Date().toISOString();
  const existing = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM exchange_rates WHERE from_currency = ? AND to_currency = ?',
    [f, t]
  );
  if (existing) {
    await db.runAsync('UPDATE exchange_rates SET rate = ?, updated_at = ? WHERE id = ?', [rate, now, existing.id]);
    return;
  }
  const id = Crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO exchange_rates (id, from_currency, to_currency, rate, updated_at) VALUES (?, ?, ?, ?, ?)`,
    [id, f, t, rate, now]
  );
}

export async function deleteRate(db: AppDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM exchange_rates WHERE id = ?', [id]);
}
