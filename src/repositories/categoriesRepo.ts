import type { AppDatabase } from '../db/appDatabase';
import * as Crypto from 'expo-crypto';
import type { Category, CategoryType } from '../types/models';

function mapCategory(row: Record<string, unknown>): Category {
  const pid = row.parent_id;
  return {
    id: String(row.id),
    name: String(row.name),
    type: row.type as CategoryType,
    icon: String(row.icon),
    color: String(row.color),
    parentId: pid != null && String(pid) !== '' ? String(pid) : null,
    createdAt: String(row.created_at),
  };
}

/** Сортировка: корни по имени, затем поддеревья в глубину (DFS). */
export function sortCategoriesTree(flat: Category[]): Category[] {
  const byParent = new Map<string | null, Category[]>();
  for (const c of flat) {
    const p = c.parentId ?? null;
    if (!byParent.has(p)) {
      byParent.set(p, []);
    }
    byParent.get(p)!.push(c);
  }
  for (const [, arr] of byParent) {
    arr.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }
  const out: Category[] = [];
  function walk(parentId: string | null) {
    const ch = byParent.get(parentId) ?? [];
    for (const c of ch) {
      out.push(c);
      walk(c.id);
    }
  }
  walk(null);
  return out;
}

/** Цепочка «Родитель › … › Имя» по плоскому списку (без запросов к БД). */
export function categoryPathLabel(all: Category[], id: string): string {
  const map = new Map(all.map((c) => [c.id, c]));
  const parts: string[] = [];
  let cur: string | null = id;
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const c = map.get(cur);
    if (!c) {
      break;
    }
    parts.unshift(c.name);
    cur = c.parentId;
  }
  return parts.join(' › ');
}

export async function listCategories(db: AppDatabase, type?: CategoryType): Promise<Category[]> {
  let rows: Record<string, unknown>[];
  if (type) {
    rows = await db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM categories WHERE type = ?',
      [type]
    );
  } else {
    rows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM categories');
  }
  const mapped = rows.map(mapCategory);
  const byType = (a: Category, b: Category) => {
    if (a.type !== b.type) {
      return a.type === 'expense' ? -1 : 1;
    }
    return 0;
  };
  if (!type) {
    mapped.sort(byType);
    const expense = sortCategoriesTree(mapped.filter((c) => c.type === 'expense'));
    const income = sortCategoriesTree(mapped.filter((c) => c.type === 'income'));
    return [...expense, ...income];
  }
  return sortCategoriesTree(mapped);
}

export async function getCategory(db: AppDatabase, id: string): Promise<Category | null> {
  const row = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM categories WHERE id = ?', [id]);
  return row ? mapCategory(row) : null;
}

async function assertValidParentAssignment(
  db: AppDatabase,
  categoryId: string | null,
  newParentId: string | null,
  type: CategoryType
): Promise<void> {
  if (!newParentId) {
    return;
  }
  const parent = await getCategory(db, newParentId);
  if (!parent) {
    throw new Error('Родительская категория не найдена');
  }
  if (parent.type !== type) {
    throw new Error('Тип родителя должен совпадать с типом категории');
  }
  let cur: string | null = newParentId;
  const seen = new Set<string>();
  while (cur) {
    if (categoryId && cur === categoryId) {
      throw new Error('Нельзя выбрать подкатегорию в качестве родителя');
    }
    if (seen.has(cur)) {
      break;
    }
    seen.add(cur);
    const c = await getCategory(db, cur);
    cur = c?.parentId ?? null;
  }
}

export async function createCategory(
  db: AppDatabase,
  input: { name: string; type: CategoryType; icon: string; color: string; parentId?: string | null }
): Promise<Category> {
  const parentId = input.parentId?.trim() ? input.parentId.trim() : null;
  await assertValidParentAssignment(db, null, parentId, input.type);
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO categories (id, name, type, icon, color, parent_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.name.trim(), input.type, input.icon, input.color, parentId, now]
  );
  const c = await getCategory(db, id);
  if (!c) {
    throw new Error('Category not found after insert');
  }
  return c;
}

export async function updateCategory(
  db: AppDatabase,
  id: string,
  input: { name: string; type: CategoryType; icon: string; color: string; parentId?: string | null }
): Promise<void> {
  const parentId = input.parentId !== undefined ? (input.parentId?.trim() ? input.parentId.trim() : null) : undefined;
  const cur = await getCategory(db, id);
  if (!cur) {
    throw new Error('Категория не найдена');
  }
  const nextParent = parentId !== undefined ? parentId : cur.parentId;
  const nextType = input.type;
  await assertValidParentAssignment(db, id, nextParent, nextType);
  await db.runAsync(`UPDATE categories SET name = ?, type = ?, icon = ?, color = ?, parent_id = ? WHERE id = ?`, [
    input.name.trim(),
    input.type,
    input.icon,
    input.color,
    nextParent,
    id,
  ]);
}

export async function countTransactionsForCategory(db: AppDatabase, categoryId: string): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) AS c FROM transactions WHERE category_id = ?',
    [categoryId]
  );
  return row?.c ?? 0;
}

export async function countChildCategories(db: AppDatabase, parentId: string): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) AS c FROM categories WHERE parent_id = ?',
    [parentId]
  );
  return row?.c ?? 0;
}

export async function deleteCategory(db: AppDatabase, id: string): Promise<void> {
  const children = await countChildCategories(db, id);
  if (children > 0) {
    throw new Error('Сначала удалите или перенесите подкатегории');
  }
  const n = await countTransactionsForCategory(db, id);
  if (n > 0) {
    throw new Error('Нельзя удалить категорию с операциями');
  }
  const b = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM budgets WHERE category_id = ?', [id]);
  if (b && b.c > 0) {
    throw new Error('Сначала удалите бюджеты по этой категории');
  }
  const r = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) AS c FROM recurring_rules WHERE category_id = ?', [
    id,
  ]);
  if (r && r.c > 0) {
    throw new Error('Сначала удалите повторяющиеся операции с этой категорией');
  }
  await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
}

/** Кандидаты в родители: тот же тип, без себя и без потомков (при редактировании). */
export async function listEligibleParents(
  db: AppDatabase,
  type: CategoryType,
  editingId: string | null
): Promise<Category[]> {
  const all = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM categories WHERE type = ?', [type]);
  const flat = all.map(mapCategory);
  const exclude = new Set<string>();
  if (editingId) {
    exclude.add(editingId);
    async function collectDescendants(pid: string) {
      const rows = await db.getAllAsync<{ id: string }>('SELECT id FROM categories WHERE parent_id = ?', [pid]);
      for (const r of rows) {
        exclude.add(r.id);
        await collectDescendants(r.id);
      }
    }
    await collectDescendants(editingId);
  }
  return sortCategoriesTree(flat.filter((c) => !exclude.has(c.id)));
}
