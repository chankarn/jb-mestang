import { describe, expect, test } from 'vitest';
import { buildLedger } from '@/domain/ledger';
import { computeTax, filingDuty, fillProfile, rulesFor, salaryOnlyTax, yearSalary, type AllowanceKey, type TaxInput, type TaxResult } from '@/domain/tax';
import type { Recurring, TaxProfile, Transaction } from '@/domain/types';
import { rule, taxProfile, tx } from '../factory';

const rules = rulesFor(2026)!;
const B = 100;
/** กรอกเป็นบาท */
const profile = (p: Partial<TaxProfile> = {}) => taxProfile({ salary: 0, salaryWithheld: 0, socialSecurity: 0, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, typeof v === 'number' && !['year', 'children', 'laterChildren', 'parents', 'disabledDependants'].includes(k) ? v * B : v])) }) as TaxInput;
const run = (p: Partial<TaxProfile> = {}, gross = 0, withheld = 0) => computeTax(profile(p), { gross: gross * B, withheld: withheld * B }, rules);
const allowed = (r: TaxResult, key: AllowanceKey) => (r.allowances.find((a) => a.key === key)?.allowed ?? 0) / B;

describe('ขั้นภาษี', () => {
  // เงินเดือน = เงินได้สุทธิ + ค่าใช้จ่าย 100,000 + ส่วนตัว 60,000
  test.each([
    [150_000, 0, 0], [300_000, 7_500, 5], [500_000, 27_500, 10], [750_000, 65_000, 15], [900_000, 95_000, 20], [1_000_000, 115_000, 20],
    [2_000_000, 365_000, 25], [5_000_000, 1_265_000, 30], [6_000_000, 1_615_000, 35],
  ])('US-20 AC2: เงินได้สุทธิ %i ภาษี %i', (net, tax, rate) => {
    const r = run({ salary: net + 160_000 });
    expect([r.netIncome / B, r.tax / B, r.topRate]).toEqual([net, tax, rate]);
  });
  test('US-20 AC2: เศษสตางค์ปัดเป็นจำนวนเต็มสตางค์ และรายได้ศูนย์ไม่ติดลบ', () => {
    expect(run({ salary: 310_000.33 }).tax).toBe(2);
    expect(run()).toMatchObject({ netIncome: 0, tax: 0, balance: 0, topRate: 0 });
  });
});

describe('ค่าใช้จ่าย', () => {
  test('US-20 AC11: 40(2) รวมกับเงินเดือน เพดานเดียว 100,000', () => {
    expect(run({ salary: 80_000 }, 40_000).expenses / B).toBe(60_000);
    expect(run({ salary: 360_000 }, 200_000).expenses / B).toBe(100_000);
  });
  test('US-20 AC11: 40(8) หักตามจริงแยกจากเงินเดือน ไม่เกินรายได้เสริม', () => {
    expect(run({ salary: 360_000, freelanceType: 'business', freelanceCost: 70_000 }, 200_000).expenses / B).toBe(170_000);
    expect(run({ salary: 360_000, freelanceType: 'business', freelanceCost: 900_000 }, 200_000).expenses / B).toBe(300_000);
  });
  test('US-20 AC11: 40(2) ไม่ใช้ค่าใช้จ่ายจริงที่ค้างอยู่ในฟอร์ม', () => {
    expect(run({ freelanceCost: 70_000 }, 100_000).expenses / B).toBe(50_000);
  });
  test('US-20 AC11: กองทุนสำรองเลี้ยงชีพส่วนเกิน 10,000 หักออกก่อนคิด 50%', () => {
    expect(run({ salary: 180_000, providentFund: 20_000 }).expenses / B).toBe(85_000);
  });
});

