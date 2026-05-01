import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AppDatabase } from '../db/appDatabase';
import { getDatabase } from '../db/database';
import * as recurringRepo from '../repositories/recurringRepo';
import { syncAllRecurringReminders } from '../utils/notifications';

type DbContextValue = {
  db: AppDatabase | null;
  ready: boolean;
  initError: string | null;
  refreshKey: number;
  refresh: () => void;
  runRecurring: () => Promise<number>;
};

const DbContext = createContext<DbContextValue | undefined>(undefined);

export function DbProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [db, setDb] = useState<AppDatabase | null>(null);
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const d = await getDatabase();
        if (cancelled) return;
        setDb(d);
        try {
          await recurringRepo.processDueRecurring(d);
        } catch (e) {
          console.warn('processDueRecurring', e);
        }
        try {
          await syncAllRecurringReminders(d);
        } catch (e) {
          console.warn('syncAllRecurringReminders', e);
        }
        if (!cancelled) {
          setReady(true);
          setRefreshKey((k) => k + 1);
        }
      } catch (e) {
        if (!cancelled) {
          setInitError(e instanceof Error ? e.message : 'Не удалось открыть базу данных');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const runRecurring = useCallback(async () => {
    if (!db) return 0;
    const n = await recurringRepo.processDueRecurring(db);
    await syncAllRecurringReminders(db);
    refresh();
    return n;
  }, [db, refresh]);

  const value = useMemo(
    () => ({ db, ready, initError, refreshKey, refresh, runRecurring }),
    [db, ready, initError, refreshKey, refresh, runRecurring]
  );

  return <DbContext.Provider value={value}>{children}</DbContext.Provider>;
}

export function useDb(): DbContextValue {
  const ctx = useContext(DbContext);
  if (!ctx) throw new Error('useDb вне DbProvider');
  return ctx;
}
