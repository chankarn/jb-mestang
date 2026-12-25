import type { ReactNode } from 'react';
import { InfoNote, SectionCard, StatCard } from '@/components/admin/kit';
import { EmptyState } from '@/components/EmptyState';
import { HelpTip } from '@/components/HelpTip';
import type { filingDuty, TaxInput, TaxResult, TaxRules } from '@/domain/tax';
import type { Satang, TaxProfile } from '@/domain/types';
import { StatGrid } from '@/features/shared/Page';
import { formatBaht } from '@/lib/money';
import { thaiYear } from '@/lib/thai-date';
import { cn } from '@/lib/utils';
import { ALLOWANCE_LABEL, type AutoKey } from './fields';

/** ตัวเลขประมาณ ไม่แสดงสตางค์ */
const about = (v: Satang) => formatBaht(Math.round(Math.abs(v) / 100) * 100);
const minus = (v: Satang) => (v === 0 ? about(0) : `−${about(v)}`);

type Line = { label: string; value: string; help?: string; note?: string; strong?: boolean };

function WithHelp({ help, children }: { help: string; children: ReactNode }) {
  return (
    <div className="relative h-full">
      {children}
      <HelpTip text={help} className="absolute right-3 top-3" />
    </div>
  );
}

export function Estimate({ year, rules, guessedMonths, profile, input, result: r, employer, duty, freelance }: {
  year: number;
  rules: TaxRules;
  guessedMonths: number;
  profile?: TaxProfile;
  input: TaxInput;
  result: TaxResult;
  /** ภาษีถ้ามีแค่เงินเดือน */
  employer: TaxResult;
  duty: ReturnType<typeof filingDuty>;
  freelance: { gross: Satang; withheld: Satang };
}) {
  if (r.income === 0) {
    return (
      <SectionCard title="ภาษีโดยประมาณ">
        <EmptyState kind="nodata" size="sm" title={`ยังไม่มีรายได้ของปี ${thaiYear(year)}`} description="ตั้งเงินเดือนเป็นรายการประจำ หรือเพิ่มงานที่ได้รับเงินแล้ว แอปจะประมาณภาษีให้เอง" />
      </SectionCard>
    );
  }
  const own = (k: AutoKey) => profile != null && profile[k] !== null;
  const tag = (k: AutoKey) => (own(k) ? ' (ปรับเอง)' : '');
  const more = r.balance > 0;
  const label = more ? 'ต้องจ่ายเพิ่มราว' : r.balance < 0 ? 'น่าจะได้คืนราว' : 'ไม่น่าต้องจ่ายเพิ่ม';
  const allowed = (from: TaxResult, k: string) => from.allowances.find((a) => a.key === k)?.allowed ?? 0;
  const extras = r.allowances.filter((a) => a.key !== 'personal' && a.key !== 'socialSecurity');
  const fund = allowed(employer, 'providentFund');

  const withheldHelp = own('salaryWithheld')
    ? 'เป็นยอดที่คุณปรับเอง ถ้าอยากให้แอปคิดให้ กด "ปรับตัวเลข" แล้วลบช่องนี้ให้ว่าง'
    : `แอปไม่รู้ยอดจริง จึงคิดว่าถ้ามีแค่เงินเดือนต้องเสียภาษีเท่าไหร่ แล้วถือว่านายจ้างหักไว้ครบ: เงินเดือน ${about(employer.income)} − ค่าใช้จ่าย ${about(employer.expenses)} − ส่วนตัว ${about(allowed(employer, 'personal'))} − ประกันสังคม ${about(allowed(employer, 'socialSecurity'))}${fund > 0 ? ` − กองทุนสำรองเลี้ยงชีพ ${about(fund)}` : ''} เหลือ ${about(employer.netIncome)} คิดภาษีได้ ${about(employer.tax)} ยอดจริงดูได้จากสลิปเงินเดือนหรือใบทวิ 50 แล้วแก้ที่ "ปรับตัวเลข"`;
  const taxHelp = r.minimum > r.progressive
    ? 'ใช้วิธี 0.5% ของรายได้เสริม เพราะได้ภาษีมากกว่าวิธีขั้นบันได กฎหมายให้ใช้ยอดที่มากกว่า'
    : 'คิดเป็นขั้น: 150,000 บาทแรกไม่เสียภาษี ส่วนที่เกินถึง 300,000 เสีย 5% ถึง 500,000 เสีย 10% ถึง 750,000 เสีย 15% ถึง 1 ล้าน เสีย 20% ถึง 2 ล้าน เสีย 25% ถึง 5 ล้าน เสีย 30% เกินจากนั้น 35%';
  const balanceHelp = 'ภาษีทั้งปี ลบด้วยส่วนที่นายจ้างหักและส่วนที่ถูกหักจากงาน เหลือเท่าไหร่คือที่ต้องจ่ายเพิ่ม ถ้าหักไว้เกินจะได้คืน';

  const incomeHelp = `เงินเดือน ${about(input.salary)} + รายได้เสริม ${about(freelance.gross)} เป็นยอดก่อนหักภาษีและประกันสังคม ไม่รวมรายรับอื่นที่จดไว้`;

  const lines: Line[] = [
    { label: `เงินเดือนทั้งปี${tag('salary')}`, value: about(input.salary), help: 'ยอดก่อนหักประกันสังคมและภาษี รวมจากเงินเดือนที่ลงไว้ เดือนที่ไม่ได้ลงใช้เงินเดือนที่ตั้งเป็นรายการประจำ' },
    { label: 'รายได้เสริม', value: about(freelance.gross), help: 'ค่าจ้างก่อนหักภาษีของงานที่ได้รับเงินในปีนี้ งานที่ยังไม่ได้เงินไม่นับ' },
    { label: 'รายได้ทั้งปี', value: about(r.income), strong: true, help: incomeHelp },
    {
      label: 'หักค่าใช้จ่าย', value: minus(r.expenses),
      help: input.freelanceType === 'service'
        ? 'กฎหมายให้หักได้ครึ่งหนึ่งของเงินเดือนรวมรายได้เสริม แต่ไม่เกิน 100,000 บาท ไม่ต้องมีใบเสร็จ'
        : 'เงินเดือนหักได้ครึ่งหนึ่งไม่เกิน 100,000 บาท ส่วนรายได้เสริมหักตามค่าใช้จ่ายจริงที่กรอก',
    },
    ...r.allowances.map((a): Line => ({
      label: `หัก${a.key === 'personal' ? 'ลดหย่อนส่วนตัว' : a.key === 'socialSecurity' ? `ประกันสังคม${tag('socialSecurity')}` : ALLOWANCE_LABEL[a.key]}`,
      value: minus(a.allowed),
      note: a.allowed < a.claimed ? `กรอก ${about(a.claimed)} ใช้ได้แค่นี้ตามเพดาน` : undefined,
      help: a.key === 'personal' ? 'ทุกคนได้ 60,000 บาท ไม่ต้องมีเอกสาร'
        : a.key === 'socialSecurity' ? `5% ของเงินเดือนแต่ละเดือน ปีนี้ไม่เกินเดือนละ ${about(rules.socialSecurityCap)}` : undefined,
    })),
    ...(input.donationDouble > 0 ? [{ label: 'หักเงินบริจาค 2 เท่า', value: minus(r.donationDouble), note: r.donationDouble < input.donationDouble * 2 ? 'ใช้ได้ไม่เกิน 10% ของเงินที่เหลือ' : undefined }] : []),
    ...(input.donation > 0 ? [{ label: 'หักเงินบริจาคทั่วไป', value: minus(r.donation), note: r.donation < input.donation ? 'ใช้ได้ไม่เกิน 10% ของเงินที่เหลือ' : undefined }] : []),
    { label: 'เงินที่ใช้คิดภาษี', value: about(r.netIncome), strong: true },
    { label: 'ภาษีทั้งปี', value: about(r.tax), strong: true, help: taxHelp },
    { label: own('salaryWithheld') ? 'นายจ้างหักจากเงินเดือนแล้ว (ปรับเอง)' : 'นายจ้างน่าจะหักจากเงินเดือนแล้ว', value: minus(input.salaryWithheld), help: withheldHelp },
    { label: 'ถูกหักจากรายได้เสริมแล้ว', value: minus(freelance.withheld), help: 'ภาษีหัก ณ ที่จ่าย (ปกติ 3%) ที่จดไว้ในแต่ละงาน' },
    ...(input.halfYearPaid > 0 ? [{ label: 'จ่ายภาษีครึ่งปีแล้ว', value: minus(input.halfYearPaid) }] : []),
    { label, value: about(r.balance), strong: true, help: balanceHelp },
  ];

  return (
    <>
      {rules.year !== year && <InfoNote tone="warn">แอปยังไม่มีกฎภาษีของปี {thaiYear(year)} ใช้กฎปี {thaiYear(rules.year)} ไปก่อน</InfoNote>}
      <StatGrid four aria-label="ภาษีโดยประมาณ" values={[r.income, r.balance, r.tax, input.salaryWithheld]}>
        <div data-testid="tax-income">
          <WithHelp help={incomeHelp}><StatCard label="รายได้ทั้งปี" value={about(r.income)} hint="เงินเดือน + รายได้เสริม" /></WithHelp>
        </div>
        <WithHelp help={taxHelp}><StatCard label="ภาษีทั้งปี" value={about(r.tax)} hint="รวมทุกรายได้" /></WithHelp>
        <div data-testid="tax-withheld">
          <WithHelp help={withheldHelp}><StatCard label={own('salaryWithheld') ? 'นายจ้างหักแล้ว' : 'นายจ้างน่าจะหักแล้ว'} value={about(input.salaryWithheld)} hint={own('salaryWithheld') ? 'ปรับเอง' : 'คิดจากเงินเดือน'} /></WithHelp>
        </div>
        <div data-testid="tax-balance">
          <WithHelp help={balanceHelp}><StatCard label={label} value={about(r.balance)} tone={more ? 'warn' : 'done'} hint={`ตอนยื่นภาษีปี ${thaiYear(year)}`} /></WithHelp>
        </div>
      </StatGrid>
      <InfoNote title="ตัวเลขคร่าวๆ จากที่จดไว้">
        <span data-testid="tax-notes">
          {guessedMonths > 0 && !own('salary') && `เงินเดือน ${guessedMonths} เดือนที่ไม่ได้ลงไว้ ใช้เงินเดือนที่จดไว้แทน `}
          {extras.length === 0 && 'ถ้ามีประกันชีวิต กองทุน ลูก หรือพ่อแม่ที่ดูแล กด "ปรับตัวเลข" เพิ่มได้ ภาษีจะน้อยลง '}
          {duty.required ? `รายได้ถึงเกณฑ์ต้องยื่น ภ.ง.ด.${duty.form} ภายใน 31 มี.ค. ${thaiYear(year + 1)}` : 'รายได้ยังไม่ถึงเกณฑ์ต้องยื่นแบบ'}
          {duty.halfYear && ` และต้องยื่น ภ.ง.ด.94 ภายใน 30 ก.ย. ${thaiYear(year)}`}
        </span>
      </InfoNote>
      <SectionCard title="ดูวิธีคิด" collapsible defaultOpen={false}>
        <dl className="-my-2" data-testid="tax-steps">
          {lines.map(({ label: name, value, help, note, strong }, i) => (
            <div key={i} className={cn('flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-sm', strong ? 'border-t border-ink/8 font-semibold text-ink' : 'text-ink-soft')}>
              <dt className="min-w-0 flex-1 basis-40">
                {name}
                {help && <HelpTip text={help} className="ml-1 align-text-bottom" />}
                {note && <span className="block text-xs font-normal text-warn-700">{note}</span>}
              </dt>
              <dd className="tabular-nums text-ink wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
      </SectionCard>
    </>
  );
}
