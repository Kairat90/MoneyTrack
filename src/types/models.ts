/** Тип категории: доход или расход. */
export type CategoryType = 'income' | 'expense';

/** Счёт / кошелёк. */
export interface Account {
  id: string;
  name: string;
  currencyCode: string;
  initialBalanceCents: number;
  sortOrder: number;
  createdAt: string;
}

/** Категория операции (иерархия: parentId у подкатегории). */
export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  parentId: string | null;
  createdAt: string;
}

/** Транзакция. */
export interface Transaction {
  id: string;
  accountId: string;
  categoryId: string;
  amountCents: number;
  note: string;
  date: string;
  createdAt: string;
}

/** Транзакция с подставленными именами для списков. */
export interface TransactionWithLabels extends Transaction {
  accountName: string;
  categoryName: string;
  categoryType: CategoryType;
  categoryIcon: string;
  categoryColor: string;
  currencyCode: string;
}

/** Бюджет по категории за период. */
export interface Budget {
  id: string;
  categoryId: string;
  periodStart: string;
  periodEnd: string;
  limitCents: number;
  currencyCode: string;
  createdAt: string;
}

/** Курс валюты (ручной ввод). */
export interface ExchangeRate {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  updatedAt: string;
}

/** Правило повторяющейся операции. */
export interface RecurringRule {
  id: string;
  accountId: string;
  categoryId: string;
  amountCents: number;
  title: string;
  intervalDays: number;
  nextRunDate: string;
  note: string;
  createdAt: string;
}

/** Агрегаты за период по одной валюте. */
export interface PeriodTotals {
  currencyCode: string;
  incomeCents: number;
  expenseCents: number;
}

/** Расход по категории для диаграммы. */
export interface CategoryExpenseSummary {
  categoryId: string;
  categoryName: string;
  color: string;
  expenseCents: number;
}
