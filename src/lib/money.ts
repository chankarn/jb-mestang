import type { Result, Satang } from '@/domain/types';

export const MAX_SATANG = 9_999_999_999;

/** แปลงบาทเป็นสตางค์โดยไม่คูณทศนิยม (1.15 * 100 ไม่ใช่ 115 ใน floating point) */
export function parseBaht(input: string | number): Result<Satang, 'empty' | 'invalid' | 'not_positive' | 'too_large'> {
  const text = String(input).replace(/[,\s฿]/g, '');
  if (text === '') return { ok: false, error: 'empty' };
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!m) return { ok: false, error: 'invalid' };
  const value = Number(m[2]) * 100 + Number((m[3] ?? '').padEnd(2, '0'));
  if (m[1] || value === 0) return { ok: false, error: 'not_positive' };
  if (value > MAX_SATANG) return { ok: false, error: 'too_large' };
  return { ok: true, value };
}

export const toBaht = (amount: Satang) => amount / 100;

/** ฿1,234 หรือ ฿1,234.50 (ไม่แสดง .00) */
export function formatBaht(amount: Satang): string {
  const abs = Math.abs(amount);
  const baht = Math.floor(abs / 100).toLocaleString('en-US');
  const rest = abs % 100;
  return `${amount < 0 ? '−' : ''}฿${baht}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}

export function withholdingOf(gross: Satang, rateBp: number): Satang {
  return Math.round((gross * rateBp) / 10_000);
}
