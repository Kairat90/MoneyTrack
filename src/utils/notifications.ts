import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppDatabase } from '../db/appDatabase';
import * as recurringRepo from '../repositories/recurringRepo';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function recurringNotificationId(ruleId: string): string {
  return `recurring-${ruleId}`;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
    return true;
  }
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function setupAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('recurring', {
      name: 'Повторяющиеся операции',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

/** Планирует локальное уведомление на дату следующего запуска (09:00 локальное время). */
export async function scheduleRecurringReminder(ruleId: string, title: string, nextRunDateISO: string): Promise<void> {
  if (Platform.OS === 'web') return;
  await setupAndroidChannel();
  const ok = await ensureNotificationPermission();
  if (!ok) return;

  const existingId = recurringNotificationId(ruleId);
  try {
    await Notifications.cancelScheduledNotificationAsync(existingId);
  } catch {
    /* ignore */
  }

  const when = new Date(`${nextRunDateISO}T09:00:00`);
  if (when.getTime() <= Date.now()) return;

  await Notifications.scheduleNotificationAsync({
    identifier: existingId,
    content: {
      title: 'Напоминание: повторяющаяся операция',
      body: title,
    },
    trigger: when,
  });
}

export async function cancelRecurringReminder(ruleId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(recurringNotificationId(ruleId));
  } catch {
    /* ignore */
  }
}

/** Обновляет расписание напоминаний по всем правилам (после обработки дат). */
export async function syncAllRecurringReminders(db: AppDatabase): Promise<void> {
  if (Platform.OS === 'web') return;
  const rules = await recurringRepo.listRecurring(db);
  for (const r of rules) {
    await scheduleRecurringReminder(r.id, r.title, r.nextRunDate);
  }
}
