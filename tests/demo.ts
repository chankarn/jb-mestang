import { DEFAULT_CATEGORIES } from '../src/data/seed';
import type { Dataset, Job, Transaction } from '../src/domain/types';
import { SHEET, data, goal, job, move, rule, settings, taxProfile, tx } from './factory';

export const TODAY = '2026-12-24';
const LONG = 'แคมเปญรีวิวสกินแคร์ชุดใหญ่ส่งท้ายปีพร้อมวิดีโอสั้นสามคลิปและภาพนิ่งสิบภาพสำหรับทุกช่องทางของแบรนด์ที่ไทย'.slice(0, 100);

const COUNTS = ['deletedAt', 'updatedAt', 'children', 'laterChildren', 'parents', 'disabledDependants'];

/** ชุดตัวอย่างตาม docs/UXUI_DESIGN.md หัวข้อ 9 (วันนี้ = 24 ธ.ค. 2569) */
export function demo({ long = false } = {}): Dataset {
  const transactions: Transaction[] = [];
  const spend: [string, string, number][] = [['food', 'ข้าวกลางวัน', 4300], ['travel', 'BTS', 1450], ['home', 'ค่าเช่าห้อง', 8500], ['shopping', 'เสื้อผ้า', 2380], ['health', 'ยา', 420], ['fun', 'Netflix', 419], ['other-expense', 'ของขวัญ', 990]];
  ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].forEach((m, i) => {
    transactions.push(tx({ id: `rec:salary:${m}`, kind: 'income', amount: 3000000, date: `${m}-${m === '2026-12' ? '01' : '25'}`, categoryId: 'cat:salary', name: 'เงินเดือน', recurringId: 'salary', touched: false }));
    spend.forEach(([c, name, baht], k) => transactions.push(tx({ id: `${m}${c}`, amount: Math.round(baht * (0.8 + ((i * 7 + k * 3) % 5) / 10)) * 100 + (k === 1 ? 50 : 0), date: `${m}-${String(3 + k * 3).padStart(2, '0')}`, categoryId: `cat:${c}`, name })));
  });
  transactions.push(tx({ id: 'rec:power:2026-12', amount: 120000, date: '2026-12-20', categoryId: 'cat:utilities', name: 'ค่าไฟ', status: 'pending', recurringId: 'power', touched: false }));

  const status: Job['workStatus'][] = ['waiting', 'waiting_script', 'waiting_script_feedback', 'waiting_feedback', 'waiting_post', 'cancelled'];
  const jobs = SHEET.map(([name, baht], i) => job({
    id: `job${i}`, name: long && i === 0 ? LONG : name, gross: long && i === 0 ? 9999999999 : baht * 100,
    workStatus: i < status.length ? status[i] : 'done',
    receivedDate: i < 4 || name === 'เต่า ฬ' ? null : `2026-${String(12 - (i % 5)).padStart(2, '0')}-1${i % 9}`,
    expectedDate: i === 0 ? '2026-12-21' : i === 1 ? '2027-01-05' : null,
    ...(i === 6 || i === 13 ? { withheld: baht * 3, withholdingRateBp: 300, certificateReceived: i === 13 } : {}),
    note: i === 2 ? 'ส่งใบเสนอราคาแล้ว' : '',
  }));

  return data({
    transactions, jobs,
    recurring: [
      rule(),
      rule({ id: 'rent', name: 'ค่าเช่าห้อง', kind: 'expense', amount: 850000, categoryId: 'cat:home', day: 27, startMonth: '2027-01' }),
      rule({ id: 'net', name: 'ค่าเน็ตบ้าน', kind: 'expense', amount: 59900, categoryId: 'cat:utilities', day: 30 }),
      rule({ id: 'power', name: 'ค่าไฟ', kind: 'expense', amount: 120000, categoryId: 'cat:utilities', day: 20, amountMode: 'variable' }),
    ],
    categories: DEFAULT_CATEGORIES.map((c) => (c.id === 'cat:food' ? { ...c, monthlyBudget: 500000, touched: true, updatedAt: 1 } : c.id === 'cat:shopping' ? { ...c, monthlyBudget: 200000, touched: true, updatedAt: 1 } : c.id === 'cat:travel' ? { ...c, monthlyBudget: 300000, touched: true, updatedAt: 1 } : c)),
    goals: [goal({ targetDate: '2027-06-24', name: long ? LONG : 'ไปญี่ปุ่น', target: long ? 9999999999 : 5000000 }), goal({ id: 'g2', name: 'iPad', target: 1500000 }), goal({ id: 'g3', name: 'เงินฉุกเฉิน', target: 9000000, targetDate: '2026-11-30' })],
    goalMoves: [move({ id: 'm1', amount: 2000000 }), move({ id: 'm2', goalId: 'g2', amount: 1500000, date: '2026-10-01' }), move({ id: 'm3', goalId: 'g3', amount: 2500000, date: '2026-09-01' })],
    settings: [settings({ openingBalance: long ? 9999999999 : 4000000, displayName: 'มุก' })],
    taxProfiles: long
      ? [taxProfile({ ...Object.fromEntries(Object.entries(taxProfile()).filter(([k, v]) => v === 0 && !COUNTS.includes(k)).map(([k]) => [k, 9999999999])), salary: 9999999999, salaryWithheld: 3333333333, socialSecurity: 3333333333, providentFund: 3333333333, freelanceType: 'business', spouse: 'no_income', children: 20, laterChildren: 20, parents: 4, disabledDependants: 4 })]
      : [],
  });
}
