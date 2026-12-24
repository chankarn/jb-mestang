import type { ISODate, Month } from '@/domain/types';

const SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const LONG = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const DAY = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

const parts = (s: string) => s.split('-').map(Number);
export const thaiYear = (year: number) => year + 543;

/** 24 ธ.ค. 2569 */
export function thaiDate(date: ISODate): string {
  const [y, m, d] = parts(date);
  return `${d} ${SHORT[m - 1]} ${thaiYear(y)}`;
}

/** พฤ. 24 ธ.ค. 2569 */
export function thaiDayDate(date: ISODate): string {
  const [y, m, d] = parts(date);
  return `${DAY[new Date(y, m - 1, d).getDay()]} ${thaiDate(date)}`;
}

/** ธันวาคม 2569 */
export function thaiMonth(month: Month): string {
  const [y, m] = parts(month);
  return `${LONG[m - 1]} ${thaiYear(y)}`;
}

/** ธ.ค. 69 */
export function thaiMonthShort(month: Month): string {
  const [y, m] = parts(month);
  return `${SHORT[m - 1]} ${String(thaiYear(y)).slice(-2)}`;
}
