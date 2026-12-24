import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { InfoNote, SectionCard } from '@/components/admin/kit';
import { RowMenu } from '@/components/admin/RowMenu';
import { RadioGroup, Switch } from '@/components/Choice';
import { EmptyState } from '@/components/EmptyState';
import { LoadingButton } from '@/components/Loading';
import { NumberInput } from '@/components/NumberInput';
import { Drawer } from '@/components/Overlay';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Select } from '@/components/Select';
import { confirmDialog, toast } from '@/components/feedback';
import { Button, Field } from '@/components/ui';
import { useData } from '@/data/live';
import { removeRecurring, saveRecurring, setRecurringEnabled } from '@/data/repo';
import { addMonths, monthOf } from '@/domain/dates';
import { isEnabled, planOccurrences, upcoming } from '@/domain/recurring';
import type { Kind, Month, Recurring } from '@/domain/types';
import { Amount, Page } from '@/features/shared/Page';
import { BahtField, TextField, bahtSchema, nameSchema } from '@/features/shared/form';
import { useDialog, useSave } from '@/features/shared/hooks';
import { toBaht } from '@/lib/money';
import { thaiDate, thaiMonth } from '@/lib/thai-date';

/** ตัวเลือกเดือนในช่วง โดยรวมค่าที่บันทึกไว้เดิมแม้อยู่นอกช่วง */
function monthOptions(from: Month, count: number, keep?: Month | null): Month[] {
  const list = Array.from({ length: count }, (_, i) => addMonths(from, i));
  return keep && !list.includes(keep) ? [...list, keep].sort() : list;
}

