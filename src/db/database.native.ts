import * as SQLite from 'expo-sqlite';
import type { AppDatabase } from './appDatabase';
import { applyCategoriesParentIdMigration, applyKztDisplayCurrencyMigration, INIT_SQL } from './migrations';
import { seedDefaultCategories } from './seed';

let dbInstance: Promise<AppDatabase> | null = null;

/**
 * Возвращает открытую БД с применённой схемой и начальными данными (iOS / Android).
 */
export function getDatabase(): Promise<AppDatabase> {
  if (!dbInstance) {
    dbInstance = openAndInit();
  }
  return dbInstance;
}

async function openAndInit(): Promise<AppDatabase> {
  const db = await SQLite.openDatabaseAsync('finmobile.db');
  await db.execAsync(INIT_SQL);
  try {
    await db.execAsync(`ALTER TABLE budgets ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'KZT';`);
  } catch {
    /* колонка уже есть */
  }
  await applyKztDisplayCurrencyMigration(db);
  await applyCategoriesParentIdMigration(db);
  await seedDefaultCategories(db);
  return db as AppDatabase;
}

export async function resetAllData(db: AppDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DELETE FROM transactions;
    DELETE FROM budgets;
    DELETE FROM recurring_rules;
    DELETE FROM exchange_rates;
    DELETE FROM accounts;
    DELETE FROM categories;
    DELETE FROM settings;
    PRAGMA foreign_keys = ON;
  `);
  await db.execAsync(INIT_SQL);
  await applyKztDisplayCurrencyMigration(db);
  await applyCategoriesParentIdMigration(db);
  await seedDefaultCategories(db);
}
