import { isEnabled } from './recurring';
import type { LedgerEntry, Recurring, Satang, Synced, TaxProfile } from './types';

/**
 * ภาษีเงินได้บุคคลธรรมดา (เงินเดือนและรายได้เสริม) ลำดับการคิดตามแบบ ภ.ง.ด.90
 * ที่มาของตัวเลขอยู่ใน docs/DECISIONS.md เปลี่ยนกฎปีใหม่ที่ RULES และตรวจเพดานด้านล่างว่ายังเท่าเดิม
 */
export interface TaxRules {
  year: number;
  /** เงินสมทบประกันสังคมสูงสุดต่อเดือน */
  socialSecurityCap: Satang;
}

/** ข้อมูลภาษีที่เติมค่าที่แอปคิดให้ครบแล้ว */
export type TaxInput = { [K in keyof Omit<TaxProfile, keyof Synced>]: NonNullable<TaxProfile[K]> };

const baht = (n: number): Satang => n * 100;
const percent = (amount: Satang, p: number): Satang => Math.floor((amount * p) / 100);

const RULES: TaxRules[] = [
  // เพดานค่าจ้าง 15,000 → 750 บาท/เดือน
  { year: 2025, socialSecurityCap: baht(750) },
  // เพดานค่าจ้าง 17,500 → 875 บาท/เดือน
  { year: 2026, socialSecurityCap: baht(875) },
];

const BRACKETS: { upTo: Satang; rate: number }[] = [
  { upTo: baht(150_000), rate: 0 },
  { upTo: baht(300_000), rate: 5 },
  { upTo: baht(500_000), rate: 10 },
  { upTo: baht(750_000), rate: 15 },
  { upTo: baht(1_000_000), rate: 20 },
  { upTo: baht(2_000_000), rate: 25 },
  { upTo: baht(5_000_000), rate: 30 },
  { upTo: Infinity, rate: 35 },
];

export type AllowanceKey =
  | 'personal' | 'spouse' | 'children' | 'laterChildren' | 'parents' | 'disabledDependants' | 'socialSecurity' | 'lifeInsurance' | 'healthInsurance'
  | 'parentHealthInsurance' | 'pensionInsurance' | 'providentFund' | 'nsf' | 'rmf' | 'thaiEsg' | 'homeLoanInterest' | 'otherAllowance';

export interface TaxResult {
  income: Satang;
  expenses: Satang;
  /** claimed > allowed = ถูกตัดตามเพดาน · มีเฉพาะตัวที่ claimed > 0 */
  allowances: { key: AllowanceKey; claimed: Satang; allowed: Satang }[];
  allowanceTotal: Satang;
  donationDouble: Satang;
  donation: Satang;
  netIncome: Satang;
  progressive: Satang;
  minimum: Satang;
  tax: Satang;
  topRate: number;
  paid: Satang;
  balance: Satang;
}

export function rulesFor(year: number): TaxRules | null {
  if (year < RULES[0].year) return null;
  return RULES.find((r) => r.year === year) ?? RULES[RULES.length - 1];
}

function progressiveTax(net: Satang): { tax: Satang; topRate: number } {
  let tax = 0;
  let topRate = 0;
  let from = 0;
  for (const { upTo, rate } of BRACKETS) {
    if (net <= from) break;
    tax += (Math.min(net, upTo) - from) * rate;
    topRate = rate;
    from = upTo;
  }
  return { tax: Math.round(tax / 100), topRate };
}

