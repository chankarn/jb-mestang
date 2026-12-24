import { format } from 'date-fns';
import type { ISODate, Month } from './types';

/** วันนี้ตามเวลาของเครื่อง */
export const toISODate = (d: Date): ISODate => format(d, 'yyyy-MM-dd');
export const monthOf = (date: ISODate): Month => date.slice(0, 7);

export function addMonths(month: Month, n: number): Month {
  const total = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n;
  return `${String(Math.floor(total / 12)).padStart(4, '0')}-${String((total % 12) + 1).padStart(2, '0')}`;
}

export function daysInMonth(month: Month): number {
  return new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
}