describe('ค่าลดหย่อน', () => {
  test('US-20 AC10: ครอบครัว', () => {
    const r = run({ salary: 2_000_000, spouse: 'no_income', children: 1, laterChildren: 2, parents: 4, disabledDependants: 1 });
    expect(r.allowanceTotal / B).toBe(60_000 + 60_000 + 30_000 + 120_000 + 120_000 + 60_000);
  });
  test('US-20 AC10: คู่สมรสมีเงินได้หรือไม่มีคู่ ลดหย่อนพ่อแม่ได้แค่ของตัวเอง 2 คน', () => {
    for (const spouse of ['none', 'has_income'] as const) {
      const r = run({ salary: 1_000_000, spouse, parents: 4 });
      expect(allowed(r, 'spouse')).toBe(0);
      expect(allowed(r, 'parents')).toBe(60_000);
    }
  });
  test('US-20 AC10: ประกันสังคมตามเพดานของแต่ละปี', () => {
    expect(allowed(run({ salary: 500_000, socialSecurity: 20_000 }), 'socialSecurity')).toBe(10_500);
    const r = computeTax(profile({ year: 2025, salary: 500_000, socialSecurity: 20_000 }), { gross: 0, withheld: 0 }, rulesFor(2025)!);
    expect(allowed(r, 'socialSecurity')).toBe(9_000);
  });
  test('US-20 AC10: ประกันชีวิตกับสุขภาพใช้เพดานร่วม 100,000', () => {
    const r = run({ salary: 1_000_000, lifeInsurance: 90_000, healthInsurance: 30_000, parentHealthInsurance: 20_000 });
    expect([allowed(r, 'lifeInsurance'), allowed(r, 'healthInsurance'), allowed(r, 'parentHealthInsurance')]).toEqual([90_000, 10_000, 15_000]);
    expect(allowed(run({ salary: 1_000_000, healthInsurance: 30_000 }), 'healthInsurance')).toBe(25_000);
  });
  test('US-20 AC10: ประกันบำนาญใช้ช่องประกันชีวิตที่เหลือก่อน แล้วต่อด้วย 15% ไม่เกิน 200,000', () => {
    expect(allowed(run({ salary: 1_000_000, pensionInsurance: 400_000 }), 'pensionInsurance')).toBe(250_000);
    expect(allowed(run({ salary: 1_000_000, lifeInsurance: 100_000, pensionInsurance: 400_000 }), 'pensionInsurance')).toBe(150_000);
    expect(allowed(run({ salary: 3_000_000, lifeInsurance: 100_000, pensionInsurance: 400_000 }), 'pensionInsurance')).toBe(200_000);
  });
  test('US-20 AC10: กลุ่มเกษียณรวมกันไม่เกิน 500,000 และ Thai ESG แยกวงเงิน', () => {
    const r = run({ salary: 3_000_000, lifeInsurance: 100_000, providentFund: 300_000, nsf: 40_000, pensionInsurance: 100_000, rmf: 500_000, thaiEsg: 400_000 });
    expect(['providentFund', 'nsf', 'pensionInsurance', 'rmf', 'thaiEsg'].map((k) => allowed(r, k as AllowanceKey))).toEqual([300_000, 30_000, 100_000, 70_000, 300_000]);
  });
  test('US-20 AC10: เพดานตาม % ของรายได้', () => {
    const r = run({ salary: 400_000, providentFund: 90_000, rmf: 200_000, thaiEsg: 200_000 }, 100_000);
    expect([allowed(r, 'providentFund'), allowed(r, 'rmf'), allowed(r, 'thaiEsg')]).toEqual([60_000, 150_000, 150_000]);
  });
  test('US-20 AC10: ดอกเบี้ยบ้านไม่เกิน 100,000 อื่นๆ ตามที่กรอก และเก็บยอดที่กรอกไว้เทียบ', () => {
    const r = run({ salary: 1_000_000, homeLoanInterest: 150_000, otherAllowance: 12_345 });
    expect(r.allowances).toContainEqual({ key: 'homeLoanInterest', claimed: 150_000 * B, allowed: 100_000 * B });
    expect(allowed(r, 'otherAllowance')).toBe(12_345);
  });
});

describe('บริจาค', () => {
  test('US-20 AC10: 2 เท่าก่อน แล้วทั่วไปคิด 10% ของที่เหลือ', () => {
    const r = run({ salary: 660_000, donationDouble: 30_000, donation: 50_000 });
    expect([r.donationDouble / B, r.donation / B, r.netIncome / B]).toEqual([50_000, 45_000, 405_000]);
  });
  test('US-20 AC10: ไม่ถึงเพดานได้ตามจริง', () => {
    const r = run({ salary: 660_000, donationDouble: 10_000, donation: 5_000 });
    expect([r.donationDouble / B, r.donation / B]).toEqual([20_000, 5_000]);
  });
});