function allowancesOf(p: TaxInput, income: Satang, rules: TaxRules): TaxResult['allowances'] {
  const life = Math.min(p.lifeInsurance, baht(100_000));
  const health = Math.min(p.healthInsurance, baht(25_000), baht(100_000) - life);
  // กลุ่มเกษียณรวมกันไม่เกิน 500,000 ประกันบำนาญใช้ช่องประกันชีวิตที่เหลือก่อน ส่วนนั้นไม่นับในกลุ่ม
  let group = baht(500_000);
  const fromGroup = (claimed: Satang, ...caps: Satang[]) => {
    const allowed = Math.min(claimed, group, ...caps);
    group -= allowed;
    return allowed;
  };
  const providentFund = fromGroup(p.providentFund, percent(p.salary, 15));
  const nsf = fromGroup(p.nsf, baht(30_000));
  const asLife = Math.min(p.pensionInsurance, baht(100_000) - life - health);
  const pension = asLife + fromGroup(p.pensionInsurance - asLife, percent(income, 15), baht(200_000));
  const rmf = fromGroup(p.rmf, percent(income, 30));
  const parents = Math.min(p.parents, p.spouse === 'no_income' ? 4 : 2);

  const rows: [AllowanceKey, Satang, Satang][] = [
    ['personal', baht(60_000), baht(60_000)],
    ['spouse', p.spouse === 'no_income' ? baht(60_000) : 0, baht(60_000)],
    ['children', p.children * baht(30_000), Infinity],
    ['laterChildren', p.laterChildren * baht(60_000), Infinity],
    ['parents', p.parents * baht(30_000), parents * baht(30_000)],
    ['disabledDependants', p.disabledDependants * baht(60_000), Infinity],
    ['socialSecurity', p.socialSecurity, rules.socialSecurityCap * 12],
    ['providentFund', p.providentFund, providentFund],
    ['lifeInsurance', p.lifeInsurance, life],
    ['healthInsurance', p.healthInsurance, health],
    ['parentHealthInsurance', p.parentHealthInsurance, baht(15_000)],
    ['pensionInsurance', p.pensionInsurance, pension],
    ['nsf', p.nsf, nsf],
    ['rmf', p.rmf, rmf],
    ['thaiEsg', p.thaiEsg, Math.min(percent(income, 30), baht(300_000))],
    ['homeLoanInterest', p.homeLoanInterest, baht(100_000)],
    ['otherAllowance', p.otherAllowance, Infinity],
  ];
  return rows.filter(([, claimed]) => claimed > 0).map(([key, claimed, cap]) => ({ key, claimed, allowed: Math.min(claimed, cap) }));
}

export function computeTax(p: TaxInput, freelance: { gross: Satang; withheld: Satang }, rules: TaxRules): TaxResult {
  const income = p.salary + freelance.gross;
  const allowances = allowancesOf(p, income, rules);

  // กองทุนสำรองเลี้ยงชีพส่วนที่เกิน 10,000 หักจากเงินเดือนก่อนคิดค่าใช้จ่าย
  const fund = allowances.find((a) => a.key === 'providentFund')?.allowed ?? 0;
  const salaryBase = p.salary - Math.max(0, fund - baht(10_000));
  const lumpSum = (base: Satang) => Math.min(percent(base, 50), baht(100_000));
  const expenses = p.freelanceType === 'service' ? lumpSum(salaryBase + freelance.gross) : lumpSum(salaryBase) + Math.min(p.freelanceCost, freelance.gross);

  const allowanceTotal = allowances.reduce((a, x) => a + x.allowed, 0);
  const beforeDonation = Math.max(0, income - expenses - allowanceTotal);
  const donationDouble = Math.min(p.donationDouble * 2, percent(beforeDonation, 10));
  const donation = Math.min(p.donation, percent(beforeDonation - donationDouble, 10));
  const netIncome = beforeDonation - donationDouble - donation;

  const { tax: progressive, topRate } = progressiveTax(netIncome);
  // วิธี 0.5% นับเฉพาะรายได้ที่ไม่ใช่เงินเดือน
  const half = Math.round((freelance.gross * 5) / 1000);
  const minimum = freelance.gross >= baht(120_000) && half > baht(5_000) ? half : 0;
  const tax = Math.max(progressive, minimum);
  const paid = p.salaryWithheld + freelance.withheld + p.halfYearPaid;
  return { income, expenses, allowances, allowanceTotal, donationDouble, donation, netIncome, progressive, minimum, tax, topRate, paid, balance: tax - paid };
}

