import { addDays, parseISO } from 'date-fns';
import { addMonths, daysInMonth, monthOf, toISODate } from './dates';
import type { ISODate, Month, Recurring, Transaction } from './types';

export const occurrenceId = (ruleId: string, month: Month) => `rec:${ruleId}:${month}`;

export function dueDate(day: number, month: Month): ISODate {
  return `${month}-${String(Math.min(day, daysInMonth(month))).padStart(2, '0')}`;
}

export function isPaused(rule: Recurring, date: ISODate): boolean {
  return rule.pauses.some((p) => p.from < date && (p.to === null || date < p.to));
}

export const isEnabled = (rule: Recurring) => !rule.pauses.some((p) => p.to === null);

export function planOccurrences(rules: Recurring[], existingIds: ReadonlySet<string>, today: ISODate): Transaction[] {
  const out: Transaction[] = [];
  const thisMonth = monthOf(today);
  for (const rule of rules) {
    if (rule.deletedAt !== null) continue;
    const last = rule.endMonth !== null && rule.endMonth < thisMonth ? rule.endMonth : thisMonth;
    for (let month = rule.startMonth; month <= last; month = addMonths(month, 1)) {
      const date = dueDate(rule.day, month);
      const id = occurrenceId(rule.id, month);
      if (date > today || existingIds.has(id) || isPaused(rule, date)) continue;
      out.push({
        id,
        // เวลาของกฎ ไม่ใช่เวลาที่สร้าง: เครื่องที่เปิดทีหลังต้องไม่ชนะเพียงเพราะเพิ่งสร้าง
        updatedAt: rule.updatedAt,
        touched: false,
        deletedAt: null,
        kind: rule.kind,
        amount: rule.amount,
        date,
        categoryId: rule.categoryId,
        name: rule.name,
        note: '',
        status: rule.amountMode === 'variable' ? 'pending' : 'posted',
        recurringId: rule.id,
      });
    }
  }
  return out;
}

export function upcoming(rules: Recurring[], today: ISODate, days: number): { rule: Recurring; date: ISODate }[] {
  const until = toISODate(addDays(parseISO(today), days));
  const out: { rule: Recurring; date: ISODate }[] = [];
  for (const rule of rules) {
    if (rule.deletedAt !== null) continue;
    for (let month = monthOf(today); month <= monthOf(until); month = addMonths(month, 1)) {
      const date = dueDate(rule.day, month);
      if (month < rule.startMonth || (rule.endMonth !== null && month > rule.endMonth)) continue;
      if (date > today && date <= until && !isPaused(rule, date)) out.push({ rule, date });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
