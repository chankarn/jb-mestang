import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Accordion } from '@/components/Accordion';
import { RadioGroup } from '@/components/Choice';
import { LoadingButton } from '@/components/Loading';
import { NumberInput } from '@/components/NumberInput';
import { Drawer } from '@/components/Overlay';
import { InfoNote } from '@/components/admin/kit';
import { toast } from '@/components/feedback';
import { Button, Field } from '@/components/ui';
import { saveTaxProfile } from '@/data/repo';
import type { TaxInput } from '@/domain/tax';
import type { Satang, TaxProfile } from '@/domain/types';
import { BahtField, optionalBahtSchema } from '@/features/shared/form';
import { useSave } from '@/features/shared/hooks';
import { formatBaht, toBaht } from '@/lib/money';
import { thaiYear } from '@/lib/thai-date';
import { AUTO_KEYS, COUNT_KEYS, COUNT_LABEL, COUNT_MAX, MONEY_KEYS, MONEY_LABEL, PROFILE_WORD, type AutoKey, type CountKey, type MoneyKey } from './fields';

/** ว่างหรือ 0 = ไม่มี */
const amount = z.number().nullable().transform((v) => v || null).pipe(optionalBahtSchema).transform((v): Satang => v ?? 0);
const people = z.number().nullable().transform((v) => v ?? 0).pipe(z.number().int('ใส่เป็นจำนวนเต็ม'));
/** ว่าง = ใช้ค่าที่แอปคิดให้ ต่างจาก 0 ที่ผู้ใช้ตั้งใจใส่ */
const auto = z.number().nullable().transform((v, ctx): Satang | null => {
  if (!v) return v;
  const r = optionalBahtSchema.safeParse(v);
  if (r.success) return r.data;
  ctx.addIssue({ code: 'custom', message: r.error.issues[0].message });
  return z.NEVER;
});

const schema = z.object({
  ...(Object.fromEntries(MONEY_KEYS.map((k) => [k, amount])) as Record<MoneyKey, typeof amount>),
  ...(Object.fromEntries(AUTO_KEYS.map((k) => [k, auto])) as Record<AutoKey, typeof auto>),
  ...(Object.fromEntries(COUNT_KEYS.map((k) => [k, people])) as Record<CountKey, typeof people>),
  freelanceType: z.enum(['service', 'business']),
  spouse: z.enum(['none', 'no_income', 'has_income']),
});
type Values = z.input<typeof schema>;

const GROUPS = {
  family: ['children', 'laterChildren', 'parents', 'disabledDependants'],
  funds: ['providentFund', 'lifeInsurance', 'healthInsurance', 'parentHealthInsurance', 'pensionInsurance', 'rmf', 'thaiEsg', 'nsf', 'homeLoanInterest', 'otherAllowance'],
  donation: ['donationDouble', 'donation'],
  freelance: ['freelanceCost', 'halfYearPaid'],
} as const;
type GroupId = keyof typeof GROUPS;
const GROUP_IDS = Object.keys(GROUPS) as GroupId[];

/** ค่าในฟอร์มเป็นบาท ช่องหลัก 3 ช่องเติมค่าที่แอปคิดให้ */
const valuesOf = (defaults: TaxInput, profile?: TaxProfile): Values => ({
  ...(Object.fromEntries(MONEY_KEYS.map((k) => [k, profile?.[k] ? toBaht(profile[k]) : null])) as Record<MoneyKey, number | null>),
  ...(Object.fromEntries(AUTO_KEYS.map((k) => [k, toBaht(profile?.[k] ?? defaults[k])])) as Record<AutoKey, number | null>),
  ...(Object.fromEntries(COUNT_KEYS.map((k) => [k, profile?.[k] ?? 0])) as Record<CountKey, number>),
  freelanceType: profile?.freelanceType ?? 'service',
  spouse: profile?.spouse ?? 'none',
});