const BLANK: Omit<TaxInput, 'year' | 'salary' | 'salaryWithheld' | 'socialSecurity'> = {
  providentFund: 0, freelanceType: 'service', freelanceCost: 0, spouse: 'none', children: 0, laterChildren: 0, parents: 0, disabledDependants: 0, lifeInsurance: 0,
  healthInsurance: 0, parentHealthInsurance: 0, pensionInsurance: 0, nsf: 0, rmf: 0, thaiEsg: 0, homeLoanInterest: 0, otherAllowance: 0, donationDouble: 0, donation: 0, halfYearPaid: 0,
};

/** ภาษีถ้ามีแค่เงินเดือน: นายจ้างรู้แค่เงินเดือน ประกันสังคม และกองทุนสำรองเลี้ยงชีพ */
export function salaryOnlyTax(p: TaxInput, rules: TaxRules): TaxResult {
  const known = { ...BLANK, year: p.year, salary: p.salary, salaryWithheld: 0, socialSecurity: p.socialSecurity, providentFund: p.providentFund };
  return computeTax(known, { gross: 0, withheld: 0 }, rules);
}

/** เติมค่าที่ผู้ใช้ไม่ได้ปรับ */
export function fillProfile(profile: TaxProfile | undefined, monthly: Satang[], rules: TaxRules, year: number): TaxInput {
  const p = { ...BLANK, salary: null, salaryWithheld: null, socialSecurity: null, ...profile, year };
  const salary = p.salary ?? monthly.reduce((a, m) => a + m, 0);
  // ปรับเงินเดือนเองแล้วไม่รู้รายเดือน ถือว่าได้เท่ากันทุกเดือน
  const months = p.salary === null ? monthly : Array.from({ length: 12 }, () => p.salary! / 12);
  const socialSecurity = p.socialSecurity ?? Math.round(months.reduce((a, m) => a + Math.min(m / 20, rules.socialSecurityCap), 0));
  const filled = { ...p, salary, socialSecurity, salaryWithheld: 0 };
  return { ...filled, salaryWithheld: p.salaryWithheld ?? salaryOnlyTax(filled, rules).tax };
}

/** เงินเดือน 12 เดือน เดือนที่ไม่ได้ลงไว้เติมด้วยเงินเดือนที่ตั้งเป็นรายการประจำ */
export function yearSalary(ledger: LedgerEntry[], recurring: Recurring[], year: number): { monthly: Satang[]; guessed: number } {
  const recorded = new Map<string, Satang>();
  for (const e of ledger) {
    if (e.kind === 'income' && e.categoryId === 'cat:salary') recorded.set(e.date.slice(0, 7), (recorded.get(e.date.slice(0, 7)) ?? 0) + e.amount);
  }
  const known = [...recorded.keys()].sort();
  const active = recurring.filter((r) => r.deletedAt === null && r.kind === 'income' && r.categoryId === 'cat:salary' && isEnabled(r));
  let guessed = 0;
  const monthly = Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, '0')}`;
    const actual = recorded.get(month);
    if (actual !== undefined) return actual;
    const running = active.filter((r) => r.endMonth === null || r.endMonth >= month).reduce((a, r) => a + r.amount, 0);
    // ไม่มีรายการประจำ: เดือนก่อนเริ่มจดน่าจะได้เท่ายอดล่าสุด ส่วนเดือนหลังจากนั้นไม่เดา
    const guess = running || (known.length > 0 && month < known[0] ? recorded.get(known[known.length - 1])! : 0);
    if (guess > 0) guessed++;
    return guess;
  });
  return { monthly, guessed };
}

export function filingDuty(p: TaxInput, freelance: { gross: Satang; firstHalf: Satang }): { required: boolean; form: '90' | '91'; halfYear: boolean } {
  const married = p.spouse !== 'none';
  const general = baht(married ? 120_000 : 60_000);
  const salaryOnly = freelance.gross === 0;
  return {
    required: salaryOnly ? p.salary > baht(married ? 220_000 : 120_000) : p.salary + freelance.gross > general,
    form: salaryOnly ? '91' : '90',
    halfYear: p.freelanceType === 'business' && freelance.firstHalf > general,
  };
}
