import type { AllowanceKey } from '@/domain/tax';
import type { Synced, TaxProfile } from '@/domain/types';

type Data = Omit<TaxProfile, keyof Synced | 'year'>;
export type CountKey = 'children' | 'laterChildren' | 'parents' | 'disabledDependants';
/** ช่องที่แอปคิดให้ถ้าไม่ได้ปรับ */
export type AutoKey = 'salary' | 'salaryWithheld' | 'socialSecurity';
export type MoneyKey = Exclude<keyof Data, CountKey | AutoKey | 'freelanceType' | 'spouse'>;

export const MONEY_LABEL: Record<MoneyKey | AutoKey, string> = {
  salary: 'เงินเดือนและโบนัสทั้งปี (ก่อนหัก)', salaryWithheld: 'ภาษีที่นายจ้างหักไว้', socialSecurity: 'เงินสมทบประกันสังคม', providentFund: 'กองทุนสำรองเลี้ยงชีพ',
  freelanceCost: 'ค่าใช้จ่ายจริงของรายได้เสริม', lifeInsurance: 'เบี้ยประกันชีวิต', healthInsurance: 'เบี้ยประกันสุขภาพ', parentHealthInsurance: 'เบี้ยประกันสุขภาพพ่อแม่',
  pensionInsurance: 'เบี้ยประกันบำนาญ', nsf: 'กองทุนการออมแห่งชาติ (กอช.)', rmf: 'RMF', thaiEsg: 'Thai ESG', homeLoanInterest: 'ดอกเบี้ยเงินกู้ซื้อบ้าน',
  otherAllowance: 'ค่าลดหย่อนอื่นๆ', donationDouble: 'เงินบริจาคที่หักได้ 2 เท่า', donation: 'เงินบริจาคทั่วไป', halfYearPaid: 'ภาษีครึ่งปีที่จ่ายแล้ว (ภ.ง.ด.94)',
};
export const COUNT_LABEL: Record<CountKey, string> = {
  children: 'บุตร (คนละ 30,000)', laterChildren: 'บุตรคนที่ 2 ขึ้นไป เกิดปี 2561 เป็นต้นมา (คนละ 60,000)', parents: 'พ่อแม่ที่อุปการะ (คนละ 30,000)',
  disabledDependants: 'ผู้พิการหรือทุพพลภาพที่อุปการะ (คนละ 60,000)',
};
export const AUTO_KEYS: AutoKey[] = ['salary', 'salaryWithheld', 'socialSecurity'];
export const MONEY_KEYS = (Object.keys(MONEY_LABEL) as (MoneyKey | AutoKey)[]).filter((k): k is MoneyKey => !(AUTO_KEYS as string[]).includes(k));
export const COUNT_MAX: Record<CountKey, number> = { children: 20, laterChildren: 20, parents: 4, disabledDependants: 4 };
export const COUNT_KEYS = Object.keys(COUNT_LABEL) as CountKey[];

export const ALLOWANCE_LABEL: Record<AllowanceKey, string> = {
  ...MONEY_LABEL, personal: 'ส่วนตัว', spouse: 'คู่สมรสไม่มีเงินได้', children: 'บุตร', laterChildren: 'บุตรคนที่ 2 ขึ้นไป', parents: 'พ่อแม่', disabledDependants: 'ผู้พิการหรือทุพพลภาพ',
};

/** ใช้แสดงความต่างตอนรวมข้อมูลสองเครื่อง */
export const PROFILE_FIELD: Record<keyof Data, string> = { ...MONEY_LABEL, ...COUNT_LABEL, freelanceType: 'ประเภทรายได้เสริม', spouse: 'คู่สมรส' };
export const PROFILE_WORD: Record<string, string> = {
  service: 'รับจ้างทำงานให้ 40(2)', business: 'ทำเป็นธุรกิจ 40(8)', none: 'ไม่มีคู่สมรส', no_income: 'มี และไม่มีเงินได้', has_income: 'มี และมีเงินได้ (แยกยื่น)',
};