describe('วิธี 0.5%', () => {
  test('US-20 AC11: ใช้เมื่อเกิน 5,000 และมากกว่าขั้นบันได', () => {
    const cost = { freelanceType: 'business' as const, freelanceCost: 1_900_000 };
    expect(run(cost, 2_000_000)).toMatchObject({ progressive: 0, minimum: 10_000 * B, tax: 10_000 * B });
  });
  test('US-20 AC11: พอดี 5,000 หรือต่ำกว่าไม่ใช้ และไม่นับเงินเดือน', () => {
    expect(run({ freelanceType: 'business', freelanceCost: 950_000 }, 1_000_000)).toMatchObject({ minimum: 0, tax: 0 });
    expect(run({ salary: 5_000_000 }).minimum).toBe(0);
  });
  test('US-20 AC11: ขั้นบันไดมากกว่าก็ใช้ขั้นบันได', () => {
    const r = run({}, 2_000_000);
    expect(r.tax).toBe(r.progressive);
    expect(r.minimum / B).toBe(10_000);
  });
});

test('US-20 AC4: ภาษีที่จ่ายแล้วรวมทุกทาง ได้ทั้งจ่ายเพิ่มและได้คืน', () => {
  // สุทธิ 360,000 + 100,000 − 100,000 − 60,000 = 300,000 → 7,500
  const p = { salary: 360_000, salaryWithheld: 2_000, halfYearPaid: 500 };
  expect(run(p, 100_000, 3_000)).toMatchObject({ tax: 7_500 * B, paid: 5_500 * B, balance: 2_000 * B });
  expect(run({ ...p, salaryWithheld: 8_000 }, 100_000, 3_000).balance / B).toBe(-4_000);
});

describe('การยื่นแบบ', () => {
  const duty = (p: Partial<TaxProfile>, gross = 0, firstHalf = 0) => filingDuty(profile(p), { gross: gross * B, firstHalf: firstHalf * B });
  test('US-20 AC11: เกณฑ์ตามประเภทรายได้และคู่สมรส', () => {
    expect(duty({ salary: 120_000 })).toEqual({ required: false, form: '91', halfYear: false });
    expect(duty({ salary: 120_001 })).toEqual({ required: true, form: '91', halfYear: false });
    expect(duty({ salary: 220_000, spouse: 'no_income' }).required).toBe(false);
    expect(duty({ salary: 220_001, spouse: 'has_income' }).required).toBe(true);
    expect(duty({}, 60_000)).toEqual({ required: false, form: '90', halfYear: false });
    expect(duty({ salary: 60_000 }, 1)).toMatchObject({ required: true, form: '90' });
    expect(duty({ spouse: 'no_income' }, 120_000).required).toBe(false);
  });
  test('US-20 AC11: ครึ่งปีเฉพาะ 40(8) ที่ครึ่งปีแรกเกินเกณฑ์', () => {
    expect(duty({ freelanceType: 'business' }, 200_000, 60_001).halfYear).toBe(true);
    expect(duty({ freelanceType: 'business' }, 200_000, 60_000).halfYear).toBe(false);
    expect(duty({ freelanceType: 'service' }, 200_000, 200_000).halfYear).toBe(false);
  });
});

test('US-20 AC6: ปีใหม่กว่าใช้กฎล่าสุด ปีเก่าไม่คำนวณ', () => {
  expect(rulesFor(2027)?.year).toBe(2026);
  expect(rulesFor(2025)?.year).toBe(2025);
  expect(rulesFor(2024)).toBeNull();
});

const salaryTx = (month: string, baht: number) => tx({ id: `s${month}`, kind: 'income', categoryId: 'cat:salary', amount: baht * B, date: `${month}-25` });
const months = (baht: number, n = 12) => Array.from({ length: n }, () => baht * B);

