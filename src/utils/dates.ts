import {
  addDays,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  subMonths,
  addMonths,
} from 'date-fns';
import { ru } from 'date-fns/locale/ru';

export function toISODate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

export function parseISODate(s: string): Date {
  return parseISO(s);
}

export function monthRange(year: number, monthIndex0: number): { start: string; end: string } {
  const start = startOfMonth(new Date(year, monthIndex0, 1));
  const end = endOfMonth(start);
  return { start: toISODate(start), end: toISODate(end) };
}

export function formatMonthTitle(year: number, monthIndex0: number): string {
  return format(new Date(year, monthIndex0, 1), 'LLLL yyyy', { locale: ru });
}

export function prevMonth(year: number, monthIndex0: number): [number, number] {
  const d = subMonths(new Date(year, monthIndex0, 1), 1);
  return [d.getFullYear(), d.getMonth()];
}

export function nextMonth(year: number, monthIndex0: number): [number, number] {
  const d = addMonths(new Date(year, monthIndex0, 1), 1);
  return [d.getFullYear(), d.getMonth()];
}

export function addDaysISO(iso: string, days: number): string {
  return toISODate(addDays(parseISO(iso), days));
}
