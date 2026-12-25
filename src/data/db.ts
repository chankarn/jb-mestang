import Dexie, { type EntityTable } from 'dexie';
import { TABLES } from '@/domain/merge';
import type { Category, Dataset, Goal, GoalMove, Job, Recurring, Settings, TaxProfile, Transaction } from '@/domain/types';
import { DEFAULT_CATEGORIES } from './seed';

export const SCHEMA_VERSION = 2;

/** ค่าเฉพาะเครื่อง ไม่ถูกส่งออก */
export type LocalKey = 'deviceId' | 'firstUseAt' | 'lastExportAt' | 'reminderHiddenUntil';

class AppDB extends Dexie {
  transactions!: EntityTable<Transaction, 'id'>;
  recurring!: EntityTable<Recurring, 'id'>;
  jobs!: EntityTable<Job, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  goals!: EntityTable<Goal, 'id'>;
  goalMoves!: EntityTable<GoalMove, 'id'>;
  settings!: EntityTable<Settings, 'id'>;
  taxProfiles!: EntityTable<TaxProfile, 'id'>;
  local!: EntityTable<{ key: LocalKey; value: string | number }, 'key'>;

  constructor() {
    super('jb-mestang');
    this.version(1).stores({
      transactions: 'id, date, categoryId, recurringId',
      recurring: 'id',
      jobs: 'id, receivedDate',
      categories: 'id',
      goals: 'id',
      goalMoves: 'id, goalId',
      settings: 'id',
      local: 'key',
    });
    // 2: ข้อมูลภาษีรายปี
    this.version(SCHEMA_VERSION).stores({ taxProfiles: 'id' });
    this.on('populate', () => seedDefaults());
  }
}

export const db = new AppDB();

export async function seedDefaults() {
  await db.categories.bulkAdd(DEFAULT_CATEGORIES);
  await db.local.bulkAdd([
    { key: 'deviceId', value: crypto.randomUUID() },
    { key: 'firstUseAt', value: Date.now() },
  ]);
}

export const syncedTables = () => TABLES.map((t) => db.table(t));

export async function readAll(): Promise<Dataset> {
  const [transactions, recurring, jobs, categories, goals, goalMoves, settings, taxProfiles] = await Promise.all([
    db.transactions.toArray(), db.recurring.toArray(), db.jobs.toArray(), db.categories.toArray(),
    db.goals.toArray(), db.goalMoves.toArray(), db.settings.toArray(), db.taxProfiles.toArray(),
  ]);
  return { transactions, recurring, jobs, categories, goals, goalMoves, settings, taxProfiles };
}
