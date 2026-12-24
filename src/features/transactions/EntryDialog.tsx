import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Collapse } from '@/components/Accordion';
import { RadioGroup } from '@/components/Choice';
import { LoadingButton } from '@/components/Loading';
import { Dialog } from '@/components/Overlay';
import { SegmentedControl } from '@/components/SegmentedControl';
import { toast } from '@/components/feedback';
import { Button, Field } from '@/components/ui';
import { useData } from '@/data/live';
import { removeTransaction, saveTransaction } from '@/data/repo';
import { monthOf } from '@/domain/dates';
import { buildLedger, budgetStatus } from '@/domain/ledger';
import type { Kind, Transaction } from '@/domain/types';
import { BahtField, DateField, TextField, bahtSchema, noteSchema } from '@/features/shared/form';
import { useSave } from '@/features/shared/hooks';
import { formatBaht, toBaht } from '@/lib/money';

const RANK = { ok: 0, near: 1, over: 2 };

export default function EntryDialog({ open, entry, onClose }: { open: boolean; entry?: Transaction; onClose: () => void }) {
  const { today, transactions, jobs, categories, sortedCategories, categoryName } = useData();
  const { saving, run } = useSave();
  // รหัสตายตัวต่อการเปิดฟอร์มหนึ่งครั้ง: ส่งซ้ำก็ได้รายการเดียว
  const [id] = useState(() => entry?.id ?? crypto.randomUUID());
  const confirming = entry?.status === 'pending';
  const [more, setMore] = useState(entry !== undefined && !confirming);

  const schema = useMemo(
    () => z.object({
      kind: z.enum(['income', 'expense']),
      amount: bahtSchema,
      categoryId: z.string().min(1, 'เลือกหมวด'),
      date: z.string().min(1, 'เลือกวันที่').refine((d) => d <= today, 'เลือกวันที่ไม่เกินวันนี้'),
      name: z.string().trim().max(100, 'ชื่อยาวได้ไม่เกิน 100 ตัวอักษร'),
      note: noteSchema,
    }),
    [today],
  );
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: entry?.kind ?? 'expense', amount: entry ? toBaht(entry.amount) : null, categoryId: entry?.categoryId ?? '',
      date: entry?.date ?? today, name: entry?.name ?? '', note: entry?.note ?? '',
    },
  });
  const kind = form.watch('kind');
  const options = sortedCategories.filter((c) => c.kind === kind && (!c.hidden || c.id === entry?.categoryId));

  /** ข้อความเมื่อรายการนี้ทำให้หมวดข้ามเกณฑ์งบ */
  function budgetNotice(row: Pick<Transaction, 'amount' | 'categoryId' | 'date' | 'kind'>): string | null {
    if (row.kind !== 'expense') return null;
    const month = monthOf(row.date);
    const find = (rows: Transaction[]) => budgetStatus(buildLedger(rows, jobs), categories, month).find((b) => b.categoryId === row.categoryId);
    const before = find(transactions);
    const others = transactions.filter((t) => t.id !== id);
    const after = find([...others, { ...row, id, updatedAt: 0, touched: true, deletedAt: null, name: '', note: '', status: 'posted', recurringId: null }]);
    if (!before || !after || RANK[after.level] <= RANK[before.level]) return null;
    const name = categoryName(row.categoryId);
    return after.level === 'over' ? `หมวด${name}เกินงบ ${formatBaht(after.spent - after.budget)}` : `หมวด${name}ใกล้เต็มงบ ใช้ไป ${Math.floor((after.spent * 100) / after.budget)}%`;
  }

  const submit = form.handleSubmit(
    (v) => run(async () => {
      const notice = budgetNotice(v);
      await saveTransaction({ ...v, id, status: 'posted', recurringId: entry?.recurringId ?? null });
      onClose();
      const done = confirming ? 'ยืนยันยอดแล้ว' : 'บันทึกแล้ว';
      if (notice) toast.warning(notice, { description: done });
      else toast.success(done);
    }),
    // ช่องที่ผิดอาจซ่อนอยู่ใต้ "เพิ่มรายละเอียด"
    (errors) => (errors.date || errors.name || errors.note) && setMore(true),
  );

  const skip = () => run(async () => {
    const undo = await removeTransaction(id);
    onClose();
    toast.success('ข้ามเดือนนี้แล้ว', { duration: 6000, action: { label: 'เลิกทำ', onClick: () => void undo() } });
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={confirming ? `ยืนยันยอด: ${entry.name}` : entry ? 'แก้รายการ' : 'จดรายการ'}
      description={confirming ? `ยอดประมาณ ${formatBaht(entry.amount)} แก้เป็นยอดจริงแล้วยืนยัน` : undefined}
      footer={
        <>
          {confirming ? <Button variant="outline" disabled={saving} onClick={skip}>ข้ามเดือนนี้</Button> : <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>}
          <LoadingButton type="submit" form="entry-form" status={saving ? 'loading' : 'idle'}>{confirming ? 'ยืนยัน' : 'บันทึก'}</LoadingButton>
        </>
      }
    >
      <form id="entry-form" onSubmit={submit} noValidate className="space-y-5">
        {!confirming && (
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <SegmentedControl<Kind>
                fullWidth
                label="ประเภท"
                value={field.value}
                onChange={(v) => {
                  field.onChange(v);
                  form.setValue('categoryId', '');
                }}
                options={[{ value: 'expense', label: 'รายจ่าย' }, { value: 'income', label: 'รายรับ' }]}
              />
            )}
          />
        )}
        <BahtField control={form.control} name="amount" label="จำนวนเงิน" big />
        <Controller
          control={form.control}
          name="categoryId"
          render={({ field, fieldState }) => (
            <Field label="หมวด" as="div" error={fieldState.error?.message}>
              <RadioGroup
                label="หมวด"
                variant="card"
                className="grid-cols-2 sm:grid-cols-3"
                value={field.value || null}
                onChange={field.onChange}
                options={options.map((c) => ({ value: c.id, label: c.name }))}
              />
            </Field>
          )}
        />
        <Button variant="ghost" size="sm" className="h-11" aria-expanded={more} onClick={() => setMore((m) => !m)} type="button">
          {more ? 'ซ่อนรายละเอียด' : 'เพิ่มรายละเอียด'}
        </Button>
        <Collapse open={more}>
          <div className="space-y-5 px-1 pb-1">
            <DateField control={form.control} name="date" label="วันที่" />
            <TextField control={form.control} name="name" label="ชื่อรายการ" maxLength={100} placeholder="เช่น ข้าวกลางวัน" />
            <TextField control={form.control} name="note" label="หมายเหตุ" maxLength={500} multiline />
          </div>
        </Collapse>
      </form>
    </Dialog>
  );
}
