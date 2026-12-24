import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { RowMenu } from '@/components/admin/RowMenu';
import { LoadingButton } from '@/components/Loading';
import { Dialog } from '@/components/Overlay';
import { StatusBadge } from '@/components/StatusBadge';
import { Tabs } from '@/components/Tabs';
import { toast } from '@/components/feedback';
import { Button, Card, Progress } from '@/components/ui';
import { useData } from '@/data/live';
import { saveCategory } from '@/data/repo';
import { PROTECTED_CATEGORIES } from '@/data/seed';
import { budgetStatus } from '@/domain/ledger';
import type { Category, Kind } from '@/domain/types';
import { MonthNav, Page } from '@/features/shared/Page';
import { BahtField, TextField, nameSchema, optionalBahtSchema } from '@/features/shared/form';
import { useDialog, useFilters, useMonth, useSave } from '@/features/shared/hooks';
import { formatBaht, toBaht } from '@/lib/money';

const schema = z.object({ name: nameSchema('ชื่อหมวด', 40), monthlyBudget: optionalBahtSchema });

function CategoryDialog({ open, kind, category, onClose }: { open: boolean; kind: Kind; category?: Category; onClose: () => void }) {
  const { saving, run } = useSave();
  const [id] = useState(() => category?.id ?? crypto.randomUUID());
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: category?.name ?? '', monthlyBudget: category?.monthlyBudget ? toBaht(category.monthlyBudget) : null },
  });
  const submit = form.handleSubmit((v) => run(async () => {
    const r = await saveCategory({ id, kind, name: v.name, monthlyBudget: kind === 'expense' ? v.monthlyBudget : null, hidden: category?.hidden ?? false });
    if (!r.ok) {
      form.setError('name', { message: 'มีหมวดชื่อนี้แล้ว ใช้ชื่ออื่น' });
      return;
    }
    onClose();
    toast.success(category ? 'บันทึกหมวดแล้ว' : 'เพิ่มหมวดแล้ว');
  }));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={category ? 'แก้หมวด' : kind === 'expense' ? 'เพิ่มหมวดรายจ่าย' : 'เพิ่มหมวดรายรับ'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>
          <LoadingButton type="submit" form="category-form" status={saving ? 'loading' : 'idle'}>บันทึก</LoadingButton>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate className="space-y-5">
        <TextField control={form.control} name="name" label="ชื่อหมวด" maxLength={40} />
        {kind === 'expense' && <BahtField control={form.control} name="monthlyBudget" label="งบต่อเดือน" hint="ใช้กับทุกเดือน เว้นว่างถ้าไม่ตั้งงบ" placeholder="ไม่มีงบ" />}
      </form>
    </Dialog>
  );
}

export default function Categories() {
  const { today, ledger, categories, sortedCategories } = useData();
  const { month, setMonth } = useMonth(today);
  const { get, set } = useFilters();
  const kind: Kind = get('tab') === 'income' ? 'income' : 'expense';
  const form = useDialog<Category>();
  const { run } = useSave();
  const status = new Map(budgetStatus(ledger, categories, month).map((b) => [b.categoryId, b]));
  const rows = sortedCategories.filter((c) => c.kind === kind).sort((a, b) => Number(a.hidden) - Number(b.hidden));

  const toggle = (c: Category) => run(async () => {
    const r = await saveCategory({ ...c, hidden: !c.hidden });
    if (r.ok) toast.success(c.hidden ? `แสดงหมวด${c.name}แล้ว` : `ซ่อนหมวด${c.name}แล้ว`, c.hidden ? undefined : { description: 'รายการเดิมยังแสดงชื่อหมวดนี้' });
  });

  return (
    <Page
      title="หมวดและงบ"
      actions={
        <>
          {kind === 'expense' && <MonthNav month={month} today={today} onChange={setMonth} />}
          <Button onClick={() => form.show()}><Plus size={18} /> เพิ่มหมวด</Button>
        </>
      }
    >
      <Tabs<Kind> aria-label="ประเภทหมวด" value={kind} onChange={(v) => set({ tab: v === 'income' ? v : '' })} items={[{ key: 'expense', label: 'รายจ่าย' }, { key: 'income', label: 'รายรับ' }]} />
      <Card className="p-0">
        <ul className="divide-y divide-ink/6">
          {rows.map((c) => {
            const b = status.get(c.id);
            const percent = b ? Math.floor((b.spent * 100) / b.budget) : 0;
            return (
              <li key={c.id} data-testid="category" className="flex items-center gap-3 py-3 pl-5 pr-2">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-medium text-ink wrap-anywhere">{c.name}</span>
                    {c.hidden && <StatusBadge status="ซ่อนอยู่" />}
                    {b?.level === 'near' && <StatusBadge status="ใกล้เต็ม" className="bg-warn-50 text-warn-700" />}
                    {b?.level === 'over' && <StatusBadge status={`เกินงบ ${formatBaht(b.spent - b.budget)}`} className="bg-danger-50 text-danger-700" />}
                  </div>
                  {b ? (
                    <>
                      <Progress percent={percent} />
                      <p className="text-xs text-ink-mute">ใช้ไป {formatBaht(b.spent)} จาก {formatBaht(b.budget)} ({percent}%)</p>
                    </>
                  ) : (
                    kind === 'expense' && <p className="text-xs text-ink-mute">ไม่มีงบ</p>
                  )}
                </div>
                <RowMenu
                  label={`จัดการหมวด ${c.name}`}
                  items={[
                    { label: kind === 'expense' ? 'แก้ชื่อและงบ' : 'แก้ชื่อ', icon: <Pencil size={15} />, onClick: () => form.show(c) },
                    { label: c.hidden ? 'แสดงหมวดนี้' : 'ซ่อนหมวดนี้', icon: c.hidden ? <Eye size={15} /> : <EyeOff size={15} />, hidden: PROTECTED_CATEGORIES.has(c.id) && !c.hidden, onClick: () => void toggle(c) },
                  ]}
                />
              </li>
            );
          })}
        </ul>
      </Card>
      {form.key > 0 && <CategoryDialog key={form.key} open={form.open} kind={kind} category={form.value} onClose={form.close} />}
    </Page>
  );
}
