import { toISODate } from '@/domain/dates';
import { availableBalance } from '@/domain/ledger';
import type { Category, Goal, GoalMove, ISODate, Job, Recurring, Result, Satang, Settings, Synced, TaxProfile, Transaction } from '@/domain/types';
import { db, readAll, seedDefaults, syncedTables } from './db';
import { postDueRecurring } from './post-due';
import { categorySchema, goalMoveSchema, goalSchema, jobSchema, recurringSchema, settingsSchema, taxProfileSchema, transactionSchema } from './schemas';
import { PROTECTED_CATEGORIES } from './seed';

type Input<T extends Synced> = Omit<T, keyof Synced> & { id?: string };

const today = () => toISODate(new Date());

/** ตราประทับว่าคนเป็นผู้แก้ เวลาเดินหน้าเสมอแม้นาฬิกาเครื่องถูกตั้งย้อน */
const stamp = (id: string, prev: Synced | undefined): Synced => ({
  id, updatedAt: Math.max(Date.now(), (prev?.updatedAt ?? 0) + 1), touched: true, deletedAt: null,
});

const notFuture = (date: ISODate | null) => {
  if (date !== null && date > today()) throw new Error('วันที่ต้องไม่เกินวันนี้');
};

export async function saveSettings(input: Pick<Settings, 'openingBalance' | 'displayName'>): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const prev = await db.settings.get('settings');
    await db.settings.put(settingsSchema.parse({ ...input, ...stamp('settings', prev) }) as Settings);
  });
}

export async function saveTransaction(input: Input<Transaction>): Promise<string> {
  notFuture(input.date);
  const id = input.id ?? crypto.randomUUID();
  // ไม่ครอบด้วย db.transaction: Dexie จะแก้เฉพาะแถวนี้ในแคช แทนการอ่านทุกรายการใหม่ (10,000 รายการ ช้าเกิน 200 ms)
  const prev = await db.transactions.get(id);
  await db.transactions.put(transactionSchema.parse({ ...input, ...stamp(id, prev) }));
  return id;
}

export async function removeTransaction(id: string): Promise<() => Promise<void>> {
  const setDeleted = (deletedAt: number | null) =>
    db.transactions.where('id').equals(id).modify((row) => {
      Object.assign(row, stamp(id, row), { deletedAt });
    });
  await setDeleted(Date.now());
  return async () => {
    await setDeleted(null);
  };
}

export async function saveRecurring(input: Omit<Input<Recurring>, 'pauses'>): Promise<string> {
  const id = input.id ?? crypto.randomUUID();
  await db.transaction('rw', db.recurring, async () => {
    const prev = await db.recurring.get(id);
    await db.recurring.put(recurringSchema.parse({ ...input, pauses: prev?.pauses ?? [], ...stamp(id, prev) }));
  });
  await postDueRecurring(today());
  return id;
}

export async function setRecurringEnabled(id: string, enabled: boolean, day: ISODate): Promise<void> {
  await db.transaction('rw', db.recurring, async () => {
    const rule = await db.recurring.get(id);
    if (!rule) return;
    const paused = rule.pauses.some((p) => p.to === null);
    if (enabled !== paused) return;
    const pauses = enabled ? rule.pauses.map((p) => (p.to === null ? { ...p, to: day } : p)) : [...rule.pauses, { from: day, to: null }];
    await db.recurring.put({ ...rule, ...stamp(id, rule), pauses });
  });
  if (enabled) await postDueRecurring(day);
}

export async function removeRecurring(id: string, day: ISODate): Promise<void> {
  await db.transaction('rw', db.recurring, async () => {
    const rule = await db.recurring.get(id);
    if (!rule) return;
    // ปิดช่วงไว้ด้วย: รอบที่อีกเครื่องลงให้หลังวันนี้จะถูกตัดตอนรวมข้อมูล
    const pauses = rule.pauses.some((p) => p.to === null) ? rule.pauses : [...rule.pauses, { from: day, to: null }];
    await db.recurring.put({ ...rule, ...stamp(id, rule), pauses, deletedAt: Date.now() });
  });
}

export async function saveJob(input: Input<Job>): Promise<string> {
  notFuture(input.receivedDate);
  const id = input.id ?? crypto.randomUUID();
  await db.transaction('rw', db.jobs, async () => {
    const prev = await db.jobs.get(id);
    await db.jobs.put(jobSchema.parse({ ...input, ...stamp(id, prev) }));
  });
  return id;
}

export async function removeJob(id: string): Promise<void> {
  await db.jobs.where('id').equals(id).modify((row) => {
    Object.assign(row, stamp(id, row), { deletedAt: Date.now() });
  });
}

export async function saveCategory(input: Input<Category>): Promise<Result<string, 'duplicate_name' | 'protected'>> {
  const id = input.id ?? crypto.randomUUID();
  if (input.hidden && PROTECTED_CATEGORIES.has(id)) return { ok: false, error: 'protected' };
  const name = input.name.trim().toLowerCase();
  return db.transaction('rw', db.categories, async () => {
    const all = await db.categories.toArray();
    const prev = all.find((c) => c.id === id);
    const clash = all.some((c) => c.id !== id && c.deletedAt === null && c.kind === input.kind && c.name.trim().toLowerCase() === name);
    // ชื่อที่ไม่ได้แก้ผ่านได้ แม้ซ้ำอยู่ก่อนแล้วจากการรวมข้อมูล
    if (clash && prev?.name.trim().toLowerCase() !== name) return { ok: false as const, error: 'duplicate_name' as const };
    await db.categories.put(categorySchema.parse({ ...input, ...stamp(id, prev) }));
    return { ok: true as const, value: id };
  });
}

export async function saveGoal(input: Input<Goal>): Promise<string> {
  const id = input.id ?? crypto.randomUUID();
  await db.transaction('rw', db.goals, async () => {
    const prev = await db.goals.get(id);
    await db.goals.put(goalSchema.parse({ ...input, ...stamp(id, prev) }));
  });
  return id;
}

export async function removeGoal(id: string): Promise<void> {
  await db.goals.where('id').equals(id).modify((row) => {
    Object.assign(row, stamp(id, row), { deletedAt: Date.now() });
  });
}

export async function moveGoalMoney(goalId: string, amount: Satang, date: ISODate): Promise<Result<string, 'insufficient_balance' | 'insufficient_saved'>> {
  notFuture(date);
  return db.transaction('rw', syncedTables(), async () => {
    const data = await readAll();
    if (amount > 0 && amount > availableBalance(data)) return { ok: false as const, error: 'insufficient_balance' as const };
    const saved = data.goalMoves.reduce((a, m) => (m.goalId === goalId && m.deletedAt === null ? a + m.amount : a), 0);
    if (amount < 0 && -amount > saved) return { ok: false as const, error: 'insufficient_saved' as const };
    const row: GoalMove = goalMoveSchema.parse({ goalId, amount, date, ...stamp(crypto.randomUUID(), undefined) });
    await db.goalMoves.add(row);
    return { ok: true as const, value: row.id };
  });
}

export async function saveTaxProfile(input: Omit<TaxProfile, keyof Synced>): Promise<void> {
  const id = `tax:${input.year}`;
  await db.transaction('rw', db.taxProfiles, async () => {
    const prev = await db.taxProfiles.get(id);
    await db.taxProfiles.put(taxProfileSchema.parse({ ...input, ...stamp(id, prev) }));
  });
}

export async function wipeAll(): Promise<void> {
  await db.transaction('rw', [...syncedTables(), db.local], async () => {
    await Promise.all([...syncedTables(), db.local].map((t) => t.clear()));
    await seedDefaults();
  });
}