function RecurringDrawer({ open, rule, onClose }: { open: boolean; rule?: Recurring; onClose: () => void }) {
  const { today, transactions, sortedCategories } = useData();
  const { saving, run } = useSave();
  const [id] = useState(() => rule?.id ?? crypto.randomUUID());
  const now = monthOf(today);
  const earliest = addMonths(now, -24);

  const schema = useMemo(
    () => z
      .object({
        name: nameSchema('ชื่อรายการ', 100),
        kind: z.enum(['income', 'expense']),
        amountMode: z.enum(['fixed', 'variable']),
        amount: bahtSchema,
        categoryId: z.string().min(1, 'เลือกหมวด'),
        day: z.number('กรอกวันที่ 1–31').int('กรอกวันที่ 1–31').min(1, 'กรอกวันที่ 1–31').max(31, 'กรอกวันที่ 1–31').nullable().refine((d) => d !== null, 'กรอกวันที่ 1–31'),
        startMonth: z.string(),
        endMonth: z.string(),
      })
      .refine((v) => !v.endMonth || v.endMonth >= v.startMonth, { path: ['endMonth'], message: 'เดือนสิ้นสุดต้องไม่ก่อนเดือนที่เริ่ม' }),
    [],
  );
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: rule?.name ?? '', kind: rule?.kind ?? 'expense', amountMode: rule?.amountMode ?? 'fixed', amount: rule ? toBaht(rule.amount) : null,
      categoryId: rule?.categoryId ?? '', day: rule?.day ?? null, startMonth: rule?.startMonth ?? now, endMonth: rule?.endMonth ?? '',
    },
  });
  const v = form.watch();

  // รายการที่จะเกิดทันทีเมื่อบันทึก คำนวณด้วยฟังก์ชันเดียวกับที่ลงจริง
  const due = v.day !== null && v.day >= 1 && v.day <= 31
    ? planOccurrences(
        [{ id, updatedAt: 0, touched: true, deletedAt: null, name: v.name, kind: v.kind, amount: 1, categoryId: v.categoryId, day: v.day, startMonth: v.startMonth, endMonth: v.endMonth || null, amountMode: v.amountMode, pauses: rule?.pauses ?? [] }],
        new Set(transactions.map((t) => t.id)),
        today,
      )
    : [];

  const submit = form.handleSubmit((x) => run(async () => {
    await saveRecurring({ id, name: x.name, kind: x.kind, amount: x.amount, amountMode: x.amountMode, categoryId: x.categoryId, day: x.day!, startMonth: x.startMonth, endMonth: x.endMonth || null });
    onClose();
    toast.success(rule ? 'บันทึกแล้ว' : 'เพิ่มรายการประจำแล้ว', due.length ? { description: x.amountMode === 'variable' ? `มี ${due.length} รายการรอยืนยันยอด` : `ลงให้แล้ว ${due.length} รายการ` } : undefined);
  }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={rule ? 'แก้รายการประจำ' : 'เพิ่มรายการประจำ'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>
          <LoadingButton type="submit" form="recurring-form" status={saving ? 'loading' : 'idle'}>บันทึก</LoadingButton>
        </>
      }
    >
      <form id="recurring-form" onSubmit={submit} noValidate className="space-y-5">
        <Controller
          control={form.control}
          name="kind"
          render={({ field }) => (
            <SegmentedControl<Kind>
              fullWidth
              label="ประเภท"
              value={field.value}
              onChange={(k) => {
                field.onChange(k);
                form.setValue('categoryId', '');
              }}
              options={[{ value: 'expense', label: 'รายจ่าย' }, { value: 'income', label: 'รายรับ' }]}
            />
          )}
        />
        <TextField control={form.control} name="name" label="ชื่อรายการ" maxLength={100} placeholder="เช่น ค่าไฟ" />
        <Controller
          control={form.control}
          name="amountMode"
          render={({ field }) => (
            <Field label="แบบยอด" as="div">
              <RadioGroup
                label="แบบยอด"
                variant="card"
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: 'fixed', label: 'ยอดเท่ากันทุกเดือน', description: 'ลงให้เองเมื่อถึงวัน เช่น เงินเดือน ค่าเช่า' },
                  { value: 'variable', label: 'ยอดไม่แน่นอน', description: 'ถึงวันแล้วรอให้ใส่ยอดจริงก่อน เช่น ค่าน้ำ ค่าไฟ' },
                ]}
              />
            </Field>
          )}
        />
        <BahtField control={form.control} name="amount" label={v.amountMode === 'variable' ? 'ยอดประมาณ' : 'จำนวนเงิน'} />
        <Controller
          control={form.control}
          name="categoryId"
          render={({ field, fieldState }) => (
            <Field label="หมวด" as="div" error={fieldState.error?.message}>
              <Select aria-label="หมวด" value={field.value} placeholder="เลือกหมวด" onChange={(e) => field.onChange(e.target.value)}>
                {sortedCategories.filter((c) => c.kind === v.kind && (!c.hidden || c.id === rule?.categoryId)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="day"
          render={({ field, fieldState }) => (
            <Field label="ทุกวันที่" as="div" error={fieldState.error?.message} hint={v.day !== null && v.day > 28 ? 'เดือนที่สั้นกว่าใช้วันสุดท้ายของเดือน' : undefined}>
              <NumberInput aria-label="ทุกวันที่" value={field.value} onChange={field.onChange} min={1} max={31} placeholder="1–31" suffix="ของเดือน" hideButtons />
            </Field>
          )}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Controller
            control={form.control}
            name="startMonth"
            render={({ field }) => (
              <Field label="เริ่มเดือน" as="div">
                <Select aria-label="เริ่มเดือน" value={field.value} onChange={(e) => field.onChange(e.target.value)}>
                  {monthOptions(earliest, 37, rule?.startMonth).map((m) => <option key={m} value={m}>{thaiMonth(m)}</option>)}
                </Select>
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="endMonth"
            render={({ field, fieldState }) => (
              <Field label="ถึงเดือน" as="div" error={fieldState.error?.message}>
                <Select aria-label="ถึงเดือน" value={field.value} onChange={(e) => field.onChange(e.target.value)}>
                  <option value="">ไม่มีกำหนด</option>
                  {monthOptions(v.startMonth, 60, rule?.endMonth).map((m) => <option key={m} value={m}>{thaiMonth(m)}</option>)}
                </Select>
              </Field>
            )}
          />
        </div>
        {due.length > 0 && (
          <InfoNote title={v.amountMode === 'variable' ? `จะมีรายการรอยืนยันยอดทันที ${due.length} รายการ` : `จะลงให้ทันที ${due.length} รายการ`}>
            {due.length > 3 ? `ตั้งแต่ ${thaiDate(due[0].date)} ถึง ${thaiDate(due[due.length - 1].date)}` : `วันที่ ${due.map((d) => thaiDate(d.date)).join(', ')}`}
          </InfoNote>
        )}
        {rule && <p className="text-xs text-ink-mute">การแก้มีผลกับรอบที่ยังไม่ลง รายการที่ลงไปแล้วไม่เปลี่ยน</p>}
      </form>
    </Drawer>
  );
}

export default function RecurringPage() {
  const { today, recurring, categoryName } = useData();
  const form = useDialog<Recurring>();
  const { run } = useSave();
  const live = recurring.filter((r) => r.deletedAt === null).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name, 'th'));

  function nextText(rule: Recurring): string {
    if (!isEnabled(rule)) return 'ปิดอยู่';
    if (rule.endMonth !== null && rule.endMonth < monthOf(today)) return 'สิ้นสุดแล้ว';
    if (rule.startMonth > monthOf(today)) return `เริ่ม ${thaiMonth(rule.startMonth)}`;
    const next = upcoming([rule], today, 62)[0];
    return next ? `รอบถัดไป ${thaiDate(next.date)}` : 'สิ้นสุดแล้ว';
  }

  async function remove(rule: Recurring) {
    if (!(await confirmDialog(`ลบ "${rule.name}"?`, { description: 'รายการที่ลงไปแล้วยังอยู่ และจะไม่ลงรอบใหม่', confirmLabel: 'ลบ', danger: true }))) return;
    await run(async () => {
      await removeRecurring(rule.id, today);
      toast.success('ลบรายการประจำแล้ว');
    });
  }

  const section = (kind: Kind, title: string) => {
    const rules = live.filter((r) => r.kind === kind);
    if (rules.length === 0) return null;
    return (
      <SectionCard title={title}>
        <ul className="-my-3 divide-y divide-ink/6">
          {rules.map((rule) => (
            <li key={rule.id} data-testid="rule" className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink wrap-anywhere">{rule.name}</p>
                <p className="text-xs text-ink-mute">ทุกวันที่ {rule.day} · {categoryName(rule.categoryId)} · {nextText(rule)}</p>
                <p className="mt-0.5 text-sm"><Amount kind={kind} value={rule.amount} />{rule.amountMode === 'variable' && <span className="text-xs text-ink-mute"> โดยประมาณ</span>}</p>
              </div>
              <Switch aria-label={`เปิดใช้งาน ${rule.name}`} checked={isEnabled(rule)} onChange={(e) => {
                const on = e.target.checked;
                void run(async () => {
                  await setRecurringEnabled(rule.id, on, today);
                  toast.success(on ? `เปิด ${rule.name} แล้ว` : `ปิด ${rule.name} แล้ว`, { description: on ? 'รอบที่ผ่านไประหว่างที่ปิดจะไม่ลงย้อนหลัง' : 'รายการที่ลงไปแล้วยังอยู่' });
                });
              }} />
              <RowMenu
                label={`จัดการ ${rule.name}`}
                items={[
                  { label: 'แก้ไข', icon: <Pencil size={15} />, onClick: () => form.show(rule) },
                  { label: 'ลบ', icon: <Trash2 size={15} />, danger: true, onClick: () => void remove(rule) },
                ]}
              />
            </li>
          ))}
        </ul>
      </SectionCard>
    );
  };

  return (
    <Page title="รายการประจำ" description="แอปลงรายการให้เมื่อเปิดแอปในวันที่ถึงกำหนดหรือหลังจากนั้น" actions={<Button onClick={() => form.show()}><Plus size={18} /> เพิ่มรายการประจำ</Button>}>
      {live.length === 0 ? (
        <EmptyState kind="first" card title="ยังไม่มีรายการประจำ" description="ตั้งเงินเดือน ค่าเช่า หรือค่าน้ำค่าไฟครั้งเดียว แล้วแอปจะลงให้ทุกเดือน" action={<Button onClick={() => form.show()}><Plus size={18} /> เพิ่มรายการประจำ</Button>} />
      ) : (
        <>
          {section('income', 'รายรับประจำ')}
          {section('expense', 'รายจ่ายประจำ')}
        </>
      )}
      {form.key > 0 && <RecurringDrawer key={form.key} open={form.open} rule={form.value} onClose={form.close} />}
    </Page>
  );
}
