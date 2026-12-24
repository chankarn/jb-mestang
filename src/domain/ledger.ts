import { addMonths, monthOf } from './dates';
import { netOf } from './jobs';
import type { Category, Dataset, Job, LedgerEntry, Month, Satang, Transaction } from './types';

export const FREELANCE_CATEGORY = 'cat:freelance';

export function buildLedger(transactions: Transaction[], jobs: Job[]): LedgerEntry[] {
  const out: LedgerEntry[] = [];
  for (const t of transactions) {
    if (t.deletedAt !== null || t.status !== 'posted') continue;
    out.push({
      id: t.id, kind: t.kind, amount: t.amount, date: t.date, categoryId: t.categoryId, name: t.name,
      source: t.recurringId ? 'recurring' : 'manual', jobId: null,
    });
  }
  for (const j of jobs) {
    if (j.deletedAt !== null || j.receivedDate === null) continue;
    out.push({
      id: `job:${j.id}`, kind: 'income', amount: netOf(j), date: j.receivedDate, categoryId: FREELANCE_CATEGORY, name: j.name,
      source: 'job', jobId: j.id,
    });
  }
  return out.sort((a, b) => (a.date === b.date ? (a.id < b.id ? -1 : 1) : a.date < b.date ? 1 : -1));
}

/** ยอดเงินในเป้าที่ยังไม่ถูกลบ */
export function savedInGoals(data: Pick<Dataset, 'goals' | 'goalMoves'>): Satang {
  const alive = new Set(data.goals.filter((g) => g.deletedAt === null).map((g) => g.id));
  return data.goalMoves.reduce((a, m) => (m.deletedAt === null && alive.has(m.goalId) ? a + m.amount : a), 0);
}

export function availableBalance(data: Dataset): Satang {
  const opening = data.settings.find((s) => s.deletedAt === null)?.openingBalance ?? 0;
  const flow = buildLedger(data.transactions, data.jobs).reduce((a, e) => a + (e.kind === 'income' ? e.amount : -e.amount), 0);
  return opening + flow - savedInGoals(data);
}

export function monthSummary(ledger: LedgerEntry[], month: Month) {
  let income = 0;
  let expense = 0;
  for (const e of ledger) {
    if (monthOf(e.date) !== month) continue;
    if (e.kind === 'income') income += e.amount;
    else expense += e.amount;
  }
  return { income, expense, net: income - expense };
}

export function monthlySeries(ledger: LedgerEntry[], endMonth: Month, count: number) {
  const rows = Array.from({ length: count }, (_, i) => ({ month: addMonths(endMonth, i - count + 1), income: 0, expense: 0 }));
  const byMonth = new Map(rows.map((r) => [r.month, r]));
  for (const e of ledger) {
    const row = byMonth.get(monthOf(e.date));
    if (row) row[e.kind] += e.amount;
  }
  return rows;
}

export function expenseByCategory(ledger: LedgerEntry[], month: Month): { categoryId: string; amount: Satang }[] {
  const sums = new Map<string, Satang>();
  for (const e of ledger) if (e.kind === 'expense' && monthOf(e.date) === month) sums.set(e.categoryId, (sums.get(e.categoryId) ?? 0) + e.amount);
  return [...sums].map(([categoryId, amount]) => ({ categoryId, amount })).sort((a, b) => b.amount - a.amount);
}

export type BudgetLevel = 'ok' | 'near' | 'over';

export function budgetStatus(ledger: LedgerEntry[], categories: Category[], month: Month) {
  const spentBy = new Map(expenseByCategory(ledger, month).map((x) => [x.categoryId, x.amount]));
  return categories.flatMap((c) => {
    if (c.deletedAt !== null || c.kind !== 'expense' || c.monthlyBudget === null) return [];
    const spent = spentBy.get(c.id) ?? 0;
    const level: BudgetLevel = spent > c.monthlyBudget ? 'over' : spent * 100 >= c.monthlyBudget * 80 ? 'near' : 'ok';
    return [{ categoryId: c.id, spent, budget: c.monthlyBudget, level }];
  });
}
