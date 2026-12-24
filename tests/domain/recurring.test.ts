import { describe, expect, test } from 'vitest';
import { dueDate, isPaused, planOccurrences, upcoming } from '@/domain/recurring';
import { rule } from '../factory';

const none = new Set<string>();
const dates = (rs: { date: string }[]) => rs.map((r) => r.date);

describe('recurring', () => {
  test('US-05 AC1: เงินเดือน 30,000 วันที่ 25 ลงเมื่อถึงวัน 1 รายการ', () => {
    const [t, ...rest] = planOccurrences([rule()], none, '2026-12-25');
    expect(rest).toHaveLength(0);
    expect(t).toMatchObject({ id: 'rec:salary:2026-12', kind: 'income', amount: 3000000, date: '2026-12-25', status: 'posted', touched: false, updatedAt: 1, recurringId: 'salary' });
  });
  test('US-05 AC2: วันที่ 24 ยังไม่ลงของวันที่ 25', () => {
    expect(planOccurrences([rule()], none, '2026-12-24')).toHaveLength(0);
  });
  test('US-05 AC3: วันที่ 31 ในเดือนที่สั้นกว่า', () => {
    expect(dueDate(31, '2027-02')).toBe('2027-02-28');
    expect(dueDate(31, '2028-02')).toBe('2028-02-29');
    expect(dueDate(31, '2027-04')).toBe('2027-04-30');
    expect(dueDate(1, '2027-04')).toBe('2027-04-01');
  });
  test('US-05 AC4: ไม่ได้เปิด 3 เดือน ลงครบ', () => {
    expect(dates(planOccurrences([rule()], none, '2027-02-26'))).toEqual(['2026-12-25', '2027-01-25', '2027-02-25']);
  });
  test('US-05 AC5, AC6: ข้ามรอบที่มีอยู่แล้ว รวมถึงที่ถูกลบ', () => {
    expect(dates(planOccurrences([rule()], new Set(['rec:salary:2026-12']), '2027-01-25'))).toEqual(['2027-01-25']);
  });
  test('US-05: 24 เดือน วันที่ 1, 29, 30, 31 ไม่ซ้ำไม่หาย', () => {
    for (const day of [1, 29, 30, 31]) {
      const out = planOccurrences([rule({ day, startMonth: '2026-01' })], none, '2027-12-31');
      expect(out).toHaveLength(24);
      expect(new Set(out.map((t) => t.date.slice(0, 7))).size).toBe(24);
    }
  });
  test('US-04 AC1: หยุดตามเดือนสิ้นสุด', () => {
    expect(dates(planOccurrences([rule({ endMonth: '2027-01' })], none, '2027-06-01'))).toEqual(['2026-12-25', '2027-01-25']);
  });
  test('US-04 AC2: วันที่ผ่านมาแล้วของเดือนเริ่มลงทันที', () => {
    expect(dates(planOccurrences([rule({ day: 1 })], none, '2026-12-24'))).toEqual(['2026-12-01']);
  });
  test('US-04 AC4: ไม่ลงย้อนหลังรอบที่อยู่ระหว่างปิด แต่ลงรอบของวันที่เปิดใหม่', () => {
    const r = rule({ pauses: [{ from: '2026-12-26', to: '2027-02-25' }] });
    expect(dates(planOccurrences([r], none, '2027-02-26'))).toEqual(['2026-12-25', '2027-02-25']);
    expect(isPaused(r, '2027-01-25')).toBe(true);
    expect(isPaused(rule({ pauses: [{ from: '2026-12-26', to: null }] }), '2030-01-01')).toBe(true);
  });
  test('US-04 AC5: กฎที่ถูกลบไม่ลงรอบใหม่', () => {
    expect(planOccurrences([rule({ deletedAt: 5 })], none, '2027-02-26')).toHaveLength(0);
  });
  test('US-06 AC1: ยอดไม่แน่นอนได้สถานะรอยืนยัน', () => {
    expect(planOccurrences([rule({ amountMode: 'variable' })], none, '2026-12-25')[0].status).toBe('pending');
  });
  test('US-15 AC4: รอบที่จะถึงใน 7 วัน ข้ามเดือนได้', () => {
    const rules = [rule(), rule({ id: 'rent', day: 1 }), rule({ id: 'far', day: 15 })];
    expect(upcoming(rules, '2026-12-25', 7).map((u) => [u.rule.id, u.date])).toEqual([['rent', '2027-01-01']]);
    expect(upcoming(rules, '2026-12-24', 7).map((u) => u.date)).toEqual(['2026-12-25']);
  });
});
