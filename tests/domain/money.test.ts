import { describe, expect, test } from 'vitest';
import { formatBaht, parseBaht, withholdingOf } from '@/lib/money';

describe('money', () => {
  test('US-02 AC3: ปฏิเสธค่าว่าง ศูนย์ ติดลบ เกินเพดาน และทศนิยมเกิน 2 ตำแหน่ง', () => {
    expect(parseBaht('')).toEqual({ ok: false, error: 'empty' });
    expect(parseBaht(0)).toEqual({ ok: false, error: 'not_positive' });
    expect(parseBaht(-5)).toEqual({ ok: false, error: 'not_positive' });
    expect(parseBaht('100000000')).toEqual({ ok: false, error: 'too_large' });
    expect(parseBaht('1.005')).toEqual({ ok: false, error: 'invalid' });
    expect(parseBaht('12abc')).toEqual({ ok: false, error: 'invalid' });
    expect(parseBaht(NaN)).toEqual({ ok: false, error: 'invalid' });
  });
  test('US-02 AC5: แปลงบาทเป็นสตางค์ตรงทุกสตางค์', () => {
    expect(parseBaht(120.5)).toEqual({ ok: true, value: 12050 });
    expect(parseBaht('99,999,999.99')).toEqual({ ok: true, value: 9999999999 });
    expect(parseBaht(0.01)).toEqual({ ok: true, value: 1 });
    // 1.15 * 100 = 114.99999999999999 ถ้าคูณตรงๆ
    for (let s = 1; s <= 20000; s++) expect(parseBaht(s / 100)).toEqual({ ok: true, value: s });
  });
  test('US-15: แสดงบาท', () => {
    expect(formatBaht(3000000)).toBe('฿30,000');
    expect(formatBaht(134575)).toBe('฿1,345.75');
    expect(formatBaht(50)).toBe('฿0.50');
    expect(formatBaht(-12050)).toBe('−฿120.50');
  });
  test('US-10 AC2: 1,005 บาท หัก 3% = 30.15', () => {
    expect(withholdingOf(100500, 300)).toBe(3015);
    expect(withholdingOf(9999999999, 300)).toBe(300000000);
  });
});