export function TaxDrawer({ open, year, profile, defaults, freelance, onClose }: {
  open: boolean;
  year: number;
  profile?: TaxProfile;
  /** ค่าที่แอปคิดให้ในช่องที่ไม่ได้ปรับ */
  defaults: TaxInput;
  freelance: { gross: Satang; withheld: Satang };
  onClose: () => void;
}) {
  const { saving, run } = useSave();
  const form = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: valuesOf(defaults, profile),
  });
  const [opened, setOpened] = useState<string[]>(() =>
    GROUP_IDS.filter((id) => GROUPS[id].some((k) => profile?.[k]) || (id === 'family' && (profile?.spouse ?? 'none') !== 'none') || (id === 'freelance' && profile?.freelanceType === 'business')));
  const type = form.watch('freelanceType');
  const salary = form.watch('salary') ?? 0;
  // น้อยผิดปกติสำหรับทั้งปี น่าจะใส่ยอดเดือนเดียว
  const looksMonthly = salary > 0 && salary < Math.max(100_000, toBaht(defaults.salary) / 4);

  const submit = form.handleSubmit(
    (v) => {
      // เท่ากับที่แอปคิดให้ = ไม่ได้ปรับ เก็บเป็น null เพื่อให้เปลี่ยนตามข้อมูลใหม่
      const own = Object.fromEntries(AUTO_KEYS.map((k) => [k, v[k] === defaults[k] ? null : v[k]])) as Record<AutoKey, Satang | null>;
      if ((own.salaryWithheld ?? 0) + (own.socialSecurity ?? 0) + v.providentFund > (own.salary ?? defaults.salary)) {
        form.setError('salary', { message: 'ต้องไม่น้อยกว่ายอดที่ถูกหักรวมกัน (ภาษี ประกันสังคม กองทุน)' }, { shouldFocus: true });
        return;
      }
      return run(async () => {
        await saveTaxProfile({ year, ...v, ...own });
        onClose();
        toast.success(`บันทึกตัวเลขภาษีปี ${thaiYear(year)} แล้ว`);
      });
    },
    // ช่องที่ผิดอาจอยู่ในหัวข้อที่พับไว้
    () => setOpened([...GROUP_IDS]),
  );

  const money = (name: MoneyKey | AutoKey, hint?: string, help?: string) => <BahtField key={name} control={form.control} name={name} label={MONEY_LABEL[name]} hint={hint} help={help} />;
  const suggested = (name: AutoKey) => `แอปคิดให้ ${formatBaht(defaults[name])}`;
  const count = (name: CountKey, hint?: string) => (
    <Controller
      key={name}
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={COUNT_LABEL[name]} as="div" hint={hint} error={fieldState.error?.message}>
          <NumberInput aria-label={COUNT_LABEL[name]} value={field.value} onChange={field.onChange} min={0} max={COUNT_MAX[name]} precision={0} suffix="คน" />
        </Field>
      )}
    />
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`ปรับตัวเลขภาษีปี ${thaiYear(year)}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>
          <LoadingButton type="submit" form="tax-form" status={saving ? 'loading' : 'idle'}>บันทึก</LoadingButton>
        </>
      }
    >
      <form id="tax-form" onSubmit={submit} noValidate className="space-y-6">
        <p className="text-sm leading-relaxed text-ink-soft">แก้เฉพาะช่องที่รู้ตัวเลขจริง ช่องที่ไม่แก้หรือลบให้ว่าง แอปคิดให้และเปลี่ยนตามข้อมูลใหม่</p>
        <div className="space-y-5">
          {money('salary', `รวมทั้งปี ไม่ใช่ต่อเดือน${salary > 0 ? ` · เฉลี่ยเดือนละ ${formatBaht(Math.round((salary * 100) / 12))}` : ''} · ${suggested('salary')}`, 'รวมเงินเดือนกับโบนัสทั้งปี ก่อนหักภาษีและประกันสังคม แอปรวมจากเงินเดือนที่ลงไว้ และเติมเดือนที่ขาดด้วยเงินเดือนที่ตั้งไว้')}
          {looksMonthly && (
            <InfoNote tone="warn" title="ยอดนี้เป็นเงินเดือนเดือนเดียวหรือเปล่า">
              <span className="block">ถ้าได้เท่านี้ทุกเดือน ทั้งปีคือ {formatBaht(Math.round(salary * 1200))}</span>
              <Button type="button" variant="outline" size="sm" className="mt-2 h-11" onClick={() => form.setValue('salary', Math.round(salary * 1200) / 100, { shouldDirty: true })}>คูณ 12 ให้เลย</Button>
            </InfoNote>
          )}
          {money('salaryWithheld', suggested('salaryWithheld'), 'ยอดจริงอยู่ในสลิปเงินเดือนหรือใบทวิ 50 จากนายจ้าง ถ้าไม่ได้ถูกหักเลยให้ใส่ 0')}
          {money('socialSecurity', suggested('socialSecurity'), 'แอปคิด 5% ของเงินเดือนแต่ละเดือน ไม่เกินเพดาน ถ้าไม่ได้อยู่ในประกันสังคมให้ใส่ 0')}
        </div>
        <Accordion
          type="multiple"
          variant="flush"
          value={opened}
          onValueChange={setOpened}
          items={[
            {
              id: 'family',
              title: 'ครอบครัว',
              subtitle: 'คู่สมรส ลูก พ่อแม่',
              content: (
                <div className="space-y-5">
                  <Controller
                    control={form.control}
                    name="spouse"
                    render={({ field }) => (
                      <Field label="คู่สมรส (จดทะเบียน)" as="div">
                        <RadioGroup label="คู่สมรส" value={field.value} onChange={field.onChange} options={(['none', 'no_income', 'has_income'] as const).map((value) => ({ value, label: PROFILE_WORD[value] }))} />
                      </Field>
                    )}
                  />
                  {count('children')}
                  {count('laterChildren', 'ไม่ต้องนับซ้ำในช่องก่อนหน้า')}
                  {count('parents', 'อายุ 60 ปีขึ้นไปและมีเงินได้ไม่เกิน 30,000 บาทต่อปี พ่อแม่ของคู่สมรสนับได้เมื่อคู่สมรสไม่มีเงินได้')}
                  {count('disabledDependants')}
                </div>
              ),
            },
            {
              id: 'funds',
              title: 'ประกัน กองทุน และบ้าน',
              subtitle: 'ใส่ยอดที่จ่ายทั้งปี แอปตัดตามเพดานให้',
              content: (
                <div className="space-y-5">
                  {money('providentFund', 'เฉพาะส่วนที่หักจากเงินเดือน ไม่รวมส่วนที่นายจ้างสมทบ')}
                  {(['lifeInsurance', 'healthInsurance', 'parentHealthInsurance', 'pensionInsurance', 'rmf', 'thaiEsg', 'nsf', 'homeLoanInterest'] as const).map((k) => money(k))}
                  {money('otherAllowance', 'เช่น ค่าคลอดบุตร โซลาร์รูฟ แอปไม่รู้เพดานของรายการนี้ ให้กรอกเฉพาะยอดที่ใช้สิทธิ์ได้')}
                </div>
              ),
            },
            {
              id: 'donation',
              title: 'เงินบริจาค',
              subtitle: 'ใส่ยอดที่บริจาคจริง',
              content: (
                <div className="space-y-5">
                  {money('donationDouble', 'เช่น โรงพยาบาลรัฐและสถานศึกษา แอปคูณ 2 ให้')}
                  {money('donation', 'เช่น วัดและมูลนิธิ')}
                </div>
              ),
            },
            {
              id: 'freelance',
              title: 'วิธีคิดรายได้เสริม',
              subtitle: 'ปกติไม่ต้องแก้',
              content: (
                <div className="space-y-5">
                  <p className="text-xs leading-relaxed text-ink-mute">ปีนี้ได้รับ {formatBaht(freelance.gross)} ถูกหักภาษี {formatBaht(freelance.withheld)} แก้ยอดได้ที่หน้ารายได้เสริม</p>
                  <Controller
                    control={form.control}
                    name="freelanceType"
                    render={({ field }) => (
                      <RadioGroup
                        variant="card"
                        label="ประเภทรายได้เสริม"
                        value={field.value}
                        onChange={field.onChange}
                        options={[
                          { value: 'service', label: PROFILE_WORD.service, description: 'เช่น รับรีวิวหรือถ่ายงานเอง หักค่าใช้จ่ายเหมา 50% รวมกับเงินเดือนไม่เกิน 100,000 บาท' },
                          { value: 'business', label: PROFILE_WORD.business, description: 'เช่น มีลูกจ้างหรือต้นทุนหลัก หักค่าใช้จ่ายตามจริงและต้องเก็บหลักฐาน' },
                        ]}
                      />
                    )}
                  />
                  {type === 'business' && money('freelanceCost', 'รวมเฉพาะรายจ่ายที่มีหลักฐาน')}
                  {type === 'business' && money('halfYearPaid')}
                </div>
              ),
            },
          ]}
        />
        <Button type="button" variant="outline" onClick={() => { form.reset(valuesOf(defaults)); setOpened([]); }}>ใช้ค่าที่แอปคิดทั้งหมด</Button>
      </form>
    </Drawer>
  );
}
