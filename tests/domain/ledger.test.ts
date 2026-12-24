import { describe, expect, test } from 'vitest';
import { availableBalance, budgetStatus, buildLedger, expenseByCategory, monthSummary, monthlySeries } from '@/domain/ledger';
import { cat, data, goal, job, move, settings, tx } from '../factory';

describe('ledger', () => {
  test('US-02 AC5: รายจ่าย 120.50 ลดยอดคงเหลือ 120.50 พอดี', () => {
    const before = data({ settings: [settings({ openingBalance: 100000 })] });
    expect(availableBalance(before)).toBe(100000);
    expect(availableBalance({ ...before, transactions: [tx({ id: 'a', amount: 12050 })] })).toBe(100000 - 12050);
  });
  test('US-06 AC1: รายการรอยืนยันและที่ลบแล้วไม่นับ', () => {
    const d = data({ transactions: [tx({ id: 'a', status: 'pending' }), tx({ id: 'b', deletedAt: 9 })] });
    expect(availableBalance(d)).toBe(0);
    expect(buildLedger(d.transactions, [])).toHaveLength(0);
  });
  test('US-08 AC1, AC2: งานที่ได้เงินแล้วเป็นรายรับสุทธิหมวดฟรีแลนซ์', () => {
    const [e] = buildLedger([], [job({ id: 'j', withheld: 9000, receivedDate: '2026-12-20' })]);
    expect(e).toMatchObject({ kind: 'income', amount: 291000, date: '2026-12-20', categoryId: 'cat:freelance', source: 'job', jobId: 'j' });
  });
  test('US-08 AC3: งานที่กลับเป็นรอจ่ายไม่มีรายรับ', () => {
    expect(buildLedger([], [job({ id: 'j' })])).toHaveLength(0);
  });
  test('US-03 AC1: เรียงวันที่ใหม่สุดก่อน และสรุปเดือน', () => {
    const l = buildLedger([tx({ id: 'a', date: '2026-12-01' }), tx({ id: 'b', date: '2026-12-09', kind: 'income', amount: 50000 }), tx({ id: 'c', date: '2026-11-30' })], []);
    expect(l.map((e) => e.id)).toEqual(['b', 'a', 'c']);
    expect(monthSummary(l, '2026-12')).toEqual({ income: 50000, expense: 10000, net: 40000 });
  });
  test('US-14 AC1: เติมเป้า 3,000 จาก 10,000 เหลือ 7,000 และไม่เป็นรายจ่าย', () => {
    const d = data({ settings: [settings({ openingBalance: 1000000 })], goals: [goal()], goalMoves: [move({ id: 'm', amount: 300000 })] });
    expect(availableBalance(d)).toBe(700000);
    expect(monthSummary(buildLedger(d.transactions, d.jobs), '2026-12').expense).toBe(0);
  });
  test('US-14 AC5: ลบเป้าแล้วเงินกลับมาที่ยอดคงเหลือ', () => {
    const d = data({ settings: [settings({ openingBalance: 1000000 })], goals: [goal({ deletedAt: 3 })], goalMoves: [move({ id: 'm', amount: 300000 })] });
    expect(availableBalance(d)).toBe(1000000);
  });
  test('US-15 AC2: 6 เดือนรวมเดือนที่เลือก ข้ามปีได้', () => {
    const s = monthlySeries(buildLedger([tx({ id: 'a', date: '2026-12-31' })], []), '2027-02', 6);
    expect(s.map((x) => x.month)).toEqual(['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02']);
    expect(s[3].expense).toBe(10000);
  });
  test('US-15 AC3, AC8: ผลรวมตามหมวดเท่ากับรายจ่ายของเดือน', () => {
    const l = buildLedger([tx({ id: 'a' }), tx({ id: 'b', categoryId: 'cat:travel', amount: 33333 }), tx({ id: 'c', amount: 1 })], []);
    const by = expenseByCategory(l, '2026-12');
    expect(by).toEqual([{ categoryId: 'cat:travel', amount: 33333 }, { categoryId: 'cat:food', amount: 10001 }]);
    expect(by.reduce((a, x) => a + x.amount, 0)).toBe(monthSummary(l, '2026-12').expense);
  });
  test('US-12 AC2, AC3: ขอบของสถานะงบ', () => {
    const cats = [cat({ id: 'cat:food', monthlyBudget: 500000 })];
    const at = (amount: number) => budgetStatus(buildLedger([tx({ id: 'a', amount })], []), cats, '2026-12')[0].level;
    expect(at(399999)).toBe('ok');
    expect(at(400000)).toBe('near');
    expect(at(500000)).toBe('near');
    expect(at(500001)).toBe('over');
  });
  test('US-12 AC1: หมวดที่ไม่ตั้งงบไม่อยู่ในรายงานงบ', () => {
    expect(budgetStatus([], [cat({ id: 'cat:food' })], '2026-12')).toEqual([]);
  });
});
