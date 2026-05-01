/**
 * Минимальный контракт БД для репозиториев.
 * Native: expo-sqlite; Web: sql.js (без нативного ExpoSQLite).
 */
export interface AppDatabase {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: unknown[]): Promise<unknown>;
  getAllAsync<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  getFirstAsync<T extends Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
}
