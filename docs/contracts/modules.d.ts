/**
 * สัญญาระหว่างโมดูลของ Savings Tracker (ไม่มี backend)
 * จำนวนเงินทุกตัวเป็นสตางค์จำนวนเต็ม · วันที่เป็น 'YYYY-MM-DD' (ค.ศ., เวลาเครื่อง) · เดือนเป็น 'YYYY-MM'
 */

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

/** id คงที่ 'settings' */
export interface Settings extends Synced {
  openingBalance: Satang;
  displayName: string;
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

// ---------- lib/money ----------

/** แปลงข้อความหรือตัวเลขบาทเป็นสตางค์ ปฏิเสธทศนิยมเกิน 2 ตำแหน่งและค่านอกช่วง @stories US-02, US-07 */
export function parseBaht(input: string | number): Result<Satang, 'empty' | 'invalid' | 'not_positive' | 'too_large'>;

/** @stories US-02, US-15 */
export function formatBaht(amount: Satang): string;

/** Math.round(gross * rateBp / 10000) @stories US-10 */
export function withholdingOf(gross: Satang, rateBp: number): Satang;

// ---------- domain/recurring (pure) ----------

/** วันครบกำหนดของเดือน โดยหดเป็นวันสุดท้ายถ้าเดือนสั้นกว่า @stories US-05 */
export function dueDate(day: number, month: Month): ISODate;

/** @stories US-04, US-05 */
export function isPaused(rule: Recurring, date: ISODate): boolean;

/** ระเบียนที่ต้องสร้างถึงวันนี้ ข้าม id ที่มีอยู่แล้วรวมถึงที่ถูกลบ ใช้แสดงผลล่วงหน้าในฟอร์มได้ @stories US-04, US-05, US-06 */
export function planOccurrences(rules: Recurring[], existingIds: ReadonlySet<string>, today: ISODate): Transaction[];

/** รอบที่จะถึงใน n วันข้างหน้า @stories US-15 */
export function upcoming(rules: Recurring[], today: ISODate, days: number): { rule: Recurring; date: ISODate }[];

// ---------- domain/ledger (pure) ----------

/** @stories US-03, US-08 */
export function buildLedger(transactions: Transaction[], jobs: Job[]): LedgerEntry[];

/** เงินตั้งต้น + รายรับ − รายจ่าย − เงินในเป้าที่ยังไม่ถูกลบ @stories US-02, US-14, US-15 */
export function availableBalance(data: Dataset): Satang;

/** @stories US-03, US-15 */
export function monthSummary(ledger: LedgerEntry[], month: Month): { income: Satang; expense: Satang; net: Satang };

/** @stories US-15 */
export function monthlySeries(ledger: LedgerEntry[], endMonth: Month, count: number): { month: Month; income: Satang; expense: Satang }[];

/** @stories US-15 */
export function expenseByCategory(ledger: LedgerEntry[], month: Month): { categoryId: string; amount: Satang }[];

/** ok < 80% · near 80–100% · over > 100% (เทียบด้วยจำนวนเต็ม) @stories US-12, US-15 */
export function budgetStatus(ledger: LedgerEntry[], categories: Category[], month: Month): { categoryId: string; spent: Satang; budget: Satang; level: 'ok' | 'near' | 'over' }[];

// ---------- domain/jobs (pure) ----------

/** @stories US-08, US-10 */
export function netOf(job: Job): Satang;

/** @stories US-07, US-09 */
export function jobTotals(jobs: Job[]): { gross: Satang; received: Satang; receivable: Satang };

/** จำนวนวันที่เลยกำหนด 0 = ยังไม่เลย ได้รับแล้ว ยกเลิก หรือไม่ได้กำหนดวัน @stories US-09 */
export function overdueDays(job: Job, today: ISODate): number;

/** นับปีจาก receivedDate @stories US-10 */
export function taxYearSummary(jobs: Job[], year: number): { gross: Satang; withheld: Satang; net: Satang; missingCertificates: Job[] };

// ---------- domain/tax (pure) ----------

export interface TaxRules {
  year: number;
  /** เงินสมทบประกันสังคมสูงสุดต่อเดือน */
  socialSecurityCap: Satang;
}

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

/** ข้อมูลภาษีที่เติมค่าที่แอปคิดให้ครบแล้ว */
export type TaxInput = { [K in keyof Omit<TaxProfile, keyof Synced>]: NonNullable<TaxProfile[K]> };

/** ปีที่ใหม่กว่ากฎล่าสุดได้กฎล่าสุด · ปีที่เก่ากว่าได้ null @stories US-20 */
export function rulesFor(year: number): TaxRules | null;

/** เดือนที่ไม่ได้ลงไว้เติมด้วยเงินเดือนที่ตั้งเป็นรายการประจำ @stories US-20 */
export function yearSalary(ledger: LedgerEntry[], recurring: Recurring[], year: number): { monthly: Satang[]; guessed: number };

/** เติมค่าที่ผู้ใช้ไม่ได้ปรับ @stories US-20 */
export function fillProfile(profile: TaxProfile | undefined, monthly: Satang[], rules: TaxRules, year: number): TaxInput;

/** ที่มาของภาษีที่นายจ้างน่าจะหัก @stories US-20 */
export function salaryOnlyTax(p: TaxInput, rules: TaxRules): TaxResult;

/** @stories US-20 */
export function computeTax(p: TaxInput, freelance: { gross: Satang; withheld: Satang }, rules: TaxRules): TaxResult;

/** @stories US-20 */
export function filingDuty(p: TaxInput, freelance: { gross: Satang; firstHalf: Satang }): { required: boolean; form: '90' | '91'; halfYear: boolean };

// ---------- domain/goals (pure) ----------

/** @stories US-13 */
export function goalProgress(goal: Goal, moves: GoalMove[], today: ISODate): { saved: Satang; remaining: Satang; percent: number; state: 'open' | 'late' | 'complete'; perMonth: Satang | null };

// ---------- domain/merge (pure) ----------

/** ลำดับผู้ชนะ: touched → updatedAt → ข้อความ JSON ที่เรียงคีย์แล้ว @stories US-17 */
export function pickWinner<T extends Synced>(a: T, b: T): T;

/** ตัดรายการประจำที่ยังไม่มีใครแตะและอยู่ในช่วงที่กฎหยุดหรือถูกลบ @stories US-04, US-17 */
export function normalize(data: Dataset): Dataset;

export interface ImportPlan {
  merged: Dataset;
  added: number;
  changed: { table: keyof Dataset; before: Synced; after: Synced }[];
  removed: number;
  unchanged: number;
  /** รายการประจำต่างรหัสที่ชื่อ ประเภท และวันที่ตรงกัน */
  possibleDuplicateRules: [Recurring, Recurring][];
  /** หมวดต่างรหัสที่ชื่อและประเภทตรงกัน [PRD-AMEND A1] */
  duplicateCategories: [Category, Category][];
}

/** ไม่แตะฐานข้อมูล ใช้แสดงหน้าตรวจ @stories US-17 */
export function planImport(local: Dataset, incoming: Dataset): ImportPlan;

// ---------- data/backup ----------

/** @stories US-16 */
export function exportBackup(): Promise<File>;

/** ใช้แผ่นแชร์ถ้า navigator.canShare รองรับไฟล์นี้ ไม่เช่นนั้นดาวน์โหลด @stories US-16 */
export function deliverFile(file: File): Promise<'shared' | 'downloaded' | 'cancelled'>;

/** @stories US-01, US-17 */
export function readBackup(file: File): Promise<Result<BackupFile, 'not_json' | 'not_ours' | 'newer_version' | 'corrupt'>>;

/** อ่านข้อมูลในเครื่องใหม่แล้วรวมซ้ำใน transaction เดียว ล้มเหลว = ย้อนทั้งหมด @stories US-01, US-17 */
export function applyImport(backup: BackupFile): Promise<void>;

// ---------- data/repo (เขียนฐานข้อมูล ทุกตัวประทับ updatedAt และ touched) ----------

/** @stories US-20 */
export function saveTaxProfile(input: Omit<TaxProfile, keyof Synced>): Promise<void>;

/** @stories US-01, US-19 */
export function saveSettings(input: Pick<Settings, 'openingBalance' | 'displayName'>): Promise<void>;

/** @stories US-02, US-03, US-06 */
export function saveTransaction(input: Omit<Transaction, keyof Synced> & { id?: string }): Promise<string>;

/** ลบแบบทำเครื่องหมาย คืนฟังก์ชันเลิกทำ @stories US-03, US-06 */
export function removeTransaction(id: string): Promise<() => Promise<void>>;

/** @stories US-04 */
export function saveRecurring(input: Omit<Recurring, keyof Synced | 'pauses'> & { id?: string }): Promise<string>;

/** @stories US-04 */
export function setRecurringEnabled(id: string, enabled: boolean, today: ISODate): Promise<void>;

/** @stories US-04 */
export function removeRecurring(id: string, today: ISODate): Promise<void>;

/** เรียกตอนเปิดแอป กลับมาที่แอป และข้ามเที่ยงคืน คืนจำนวนที่ลง @stories US-05, US-06 */
export function postDueRecurring(today: ISODate): Promise<{ posted: number; pending: number }>;

/** @stories US-07, US-08, US-10 */
export function saveJob(input: Omit<Job, keyof Synced> & { id?: string }): Promise<string>;

/** @stories US-07 */
export function removeJob(id: string): Promise<void>;

/** @stories US-11, US-12 */
export function saveCategory(input: Omit<Category, keyof Synced> & { id?: string }): Promise<Result<string, 'duplicate_name' | 'protected'>>;

/** @stories US-13 */
export function saveGoal(input: Omit<Goal, keyof Synced> & { id?: string }): Promise<string>;

/** @stories US-14 */
export function removeGoal(id: string): Promise<void>;

/** ตรวจยอดภายใน transaction เดียวกับที่เขียน @stories US-14 */
export function moveGoalMoney(goalId: string, amount: Satang, date: ISODate): Promise<Result<string, 'insufficient_balance' | 'insufficient_saved'>>;

/** @stories US-19 */
export function wipeAll(): Promise<void>;

// ---------- app/platform ----------

/** @stories US-01, US-18 */
export function isInstalled(): boolean;

/** @stories US-19 */
export function requestPersistentStorage(): Promise<'granted' | 'denied' | 'unsupported'>;

/** @stories US-18 */
export function useAppUpdate(): { ready: boolean; apply: () => void };
