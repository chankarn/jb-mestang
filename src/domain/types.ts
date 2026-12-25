// ชนิดข้อมูลตาม docs/contracts/modules.d.ts (แก้ที่ contract ก่อนเสมอ)

export type Satang = number;
export type ISODate = string;
export type Month = string;
export type Kind = 'income' | 'expense';

/** ฟิลด์ที่ทุกระเบียนมี ใช้ตัดสินผู้ชนะตอนรวมข้อมูล */
export interface Synced {
  id: string;
  /** epoch ms ของการแก้ล่าสุด ระเบียนที่ระบบสร้างใช้ updatedAt ของต้นทาง ไม่ใช่เวลาที่สร้าง */
  updatedAt: number;
  /** true = คนเป็นผู้สร้าง/แก้/ลบ · false = ระบบสร้างและยังไม่มีใครแตะ */
  touched: boolean;
  deletedAt: number | null;
}

export interface Transaction extends Synced {
  kind: Kind;
  amount: Satang;
  date: ISODate;
  categoryId: string;
  name: string;
  note: string;
  status: 'posted' | 'pending';
  /** มีค่าเมื่อมาจากรายการประจำ · id = `rec:<recurringId>:<YYYY-MM>` */
  recurringId: string | null;
}

export interface Recurring extends Synced {
  name: string;
  kind: Kind;
  amount: Satang;
  categoryId: string;
  /** 1–31 เดือนที่สั้นกว่าใช้วันสุดท้าย */
  day: number;
  startMonth: Month;
  endMonth: Month | null;
  amountMode: 'fixed' | 'variable';
  /** ช่วงที่หยุด: รอบที่ from < วันที่ < to ไม่ถูกลง · to = null คือยังหยุดอยู่ */
  pauses: { from: ISODate; to: ISODate | null }[];
}

export type WorkStatus =
  | 'waiting' | 'waiting_script' | 'waiting_script_feedback'
  | 'waiting_feedback' | 'waiting_post' | 'done' | 'cancelled';

export interface Job extends Synced {
  name: string;
  gross: Satang;
  workStatus: WorkStatus;
  /** null = ยังไม่ได้รับเงิน */
  receivedDate: ISODate | null;
  expectedDate: ISODate | null;
  /** 0 = ไม่มีการหัก */
  withheld: Satang;
  /** basis points: 300 = 3% · null = กรอกยอดหักเอง */
  withholdingRateBp: number | null;
  certificateReceived: boolean;
  note: string;
}

export interface Category extends Synced {
  name: string;
  kind: Kind;
  monthlyBudget: Satang | null;
  hidden: boolean;
}

export interface Goal extends Synced {
  name: string;
  target: Satang;
  targetDate: ISODate | null;
}

export interface GoalMove extends Synced {
  goalId: string;
  /** บวก = เติม · ลบ = ถอน */
  amount: Satang;
  date: ISODate;
}

/** id คงที่ 'settings' */
export interface Settings extends Synced {
  openingBalance: Satang;
  displayName: string;
}

/** ข้อมูลภาษีปีละ 1 ระเบียน id = `tax:<ปี ค.ศ.>` ทุกยอดคือยอดที่จ่ายจริงทั้งปี ก่อนตัดเพดาน */
export interface TaxProfile extends Synced {
  year: number;
  /** null = ใช้ค่าที่แอปคิดให้ */
  salary: Satang | null;
  salaryWithheld: Satang | null;
  socialSecurity: Satang | null;
  providentFund: Satang;
  /** service = 40(2) หักเหมารวมกับเงินเดือน · business = 40(8) หักตามจริง */
  freelanceType: 'service' | 'business';
  freelanceCost: Satang;
  spouse: 'none' | 'no_income' | 'has_income';
  /** บุตรที่ลดหย่อนได้คนละ 30,000 */
  children: number;
  /** บุตรคนที่ 2 ขึ้นไปที่เกิดตั้งแต่ปี 2561 คนละ 60,000 ไม่นับซ้ำใน children */
  laterChildren: number;
  parents: number;
  disabledDependants: number;
  lifeInsurance: Satang;
  healthInsurance: Satang;
  parentHealthInsurance: Satang;
  pensionInsurance: Satang;
  nsf: Satang;
  rmf: Satang;
  thaiEsg: Satang;
  homeLoanInterest: Satang;
  otherAllowance: Satang;
  /** ยอดที่บริจาคจริง ก่อนคูณ 2 */
  donationDouble: Satang;
  donation: Satang;
  /** ภาษีที่จ่ายตาม ภ.ง.ด.94 */
  halfYearPaid: Satang;
}

export interface Dataset {
  transactions: Transaction[];
  recurring: Recurring[];
  jobs: Job[];
  categories: Category[];
  goals: Goal[];
  goalMoves: GoalMove[];
  settings: Settings[];
  taxProfiles: TaxProfile[];
}

export interface BackupFile {
  app: 'jb-mestang';
  schemaVersion: number;
  exportedAt: string;
  deviceId: string;
  data: Dataset;
}

/** รายการที่แสดงผล: Transaction ที่ลงแล้ว รวมกับรายรับที่คำนวณจาก Job */
export interface LedgerEntry {
  id: string;
  kind: Kind;
  amount: Satang;
  date: ISODate;
  categoryId: string;
  name: string;
  source: 'manual' | 'recurring' | 'job';
  jobId: string | null;
}

export type Result<T, E extends string> = { ok: true; value: T } | { ok: false; error: E };
