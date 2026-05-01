/**
 * Веб: SQLite через sql.js. Файл sql.js не импортируем из node_modules — Metro+Hermes ломает WASM-glue (y is not a function).
 * Подгружаем тот же dist/sql-wasm.js с CDN и выполняем в изолированном module.exports.
 */
import type { AppDatabase } from './appDatabase';
import { applyCategoriesParentIdMigration, applyKztDisplayCurrencyMigration, INIT_SQL } from './migrations';
import { seedDefaultCategories } from './seed';

const STORAGE_KEY = 'finmobile_sqljs_v1';
/** Должен совпадать с загружаемым wasm на unpkg (см. locateFile). */
const SQLJS_CDN_VERSION = '1.14.1';

const GLOBAL_INIT = '__finmobile_initSqlJs';

type InitSqlJs = (moduleConfig?: { locateFile?: (file: string) => string }) => Promise<SqlJsStatic>;

interface SqlJsStatic {
  Database: new (data?: Uint8Array) => SqlJsDatabase;
}

interface SqlJsDatabase {
  exec(sql: string): void;
  run(sql: string, params?: (string | number | null)[]): void;
  prepare(sql: string): SqlJsStatement;
  export(): Uint8Array;
}

interface SqlJsStatement {
  bind(params?: (string | number | null)[]): void;
  step(): boolean;
  getAsObject(): Record<string, unknown>;
  free(): void;
}

let dbInstance: Promise<AppDatabase> | null = null;

export function getDatabase(): Promise<AppDatabase> {
  if (!dbInstance) {
    dbInstance = openAndInit();
  }
  return dbInstance;
}

async function getInitSqlJsFromCdn(): Promise<InitSqlJs> {
  const g = globalThis as unknown as Record<string, InitSqlJs | undefined>;
  if (typeof g[GLOBAL_INIT] === 'function') {
    return g[GLOBAL_INIT]!;
  }

  const url = `https://unpkg.com/sql.js@${SQLJS_CDN_VERSION}/dist/sql-wasm.js`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Не удалось загрузить sql.js (${res.status}). Проверьте сеть и блокировщики.`);
  }
  const code = await res.text();

  const exports: Record<string, unknown> = {};
  const module: { exports: InitSqlJs | Record<string, unknown> } = { exports };
  const run = new Function('module', 'exports', code) as (m: typeof module, e: typeof exports) => void;
  run(module, exports);

  const init = module.exports as InitSqlJs;
  if (typeof init !== 'function') {
    throw new Error('sql.js: после загрузки initSqlJs не функция');
  }
  g[GLOBAL_INIT] = init;
  return init;
}

function u8ToB64(u8: Uint8Array): string {
  let s = '';
  for (let i = 0; i < u8.length; i++) {
    s += String.fromCharCode(u8[i]!);
  }
  return btoa(s);
}

function b64ToU8(b64: string): Uint8Array {
  const s = atob(b64);
  const u8 = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    u8[i] = s.charCodeAt(i);
  }
  return u8;
}

class WebSqlDatabase implements AppDatabase {
  constructor(private readonly db: SqlJsDatabase) {}

  private persist(): void {
    try {
      const data = this.db.export();
      localStorage.setItem(STORAGE_KEY, u8ToB64(data));
    } catch {
      /* квота, приватный режим */
    }
  }

  async execAsync(sql: string): Promise<void> {
    this.db.exec(sql);
    this.persist();
  }

  async runAsync(sql: string, params?: unknown[]): Promise<void> {
    if (params && params.length > 0) {
      this.db.run(sql, params as (string | number | null)[]);
    } else {
      this.db.run(sql);
    }
    this.persist();
  }

  async getAllAsync<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    try {
      if (params && params.length > 0) {
        stmt.bind(params as (string | number | null)[]);
      }
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  async getFirstAsync<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null> {
    const stmt = this.db.prepare(sql);
    try {
      if (params && params.length > 0) {
        stmt.bind(params as (string | number | null)[]);
      }
      if (!stmt.step()) {
        return null;
      }
      return stmt.getAsObject() as T;
    } finally {
      stmt.free();
    }
  }
}

async function openAndInit(): Promise<AppDatabase> {
  const initSqlJs = await getInitSqlJsFromCdn();
  const SQL = await initSqlJs({
    locateFile: (file) => `https://unpkg.com/sql.js@${SQLJS_CDN_VERSION}/dist/${file}`,
  });

  let raw: SqlJsDatabase;
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
  if (saved) {
    try {
      raw = new SQL.Database(b64ToU8(saved));
    } catch {
      raw = new SQL.Database();
    }
  } else {
    raw = new SQL.Database();
  }

  const wrap = new WebSqlDatabase(raw);
  await wrap.execAsync(INIT_SQL);
  try {
    await wrap.execAsync(`ALTER TABLE budgets ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'KZT';`);
  } catch {
    /* колонка уже есть */
  }
  await applyKztDisplayCurrencyMigration(wrap);
  await applyCategoriesParentIdMigration(wrap);
  await seedDefaultCategories(wrap);
  return wrap;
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
