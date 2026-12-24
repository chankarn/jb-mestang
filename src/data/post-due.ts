import { planOccurrences } from '@/domain/recurring';
import type { ISODate } from '@/domain/types';
import { db } from './db';

/** ลงรายการประจำที่ถึงกำหนด เรียกซ้ำหรือพร้อมกันหลายแท็บได้ (transaction เดียว + id ตายตัวต่อเดือน) */
export function postDueRecurring(today: ISODate): Promise<{ posted: number; pending: number }> {
  return db.transaction('rw', db.recurring, db.transactions, async () => {
    const rules = await db.recurring.toArray();
    const existing = await db.transactions.where('recurringId').anyOf(rules.map((r) => r.id)).primaryKeys();
    const rows = planOccurrences(rules, new Set(existing), today);
    await db.transactions.bulkAdd(rows);
    const pending = rows.filter((r) => r.status === 'pending').length;
    return { posted: rows.length - pending, pending };
  });
}
