import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Switch } from '@/components/Choice';
import { LoadingButton } from '@/components/Loading';
import { NumberInput } from '@/components/NumberInput';
import { Drawer } from '@/components/Overlay';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Select } from '@/components/Select';
import { toast } from '@/components/feedback';
import { Button, Field } from '@/components/ui';
import { useData } from '@/data/live';
import { saveJob } from '@/data/repo';
import type { Job, WorkStatus } from '@/domain/types';
import { BahtField, DateField, TextField, bahtSchema, nameSchema, noteSchema, optionalBahtSchema } from '@/features/shared/form';
import { useSave } from '@/features/shared/hooks';
import { formatBaht, parseBaht, toBaht, withholdingOf } from '@/lib/money';
import { WORK_STATUS } from './status';

export default function JobDrawer({ open, job, onClose }: { open: boolean; job?: Job; onClose: () => void }) {
  const { today } = useData();
  const { saving, run } = useSave();
  const [id] = useState(() => job?.id ?? crypto.randomUUID());

  const schema = useMemo(
    () => z
      .object({
        name: nameSchema('ชื่องาน', 100),
        gross: bahtSchema,
        workStatus: z.enum(['waiting', 'waiting_script', 'waiting_script_feedback', 'waiting_feedback', 'waiting_post', 'done', 'cancelled']),
        expectedDate: z.string(),
        taxed: z.boolean(),
        rate: z.number().nullable(),
        withheld: optionalBahtSchema,
        certificateReceived: z.boolean(),
        received: z.boolean(),
        receivedDate: z.string(),
        note: noteSchema,
      })
      .superRefine((v, ctx) => {
        if (v.taxed && v.withheld === null) ctx.addIssue({ code: 'custom', path: ['withheld'], message: 'กรอกยอดที่ถูกหัก' });
        if (v.taxed && v.withheld !== null && v.withheld >= v.gross) ctx.addIssue({ code: 'custom', path: ['withheld'], message: 'ยอดที่ถูกหักต้องน้อยกว่าค่าจ้าง' });
        if (v.received && !v.receivedDate) ctx.addIssue({ code: 'custom', path: ['receivedDate'], message: 'เลือกวันที่ได้รับเงิน' });
        if (v.received && v.receivedDate > today) ctx.addIssue({ code: 'custom', path: ['receivedDate'], message: 'เลือกวันที่ไม่เกินวันนี้' });
      }),
    [today],
  );
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: job?.name ?? '', gross: job ? toBaht(job.gross) : null, workStatus: job?.workStatus ?? 'waiting', expectedDate: job?.expectedDate ?? '',
      taxed: (job?.withheld ?? 0) > 0, rate: job && job.withheld > 0 ? (job.withholdingRateBp === null ? null : job.withholdingRateBp / 100) : 3,
      withheld: job && job.withheld > 0 ? toBaht(job.withheld) : null, certificateReceived: job?.certificateReceived ?? false,
      received: (job?.receivedDate ?? null) !== null, receivedDate: job?.receivedDate ?? today, note: job?.note ?? '',
    },
  });
  const { taxed, received, gross, withheld } = form.watch();

  /** คิดยอดหักใหม่จากอัตรา ถ้าอัตราว่างแปลว่าผู้ใช้กรอกยอดหักเอง */
  function recompute(grossBaht: number | null, rate: number | null) {
    const g = parseBaht(grossBaht ?? '');
    if (rate === null || !form.getValues('taxed')) return;
    form.setValue('withheld', g.ok ? toBaht(withholdingOf(g.value, Math.round(rate * 100))) : null, { shouldValidate: form.formState.isSubmitted });
  }

  const g = parseBaht(gross ?? '');
  const w = taxed ? parseBaht(withheld ?? '') : null;
  const net = g.ok ? g.value - (w?.ok ? w.value : 0) : null;

  const submit = form.handleSubmit((v) => run(async () => {
    await saveJob({
      id, name: v.name, gross: v.gross, workStatus: v.workStatus, expectedDate: v.expectedDate || null,
      receivedDate: v.received ? v.receivedDate : null,
      withheld: v.taxed ? (v.withheld ?? 0) : 0, withholdingRateBp: v.taxed && v.rate !== null ? Math.round(v.rate * 100) : null,
      certificateReceived: v.taxed && v.certificateReceived, note: v.note,
    });
    onClose();
    toast.success(job ? 'บันทึกงานแล้ว' : 'เพิ่มงานแล้ว');
  }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={job ? 'แก้งาน' : 'เพิ่มงาน'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>
          <LoadingButton type="submit" form="job-form" status={saving ? 'loading' : 'idle'}>บันทึก</LoadingButton>
        </>
      }
    >
      <form id="job-form" onSubmit={submit} noValidate className="space-y-5">
        <TextField control={form.control} name="name" label="ชื่องานหรือแคมเปญ" maxLength={100} />
        <BahtField control={form.control} name="gross" label="ค่าจ้าง" onEdit={(v) => recompute(v, form.getValues('rate'))} />
        <Controller
          control={form.control}
          name="workStatus"
          render={({ field }) => (
            <Field label="สถานะงาน" as="div">
              <Select aria-label="สถานะงาน" value={field.value} onChange={(e) => field.onChange(e.target.value as WorkStatus)}>
                {WORK_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
            </Field>
          )}
        />
        <DateField control={form.control} name="expectedDate" label="วันที่คาดว่าจะได้เงิน" hint="ไม่บังคับ ใส่แล้วแอปจะเตือนเมื่อเลยกำหนด" clearable />

        <div className="space-y-5 border-t border-ink/8 pt-5">
          <Controller
            control={form.control}
            name="taxed"
            render={({ field }) => (
              <Switch
                label="ถูกหักภาษี ณ ที่จ่าย"
                placement="start"
                className="w-full"
                checked={field.value}
                onChange={(e) => {
                  field.onChange(e.target.checked);
                  if (e.target.checked && form.getValues('withheld') === null) recompute(form.getValues('gross'), form.getValues('rate'));
                }}
              />
            )}
          />
          {taxed && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Controller
                  control={form.control}
                  name="rate"
                  render={({ field }) => (
                    <Field label="อัตรา" as="div">
                      <NumberInput
                        aria-label="อัตรา"
                        value={field.value}
                        min={0}
                        max={99}
                        suffix="%"
                        hideButtons
                        placeholder="กรอกเอง"
                        onChange={(v) => {
                          field.onChange(v);
                          recompute(form.getValues('gross'), v);
                        }}
                      />
                    </Field>
                  )}
                />
                <BahtField control={form.control} name="withheld" label="ยอดที่ถูกหัก" onEdit={() => form.setValue('rate', null)} />
              </div>
              <Controller
                control={form.control}
                name="certificateReceived"
                render={({ field }) => (
                  <Field label="ใบทวิ 50" as="div">
                    <SegmentedControl fullWidth label="ใบทวิ 50" value={field.value ? 'yes' : 'no'} onChange={(v) => field.onChange(v === 'yes')} options={[{ value: 'no', label: 'ยังไม่ได้' }, { value: 'yes', label: 'ได้แล้ว' }]} />
                  </Field>
                )}
              />
            </>
          )}
          <Controller
            control={form.control}
            name="received"
            render={({ field }) => <Switch label="ได้รับเงินแล้ว" placement="start" className="w-full" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />}
          />
          {received && <DateField control={form.control} name="receivedDate" label="วันที่ได้รับเงิน" />}
          <p className="flex items-baseline justify-between gap-3 rounded-xl bg-ink/4 px-4 py-3 text-sm text-ink-soft">
            ยอดสุทธิ <b data-testid="net" className="text-lg tabular-nums text-ink wrap-anywhere">{net === null ? '—' : formatBaht(net)}</b>
          </p>
        </div>
        <TextField control={form.control} name="note" label="หมายเหตุ" maxLength={500} multiline />
      </form>
    </Drawer>
  );
}
