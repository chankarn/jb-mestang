import type { Category, Dataset, Goal, GoalMove, Job, Recurring, Settings, Synced, TaxProfile, Transaction } from '@/domain/types';

const base = (id: string): Synced => ({ id, updatedAt: 1, touched: true, deletedAt: null });

export const tx = (p: Partial<Transaction> & { id: string }): Transaction => ({
  ...base(p.id), kind: 'expense', amount: 10000, date: '2026-12-10', categoryId: 'cat:food', name: '', note: '', status: 'posted', recurringId: null, ...p,
});
export const rule = (p: Partial<Recurring> = {}): Recurring => ({
  ...base('salary'), name: 'เงินเดือน', kind: 'income', amount: 3000000, categoryId: 'cat:salary', day: 25, startMonth: '2026-12', endMonth: null, amountMode: 'fixed', pauses: [], ...p,
});
export const job = (p: Partial<Job> & { id: string }): Job => ({
  ...base(p.id), name: p.id, gross: 300000, workStatus: 'done', receivedDate: null, expectedDate: null, withheld: 0, withholdingRateBp: null, certificateReceived: false, note: '', ...p,
});
export const cat = (p: Partial<Category> & { id: string }): Category => ({ ...base(p.id), name: p.id, kind: 'expense', monthlyBudget: null, hidden: false, ...p });
export const goal = (p: Partial<Goal> = {}): Goal => ({ ...base('g1'), name: 'เที่ยว', target: 5000000, targetDate: null, ...p });
export const move = (p: Partial<GoalMove> & { id: string }): GoalMove => ({ ...base(p.id), goalId: 'g1', amount: 100000, date: '2026-12-01', ...p });
export const settings = (p: Partial<Settings> = {}): Settings => ({ ...base('settings'), openingBalance: 0, displayName: '', ...p });
export const taxProfile = (p: Partial<TaxProfile> = {}): TaxProfile => ({
  ...base(`tax:${p.year ?? 2026}`), year: 2026, salary: null, salaryWithheld: null, socialSecurity: null, providentFund: 0, freelanceType: 'service', freelanceCost: 0,
  spouse: 'none', children: 0, laterChildren: 0, parents: 0, disabledDependants: 0, lifeInsurance: 0, healthInsurance: 0, parentHealthInsurance: 0,
  pensionInsurance: 0, nsf: 0, rmf: 0, thaiEsg: 0, homeLoanInterest: 0, otherAllowance: 0, donationDouble: 0, donation: 0, halfYearPaid: 0, ...p,
});
export const data = (p: Partial<Dataset> = {}): Dataset => ({ transactions: [], recurring: [], jobs: [], categories: [], goals: [], goalMoves: [], settings: [], taxProfiles: [], ...p });

/** 16 งานจากรูปชีตเดิม */
export const SHEET: [string, number][] = [
  ['Cutepress- Any', 1950], ['superstar - Any', 1005], ['นวด Gowabi', 1000], ['นวด กายาสุขะ', 1200], ['KA Airy', 3000], ['Mirinda', 4000],
  ['Hormor 600', 1500], ['Origin bangna', 1000], ['mama ok', 450], ['magic x2', 280], ['estelique', 1500], ['เต่า ฬ', 800],
  ['tone up จีน่า', 1000], ['innovatak', 2500], ['ลิปตัน', 1950], ['น้ำยาบ้วนปาก', 3000],
];
