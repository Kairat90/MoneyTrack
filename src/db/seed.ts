import * as Crypto from 'expo-crypto';
import type { AppDatabase } from './appDatabase';

/** Начальные категории, если таблица пуста. */
export async function seedDefaultCategories(db: AppDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM categories');
  if (row && row.c > 0) return;

  const now = new Date().toISOString();
  const defaults: { name: string; type: 'income' | 'expense'; icon: string; color: string }[] = [
    { name: 'Продукты', type: 'expense', icon: 'cart', color: '#f97316' },
    { name: 'Транспорт', type: 'expense', icon: 'car', color: '#3b82f6' },
    { name: 'Жильё', type: 'expense', icon: 'home', color: '#8b5cf6' },
    { name: 'Развлечения', type: 'expense', icon: 'film', color: '#ec4899' },
    { name: 'Здоровье', type: 'expense', icon: 'medical', color: '#10b981' },
    { name: 'Прочее (расход)', type: 'expense', icon: 'ellipsis-horizontal', color: '#64748b' },
    { name: 'Зарплата', type: 'income', icon: 'cash', color: '#22c55e' },
    { name: 'Фриланс', type: 'income', icon: 'laptop', color: '#14b8a6' },
    { name: 'Подарок', type: 'income', icon: 'gift', color: '#eab308' },
    { name: 'Прочее (доход)', type: 'income', icon: 'add-circle', color: '#64748b' },
  ];

  for (const d of defaults) {
    const id = Crypto.randomUUID();
    await db.runAsync(
      `INSERT INTO categories (id, name, type, icon, color, parent_id, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?)`,
      [id, d.name, d.type, d.icon, d.color, now]
    );
  }
}
