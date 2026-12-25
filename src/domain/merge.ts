import { isPaused } from './recurring';
import type { Category, Dataset, Kind, Recurring, Synced } from './types';

export const TABLES = ['transactions', 'recurring', 'jobs', 'categories', 'goals', 'goalMoves', 'settings', 'taxProfiles'] as const satisfies (keyof Dataset)[];

export const otherCategory = (kind: Kind) => `cat:other-${kind}`;

/** JSON ที่เรียงคีย์ทุกชั้น: ค่าเท่ากันได้ข้อความเดียวกันทั้งสองเครื่อง */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v,
  );
}

const contentOf = ({ updatedAt: _u, touched: _t, ...rest }: Synced) => canonical(rest);

export function pickWinner<T extends Synced>(a: T, b: T): T {
  if (a.touched !== b.touched) return a.touched ? a : b;
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  return canonical(b) > canonical(a) ? b : a;
}

export function normalize(data: Dataset): Dataset {
  const rules = new Map(data.recurring.map((r) => [r.id, r]));
  const transactions = data.transactions.filter((t) => {
    if (t.touched || t.recurringId === null) return true;
    const rule = rules.get(t.recurringId);
    return !rule || !isPaused(rule, t.date);
  });
  return { ...data, transactions };
}

function mergeRows<T extends Synced>(local: T[], incoming: T[]): T[] {
  const byId = new Map(local.map((r) => [r.id, r]));
  for (const row of incoming) {
    const mine = byId.get(row.id);
    byId.set(row.id, mine ? pickWinner(mine, row) : row);
  }
  return [...byId.values()];
}

/** แถวที่อ้างหมวดที่ไม่มีอยู่ ย้ายไป "อื่นๆ" */
function repairCategories(data: Dataset): Dataset {
  const ids = new Set(data.categories.map((c) => c.id));
  const fix = <T extends { categoryId: string; kind: Kind }>(row: T): T =>
    ids.has(row.categoryId) || !ids.has(otherCategory(row.kind)) ? row : { ...row, categoryId: otherCategory(row.kind) };
  return { ...data, transactions: data.transactions.map(fix), recurring: data.recurring.map(fix) };
}

function pairsBy<T extends Synced>(rows: T[], keyOf: (row: T) => string): [T, T][] {
  const first = new Map<string, T>();
  const out: [T, T][] = [];
  for (const row of rows) {
    if (row.deletedAt !== null) continue;
    const key = keyOf(row);
    const seen = first.get(key);
    if (seen) out.push([seen, row]);
    else first.set(key, row);
  }
  return out;
}

export interface ImportPlan {
  merged: Dataset;
  added: number;
  changed: { table: keyof Dataset; before: Synced; after: Synced }[];
  removed: number;
  unchanged: number;
  possibleDuplicateRules: [Recurring, Recurring][];
  duplicateCategories: [Category, Category][];
}

export function planImport(local: Dataset, incoming: Dataset): ImportPlan {
  const merged = repairCategories(
    normalize({
      transactions: mergeRows(local.transactions, incoming.transactions),
      recurring: mergeRows(local.recurring, incoming.recurring),
      jobs: mergeRows(local.jobs, incoming.jobs),
      categories: mergeRows(local.categories, incoming.categories),
      goals: mergeRows(local.goals, incoming.goals),
      goalMoves: mergeRows(local.goalMoves, incoming.goalMoves),
      settings: mergeRows(local.settings, incoming.settings),
      taxProfiles: mergeRows(local.taxProfiles, incoming.taxProfiles),
    }),
  );

  const plan: ImportPlan = {
    merged, added: 0, changed: [], removed: 0, unchanged: 0,
    possibleDuplicateRules: pairsBy(merged.recurring, (r) => `${r.kind}|${r.day}|${r.name.trim().toLowerCase()}`),
    duplicateCategories: pairsBy(merged.categories, (c) => `${c.kind}|${c.name.trim().toLowerCase()}`),
  };
  for (const table of TABLES) {
    const before = new Map<string, Synced>(local[table].filter((r) => r.deletedAt === null).map((r) => [r.id, r]));
    for (const after of merged[table] as Synced[]) {
      if (after.deletedAt !== null) continue;
      const old = before.get(after.id);
      before.delete(after.id);
      if (!old) plan.added++;
      else if (old === after || contentOf(old) === contentOf(after)) plan.unchanged++;
      else plan.changed.push({ table, before: old, after });
    }
    // ที่เหลือคือแถวที่เคยแสดงในเครื่องนี้แต่ไม่อยู่หลังรวม
    plan.removed += before.size;
  }
  return plan;
}
