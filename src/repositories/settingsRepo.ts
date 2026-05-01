import type { AppDatabase } from '../db/appDatabase';

export async function getSetting(db: AppDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setSetting(db: AppDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}

export async function getDisplayCurrency(db: AppDatabase): Promise<string> {
  const v = await getSetting(db, 'display_currency');
  return v ?? 'KZT';
}

export async function setDisplayCurrency(db: AppDatabase, code: string): Promise<void> {
  await setSetting(db, 'display_currency', code.trim().toUpperCase());
}
