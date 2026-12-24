import { describe, expect, test } from 'vitest';
import { goalProgress } from '@/domain/goals';
import { jobTotals, netOf, overdueDays, taxYearSummary } from '@/domain/jobs';
import { SHEET, goal, job, move } from '../factory';

describe('jobs', () => {
  test('US-07 AC5: 16 งานจากชีต รวม 26,135 ได้รับ 25,335 ค้าง 800', () => {
    const jobs = SHEET.map(([name, baht]) => job({ id: name, gross: baht * 100, receivedDate: name === 'เต่า ฬ' ? null : '2026-12-01' }));
    expect(jobTotals(jobs)).toEqual({ gross: 2613500, received: 2533500, receivable: 80000 });
  });
  test('US-09 AC1: ค้างรับใช้ยอดสุทธิและไม่รวมงานยกเลิก', () => {
    const jobs = [job({ id: 'a', withheld: 9000 }), job({ id: 'b', workStatus: 'cancelled' }), job({ id: 'c', deletedAt: 1 })];
    expect(netOf(jobs[0])).toBe(291000);
    expect(jobTotals(jobs).receivable).toBe(291000);
  });
  test('US-09 AC2, AC3: เลยกำหนดเริ่มนับวันถัดไป', () => {
    const j = job({ id: 'a', expectedDate: '2026-12-31' });
    expect(overdueDays(j, '2026-12-31')).toBe(0);
    expect(overdueDays(j, '2027-01-01')).toBe(1);
    expect(overdueDays({ ...j, receivedDate: '2027-01-01' }, '2027-02-01')).toBe(0);
    expect(overdueDays({ ...j, workStatus: 'cancelled' }, '2027-02-01')).toBe(0);
    expect(overdueDays({ ...j, expectedDate: null }, '2027-02-01')).toBe(0);
  });
  test('US-10 AC5: สรุปปีนับจากวันที่ได้รับเงิน', () => {
    const jobs = [
      job({ id: 'a', withheld: 9000, receivedDate: '2026-12-31' }),
      job({ id: 'b', withheld: 9000, receivedDate: '2026-01-01', certificateReceived: true }),
      job({ id: 'c', receivedDate: '2026-06-01' }),
      job({ id: 'd', withheld: 9000, receivedDate: '2027-01-01' }),
    ];
    const s = taxYearSummary(jobs, 2026);
    expect(s).toMatchObject({ gross: 900000, withheld: 18000, net: 882000 });
    expect(s.missingCertificates.map((j) => j.id)).toEqual(['a']);
  });
});

describe('goals', () => {
  test('US-13 AC3: เหลือ 30,000 ใน 6 เดือน = เดือนละ 5,000', () => {
    const p = goalProgress(goal({ targetDate: '2027-06-24' }), [move({ id: 'm', amount: 2000000 })], '2026-12-24');
    expect(p).toEqual({ saved: 2000000, remaining: 3000000, percent: 40, state: 'open', perMonth: 500000 });
  });
  test('US-13 AC4: เลยกำหนดและยังไม่ครบ', () => {
    expect(goalProgress(goal({ targetDate: '2026-12-23' }), [], '2026-12-24')).toMatchObject({ state: 'late', perMonth: null });
    expect(goalProgress(goal({ targetDate: '2026-12-24' }), [], '2026-12-24').state).toBe('open');
  });
  test('US-13 AC5: ครบหรือเกินเป้าแสดง 100', () => {
    expect(goalProgress(goal({ targetDate: '2026-01-01' }), [move({ id: 'm', amount: 6000000 })], '2026-12-24')).toMatchObject({ percent: 100, remaining: 0, state: 'complete', perMonth: null });
  });
  test('US-13 AC2: ยังไม่ครบต้องไม่ปัดขึ้นเป็น 100 และไม่นับรายการที่ลบหรือของเป้าอื่น', () => {
    const p = goalProgress(goal(), [move({ id: 'a', amount: 4999999 }), move({ id: 'b', deletedAt: 1 }), move({ id: 'c', goalId: 'x' })], '2026-12-24');
    expect(p.percent).toBe(99);
    expect(p.saved).toBe(4999999);
  });
});
