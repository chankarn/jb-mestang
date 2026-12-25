import { useLiveQuery } from 'dexie-react-hooks';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toISODate } from '@/domain/dates';
import { availableBalance, buildLedger } from '@/domain/ledger';
import type { Category, Dataset, ISODate, LedgerEntry, Satang, Settings } from '@/domain/types';
import { db } from './db';
import { sortCategories } from './seed';

export interface AppData extends Dataset {
  today: ISODate;
  ledger: LedgerEntry[];
  balance: Satang;
  /** ไม่มีค่า = ยังไม่ผ่านขั้นตอนเริ่มใช้งาน */
  profile: Settings | undefined;
  sortedCategories: Category[];
  categoryName: (id: string) => string;
}

const Ctx = createContext<AppData | null>(null);

/** วันนี้ เปลี่ยนเองเมื่อข้ามเที่ยงคืนหรือกลับมาที่แอป */
function useToday(): ISODate {
  const [today, setToday] = useState(() => toISODate(new Date()));
  useEffect(() => {
    const check = () => setToday(toISODate(new Date()));
    const timer = setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, []);
  return today;
}

/** แยก query ต่อตาราง: แก้ตารางเดียวอ่านใหม่ตารางเดียว */
export function DataProvider({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  const today = useToday();
  const transactions = useLiveQuery(() => db.transactions.toArray());
  const recurring = useLiveQuery(() => db.recurring.toArray());
  const jobs = useLiveQuery(() => db.jobs.toArray());
  const categories = useLiveQuery(() => db.categories.toArray());
  const goals = useLiveQuery(() => db.goals.toArray());
  const goalMoves = useLiveQuery(() => db.goalMoves.toArray());
  const settings = useLiveQuery(() => db.settings.toArray());
  const taxProfiles = useLiveQuery(() => db.taxProfiles.toArray());

  const value = useMemo<AppData | null>(() => {
    if (!transactions || !recurring || !jobs || !categories || !goals || !goalMoves || !settings || !taxProfiles) return null;
    const data: Dataset = { transactions, recurring, jobs, categories, goals, goalMoves, settings, taxProfiles };
    const names = new Map(categories.map((c) => [c.id, c.name]));
    return {
      ...data,
      today,
      ledger: buildLedger(transactions, jobs),
      balance: availableBalance(data),
      profile: settings.find((s) => s.deletedAt === null),
      sortedCategories: sortCategories(categories),
      categoryName: (id) => names.get(id) ?? 'อื่นๆ',
    };
  }, [transactions, recurring, jobs, categories, goals, goalMoves, settings, taxProfiles, today]);

  return value ? <Ctx.Provider value={value}>{children}</Ctx.Provider> : fallback;
}

export function useData(): AppData {
  const data = useContext(Ctx);
  if (!data) throw new Error('useData ต้องอยู่ใน DataProvider');
  return data;
}
