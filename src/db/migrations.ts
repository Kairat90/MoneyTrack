import type { AppDatabase } from './appDatabase';

/** Начальная схема SQLite (идемпотентные CREATE IF NOT EXISTS). */
export const INIT_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'KZT',
  initial_balance_cents INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  icon TEXT NOT NULL DEFAULT 'folder',
  color TEXT NOT NULL DEFAULT '#6B7280',
  parent_id TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES categories (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories (id)
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions (date);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions (account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions (category_id);

CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY NOT NULL,
  category_id TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  limit_cents INTEGER NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'KZT',
  created_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories (id)
);

CREATE TABLE IF NOT EXISTS exchange_rates (
  id TEXT PRIMARY KEY NOT NULL,
  from_currency TEXT NOT NULL,
  to_currency TEXT NOT NULL,
  rate REAL NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (from_currency, to_currency)
);

CREATE TABLE IF NOT EXISTS recurring_rules (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  title TEXT NOT NULL,
  interval_days INTEGER NOT NULL,
  next_run_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories (id)
);

INSERT OR IGNORE INTO settings (key, value) VALUES ('display_currency', 'KZT');
`;

const MIGRATION_KZT_DISPLAY_FLAG = '_migration_kzt_display_currency_v1';

/**
 * Старые установки получили display_currency=RUB из INSERT OR IGNORE; при смене умолчания на KZT строка не обновлялась.
 * Один раз: если в настройках ещё RUB — заменить на KZT. Флаг не даёт трогать осознанный выбор RUB после первого запуска новой версии.
 */
export async function applyKztDisplayCurrencyMigration(db: AppDatabase): Promise<void> {
  const applied = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM settings WHERE key = ?`,
    [MIGRATION_KZT_DISPLAY_FLAG]
  );
  if (applied?.value === '1') {
    return;
  }

  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM settings WHERE key = 'display_currency'`
  );
  if (row && row.value.trim().toUpperCase() === 'RUB') {
    await db.runAsync(
      `INSERT INTO settings (key, value) VALUES ('display_currency', 'KZT')
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    );
  }

  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, '1')
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [MIGRATION_KZT_DISPLAY_FLAG]
  );
}

/**
 * Подкатегории: parent_id для БД, созданных до появления колонки.
 * Индекс нельзя создавать в INIT_SQL до ALTER — у старых таблиц categories ещё нет parent_id.
 * REFERENCES в ALTER часто ломает sql.js / старый SQLite — ограничение только на уровне приложения.
 */
export async function applyCategoriesParentIdMigration(db: AppDatabase): Promise<void> {
  try {
    await db.execAsync(`ALTER TABLE categories ADD COLUMN parent_id TEXT;`);
  } catch {
    /* колонка уже есть (новая БД с parent_id в CREATE TABLE) */
  }
  try {
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories (parent_id);`);
  } catch {
    /* */
  }
}