describe('เงินเดือนทั้งปี', () => {
  const run = (txs: Transaction[], rules: Recurring[], year = 2026) => yearSalary(buildLedger(txs, []), rules, year);
  test('US-20 AC1: เดือนที่ลงแล้วใช้ยอดจริง เดือนที่ไม่มีเติมด้วยเงินเดือนที่ตั้งไว้', () => {
    const r = run([salaryTx('2026-11', 28_000), salaryTx('2026-12', 30_000)], [rule()]);
    expect(r.monthly[10]).toBe(28_000 * B);
    expect(r.monthly[0]).toBe(30_000 * B);
    expect(r.guessed).toBe(10);
  });
  test('US-20 AC1: ยังไม่ลงสักเดือนใช้เงินเดือนที่ตั้งไว้ทั้งปี', () => {
    expect(run([], [rule()])).toEqual({ monthly: months(30_000), guessed: 12 });
  });
  test('US-20 AC1: ไม่ได้ตั้งรายการประจำ เติมเฉพาะเดือนก่อนเริ่มจด', () => {
    const r = run([salaryTx('2026-03', 20_000), salaryTx('2026-04', 25_000)], []);
    expect(r.monthly.map((m) => m / B)).toEqual([25_000, 25_000, 20_000, 25_000, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
  test('US-20 AC1: ไม่เติมหลังเดือนสิ้นสุด และไม่ใช้กฎที่ปิด ลบ หรือไม่ใช่เงินเดือน', () => {
    expect(run([], [rule({ endMonth: '2026-03' })]).guessed).toBe(3);
    for (const p of [{ deletedAt: 1 }, { pauses: [{ from: '2026-01-01', to: null }] }, { categoryId: 'cat:other-income' }]) expect(run([], [rule(p)]).guessed).toBe(0);
  });
  test('US-20 AC1: โบนัสหมวดเงินเดือนรวมในเดือนนั้น', () => {
    expect(run([salaryTx('2026-12', 30_000), { ...salaryTx('2026-12', 50_000), id: 'bonus' }], [rule()]).monthly[11]).toBe(80_000 * B);
  });
});

describe('ค่าที่แอปคิดให้', () => {
  const fill = (p: Partial<TaxProfile> | undefined, monthly: number[], year = 2026) => fillProfile(p && taxProfile({ year, ...p }), monthly, rulesFor(year)!, year);
  test('US-20 AC3: ประกันสังคม 5% ไม่เกินเพดานต่อเดือนของแต่ละปี', () => {
    expect(fill(undefined, months(30_000)).socialSecurity / B).toBe(10_500);
    expect(fill(undefined, months(30_000), 2025).socialSecurity / B).toBe(9_000);
    expect(fill(undefined, months(10_000)).socialSecurity / B).toBe(6_000);
    expect(fill(undefined, [...months(30_000, 2), ...months(0, 10)]).socialSecurity / B).toBe(1_750);
  });
  test('US-20 AC3, US-20 AC4: ภาษีทั้งปี ส่วนที่นายจ้างหัก และส่วนต่าง', () => {
    // 480,000 + 60,000 − 100,000 − 60,000 − 10,500 = 369,500 → 14,450 · เฉพาะเงินเดือน 309,500 → 8,450
    const p = fill(undefined, months(40_000));
    const r = computeTax(p, { gross: 60_000 * B, withheld: 1_800 * B }, rules);
    expect([r.netIncome, r.tax, p.salaryWithheld, r.balance].map((n) => n / B)).toEqual([369_500, 14_450, 8_450, 4_200]);
    expect(salaryOnlyTax(p, rules).netIncome / B).toBe(309_500);
  });
  test('US-20 AC4: มีแค่เงินเดือนไม่มีส่วนต่าง ไม่มีรายได้เป็นศูนย์', () => {
    expect(computeTax(fill(undefined, months(40_000)), { gross: 0, withheld: 0 }, rules).balance).toBe(0);
    expect(computeTax(fill(undefined, months(0)), { gross: 0, withheld: 0 }, rules)).toMatchObject({ tax: 0, balance: 0 });
  });
  test('US-20 AC9: ปรับช่องเดียว ช่องที่ไม่ได้ปรับคิดใหม่ตาม', () => {
    expect(fill({ salary: 240_000 * B }, months(40_000))).toMatchObject({ salary: 240_000 * B, socialSecurity: 10_500 * B, salaryWithheld: 0 });
    expect(fill({ salary: 120_000 * B }, months(40_000)).socialSecurity / B).toBe(6_000);
    // 480,000 − 100,000 − 60,000 − 0 = 320,000 → 9,500
    expect(fill({ socialSecurity: 0 }, months(40_000)).salaryWithheld / B).toBe(9_500);
    expect(fill({ salaryWithheld: 0 }, months(40_000)).salaryWithheld).toBe(0);
  });
  test('US-20 AC9: นายจ้างไม่รู้ค่าลดหย่อนที่เพิ่มเอง ส่วนที่ลดได้จึงกลายเป็นเงินคืน', () => {
    const p = fill({ rmf: 9_500 * B }, months(40_000));
    expect(p.salaryWithheld / B).toBe(8_450);
    expect(computeTax(p, { gross: 0, withheld: 0 }, rules).balance / B).toBe(-950);
  });
});
