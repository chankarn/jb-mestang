import { z } from 'zod';
import { MAX_SATANG } from '@/lib/money';

/** ตรวจทั้งตอนบันทึกและตอนอ่านไฟล์สำรอง */
const isRealDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isRealDate);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const money = z.number().int().min(1).max(MAX_SATANG);
const kind = z.enum(['income', 'expense']);
const id = z.string().min(1).max(200);
const synced = { id, updatedAt: z.number().int().min(0), touched: z.boolean(), deletedAt: z.number().int().nullable() };

export const transactionSchema = z.object({
  ...synced, kind, amount: money, date, categoryId: id, name: z.string().max(100), note: z.string().max(500),
  status: z.enum(['posted', 'pending']), recurringId: id.nullable(),
});

export const recurringSchema = z
  .object({
    ...synced, name: z.string().trim().min(1).max(100), kind, amount: money, categoryId: id, day: z.number().int().min(1).max(31),
    startMonth: month, endMonth: month.nullable(), amountMode: z.enum(['fixed', 'variable']),
    pauses: z.array(z.object({ from: date, to: date.nullable() })),
  })
  .refine((r) => r.endMonth === null || r.endMonth >= r.startMonth, { path: ['endMonth'] });

export const jobSchema = z
  .object({
    ...synced, name: z.string().trim().min(1).max(100), gross: money,
    workStatus: z.enum(['waiting', 'waiting_script', 'waiting_script_feedback', 'waiting_feedback', 'waiting_post', 'done', 'cancelled']),
    receivedDate: date.nullable(), expectedDate: date.nullable(), withheld: z.number().int().min(0),
    withholdingRateBp: z.number().int().min(0).max(10_000).nullable(), certificateReceived: z.boolean(), note: z.string().max(500),
  })
  .refine((j) => j.withheld < j.gross, { path: ['withheld'] });

export const categorySchema = z.object({
  ...synced, name: z.string().trim().min(1).max(40), kind, monthlyBudget: money.nullable(), hidden: z.boolean(),
});

export const goalSchema = z.object({ ...synced, name: z.string().trim().min(1).max(100), target: money, targetDate: date.nullable() });

export const goalMoveSchema = z.object({
  ...synced, goalId: id, amount: z.number().int().min(-MAX_SATANG).max(MAX_SATANG).refine((n) => n !== 0), date,
});

export const settingsSchema = z.object({
  ...synced, id: z.literal('settings'), openingBalance: z.number().int().min(-MAX_SATANG).max(MAX_SATANG), displayName: z.string().max(40),
});

export const backupSchema = z.object({
  app: z.literal('jb-mestang'),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  deviceId: z.string(),
  data: z.object({
    transactions: z.array(transactionSchema), recurring: z.array(recurringSchema), jobs: z.array(jobSchema), categories: z.array(categorySchema),
    goals: z.array(goalSchema), goalMoves: z.array(goalMoveSchema), settings: z.array(settingsSchema),
  }),
});
