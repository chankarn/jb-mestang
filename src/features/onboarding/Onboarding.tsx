import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { InfoNote } from '@/components/admin/kit';
import { RadioGroup } from '@/components/Choice';
import { LoadingButton } from '@/components/Loading';
import { NumberInput } from '@/components/NumberInput';
import { Stepper } from '@/components/Stepper';
import { ThemeToggle } from '@/components/ThemeProvider';
import { Button, Card, Field } from '@/components/ui';
import { db } from '@/data/db';
import { saveRecurring, saveSettings } from '@/data/repo';
import { monthOf, toISODate } from '@/domain/dates';
import { ImportPanel } from '@/features/backup/ImportPanel';
import { BahtField, bahtSchema, signedBahtSchema } from '@/features/shared/form';
import { useSave } from '@/features/shared/hooks';
import { isIPhone, isInstalled } from '@/platform/install';
import { requestPersistentStorage } from '@/platform/storage';

const schema = z.object({ openingBalance: signedBahtSchema, salary: bahtSchema, day: z.number('กรอกวันที่ 1–31').int('กรอกวันที่ 1–31').min(1, 'กรอกวันที่ 1–31').max(31, 'กรอกวันที่ 1–31') });
const openingOnly = z.object({ openingBalance: signedBahtSchema });
type In = { openingBalance: number | null; salary: number | null; day: number };

function StartForm({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate();
  const { saving, run } = useSave();
  const form = useForm<In, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { openingBalance: null, salary: null, day: 25 } });
  const day = form.watch('day');
  const dayError = form.formState.errors.day?.message;

  async function finish(openingBalance: number, salary?: { amount: number; day: number }) {
    // ตั้งค่าเป็นขั้นสุดท้าย: ถ้าล้มก่อนหน้านี้จะยังอยู่หน้าเริ่มใช้งาน และรหัสคงที่ทำให้กดใหม่ไม่เกิดเงินเดือนซ้ำ
    if (salary) {
      await saveRecurring({ id: 'salary-first', name: 'เงินเดือน', kind: 'income', amount: salary.amount, amountMode: 'fixed', categoryId: 'cat:salary', day: salary.day, startMonth: monthOf(toISODate(new Date())), endMonth: null });
    }
    void requestPersistentStorage();
    navigate('/', { replace: true });
    await saveSettings({ openingBalance, displayName: '' });
  }
  const submit = form.handleSubmit((v) => run(() => finish(v.openingBalance, { amount: v.salary, day: v.day })));
  const skip = () => {
    const r = openingOnly.safeParse(form.getValues());
    if (!r.success) {
      form.setError('openingBalance', { message: r.error.issues[0].message });
      return;
    }
    void run(() => finish(r.data.openingBalance));
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <BahtField control={form.control} name="openingBalance" label="ตอนนี้มีเงินอยู่เท่าไร" hint="เว้นว่างได้ แก้ทีหลังในหน้าตั้งค่า" />
      <BahtField control={form.control} name="salary" label="เงินเดือนก่อนหักประกันสังคม" />
      <Field label="เงินเดือนออกทุกวันที่" as="div" error={dayError} hint="ถึงวันแล้วแอปลงรายรับให้เอง">
        <NumberInput aria-label="เงินเดือนออกทุกวันที่" value={day ?? null} min={1} max={31} suffix="ของเดือน" hideButtons onChange={(v) => form.setValue('day', v as number, { shouldValidate: form.formState.isSubmitted })} />
      </Field>
      <div className="flex flex-wrap gap-2 pt-2">
        <LoadingButton type="submit" status={saving ? 'loading' : 'idle'}>เริ่มใช้งาน</LoadingButton>
        <Button variant="ghost" disabled={saving} onClick={skip}>ข้ามเงินเดือน</Button>
        <Button variant="ghost" className="bg-transparent" disabled={saving} onClick={onBack}>ย้อนกลับ</Button>
      </div>
    </form>
  );
}

export default function Onboarding() {
  const [step, setStep] = useState(() => (isInstalled() ? 1 : 0));
  const [choice, setChoice] = useState<string>('new');
  useEffect(() => {
    document.title = 'เริ่มใช้งาน · มีตังค์';
  }, []);

  // ไฟล์จากอีกเครื่องอาจไม่มีการตั้งค่า ต้องสร้างให้ ไม่งั้นค้างที่หน้านี้
  async function imported() {
    if (!(await db.settings.get('settings'))) await saveSettings({ openingBalance: 0, displayName: '' });
  }

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 py-8 sm:py-14">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">มีตังค์</h1>
          <p className="mt-1 text-sm text-ink-mute">จดรายรับรายจ่าย ข้อมูลอยู่ในเครื่องนี้เท่านั้น</p>
        </div>
        <ThemeToggle />
      </div>
      <Stepper current={step} steps={[{ title: 'ติดตั้ง' }, { title: 'เริ่มต้น' }, { title: 'ข้อมูล' }]} onStepClick={setStep} />
      <Card className="mt-6 space-y-5 p-6">
        {step === 0 && (
          <>
            <h2 className="text-xl font-semibold text-ink">ติดตั้งแอปก่อนเริ่มจด</h2>
            <p className="text-sm text-ink-soft">
              {isIPhone() ? 'แตะปุ่มแชร์ใน Safari เลือก "เพิ่มไปยังหน้าจอโฮม" แล้วเปิดจากไอคอนมีตังค์' : 'ใน Safari บน Mac เลือกเมนู ไฟล์ > เพิ่มไปยัง Dock ส่วน Chrome กดไอคอนติดตั้งในแถบที่อยู่'}
            </p>
            <InfoNote tone="warn" title="ทำไมต้องติดตั้งก่อน">ข้อมูลในเบราว์เซอร์กับในแอปที่ติดตั้งแล้วเป็นคนละชุด ถ้าจดในเบราว์เซอร์ไว้ก่อน ต้องส่งออกแล้วนำเข้าในแอปอีกครั้ง</InfoNote>
            <Button variant="outline" onClick={() => setStep(1)}>ใช้ในเบราว์เซอร์ต่อ</Button>
          </>
        )}
        {step === 1 && (
          <>
            <h2 className="text-xl font-semibold text-ink">อยากเริ่มแบบไหน</h2>
            <RadioGroup
              label="วิธีเริ่มต้น"
              variant="card"
              value={choice}
              onChange={setChoice}
              options={[
                { value: 'new', label: 'เริ่มใหม่', description: 'ใส่เงินที่มีและเงินเดือน แล้วเริ่มจดได้เลย' },
                { value: 'import', label: 'นำข้อมูลมาจากอีกเครื่อง', description: 'ใช้ไฟล์ที่ส่งออกจากแอปนี้' },
              ]}
            />
            <Button onClick={() => setStep(2)}>ต่อไป</Button>
          </>
        )}
        {step === 2 && (choice === 'new' ? <StartForm onBack={() => setStep(1)} /> : (
          <>
            <h2 className="text-xl font-semibold text-ink">เลือกไฟล์จากอีกเครื่อง</h2>
            <ImportPanel onDone={() => void imported()} />
            <Button variant="ghost" className="bg-transparent" onClick={() => setStep(1)}>ย้อนกลับ</Button>
          </>
        ))}
      </Card>
    </main>
  );
}
