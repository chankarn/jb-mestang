import { differenceInCalendarDays, parseISO } from 'date-fns';
import type { ISODate, Job, Satang } from './types';

export const netOf = (job: Job): Satang => job.gross - job.withheld;

/** งานที่ยังรอเงิน: ไม่รวมงานที่ยกเลิก */
export const isReceivable = (job: Job) => job.deletedAt === null && job.receivedDate === null && job.workStatus !== 'cancelled';

/** gross ไม่รวมงานที่ยกเลิกโดยไม่ได้เงิน เพื่อให้ gross = ได้รับ + ค้างรับ + ภาษีที่หัก */
export function jobTotals(jobs: Job[]): { gross: Satang; received: Satang; receivable: Satang } {
  const sum = { gross: 0, received: 0, receivable: 0 };
  for (const job of jobs) {
    if (job.deletedAt !== null) continue;
    if (job.receivedDate !== null) sum.received += netOf(job);
    else if (isReceivable(job)) sum.receivable += netOf(job);
    else continue;
    sum.gross += job.gross;
  }
  return sum;
}

export function overdueDays(job: Job, today: ISODate): number {
  if (!isReceivable(job) || job.expectedDate === null) return 0;
  return Math.max(0, differenceInCalendarDays(parseISO(today), parseISO(job.expectedDate)));
}

export function taxYearSummary(jobs: Job[], year: number) {
  const paid = jobs.filter((j) => j.deletedAt === null && j.receivedDate?.slice(0, 4) === String(year));
  const gross = paid.reduce((a, j) => a + j.gross, 0);
  const withheld = paid.reduce((a, j) => a + j.withheld, 0);
  return { gross, withheld, net: gross - withheld, missingCertificates: paid.filter((j) => j.withheld > 0 && !j.certificateReceived) };
}
