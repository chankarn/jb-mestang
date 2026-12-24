import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDownToLine, ArrowUpFromLine, History, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { RowMenu } from '@/components/admin/RowMenu';
import { EmptyState } from '@/components/EmptyState';
import { LoadingButton } from '@/components/Loading';
import { Dialog, Drawer } from '@/components/Overlay';
import { ProgressRing } from '@/components/ProgressRing';
import { StatusBadge } from '@/components/StatusBadge';
import { confirmDialog, toast } from '@/components/feedback';
import { Button, Card } from '@/components/ui';
import { useData } from '@/data/live';
import { moveGoalMoney, removeGoal, saveGoal } from '@/data/repo';
import { goalProgress } from '@/domain/goals';
import type { Goal } from '@/domain/types';
import { Amount, Page } from '@/features/shared/Page';
import { BahtField, DateField, TextField, bahtSchema, nameSchema } from '@/features/shared/form';
import { useDialog, useSave } from '@/features/shared/hooks';
import { formatBaht, toBaht } from '@/lib/money';
import { thaiDate } from '@/lib/thai-date';

const goalSchema = z.object({ name: nameSchema('ชื่อเป้า', 100), target: bahtSchema, targetDate: z.string() });

function GoalDialog({ open, goal, onClose }: { open: boolean; goal?: Goal; onClose: () => void }) {
  const { saving, run } = useSave();
  const [id] = useState(() => goal?.id ?? crypto.randomUUID());
  const form = useForm<z.input<typeof goalSchema>, unknown, z.output<typeof goalSchema>>({
    resolver: zodResolver(goalSchema),
    defaultValues: { name: goal?.name ?? '', target: goal ? toBaht(goal.target) : null, targetDate: goal?.targetDate ?? '' },
  });
  const submit = form.handleSubmit((v) => run(async () => {
    await saveGoal({ id, name: v.name, target: v.target, targetDate: v.targetDate || null });
    onClose();
    toast.success(goal ? 'บันทึกเป้าแล้ว' : 'ตั้งเป้าแล้ว');
  }));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={goal ? 'แก้เป้าออม' : 'ตั้งเป้าออม'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>
          <LoadingButton type="submit" form="goal-form" status={saving ? 'loading' : 'idle'}>บันทึก</LoadingButton>
        </>
      }
    >
      <form id="goal-form" onSubmit={submit} noValidate className="space-y-5">
        <TextField control={form.control} name="name" label="ชื่อเป้า" maxLength={100} placeholder="เช่น ไปญี่ปุ่น" />
        <BahtField control={form.control} name="target" label="ยอดเป้าหมาย" />
        <DateField control={form.control} name="targetDate" label="วันที่อยากได้" hint="ไม่บังคับ ใส่แล้วแอปจะคิดให้ว่าต้องออมเดือนละเท่าไร" clearable />
      </form>
    </Dialog>
  );
}

const moveSchema = z.object({ amount: bahtSchema });
type Move = { goal: Goal; direction: 'in' | 'out' };

function MoveDialog({ open, move, onClose }: { open: boolean; move: Move; onClose: () => void }) {
  const { today, balance, goalMoves } = useData();
  const { saving, run } = useSave();
  const { goal, direction } = move;
  const adding = direction === 'in';
  const limit = Math.max(0, adding ? balance : goalProgress(goal, goalMoves, today).saved);
  const form = useForm<z.input<typeof moveSchema>, unknown, z.output<typeof moveSchema>>({ resolver: zodResolver(moveSchema), defaultValues: { amount: null } });
  const submit = form.handleSubmit((v) => run(async () => {
    const r = await moveGoalMoney(goal.id, adding ? v.amount : -v.amount, today);
    if (!r.ok) {
      form.setError('amount', { message: `${adding ? 'เติม' : 'ถอน'}ได้ไม่เกิน ${formatBaht(limit)}` });
      return;
    }
    onClose();
    toast.success(adding ? `เติมเข้าเป้า ${formatBaht(v.amount)} แล้ว` : `ถอนกลับมาที่ยอดคงเหลือ ${formatBaht(v.amount)} แล้ว`);
  }));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={adding ? 'เติมเงินเข้าเป้า' : 'ถอนเงินจากเป้า'}
      description={goal.name}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>
          <LoadingButton type="submit" form="move-form" status={saving ? 'loading' : 'idle'}>{adding ? 'เติมเงิน' : 'ถอนเงิน'}</LoadingButton>
        </>
      }
    >
      <form id="move-form" onSubmit={submit} noValidate>
        <BahtField control={form.control} name="amount" label="จำนวนเงิน" big hint={`${adding ? 'ยอดคงเหลือที่เติมได้' : 'ยอดในเป้าที่ถอนได้'} ${formatBaht(limit)}`} />
      </form>
    </Dialog>
  );
}

export default function Goals() {
  const { today, goals, goalMoves } = useData();
  const form = useDialog<Goal>();
  const move = useDialog<Move>();
  const history = useDialog<Goal>();
  const { run } = useSave();
  const live = goals.filter((g) => g.deletedAt === null).map((goal) => ({ goal, ...goalProgress(goal, goalMoves, today) }))
    .sort((a, b) => Number(a.state === 'complete') - Number(b.state === 'complete') || (a.goal.targetDate ?? '9999').localeCompare(b.goal.targetDate ?? '9999') || a.goal.name.localeCompare(b.goal.name, 'th'));
  const moves = goalMoves.filter((m) => m.goalId === history.value?.id && m.deletedAt === null).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt);

  async function remove(goal: Goal, saved: number) {
    const description = saved > 0 ? `เงิน ${formatBaht(saved)} จะกลับไปที่ยอดคงเหลือ` : undefined;
    if (!(await confirmDialog(`ลบเป้า "${goal.name}"?`, { description, confirmLabel: 'ลบ', danger: true }))) return;
    await run(async () => {
      await removeGoal(goal.id);
      toast.success('ลบเป้าแล้ว');
    });
  }

  return (
    <Page title="เป้าออม" description="เงินที่เติมเข้าเป้าจะแยกออกจากยอดคงเหลือ แต่ไม่นับเป็นรายจ่าย" actions={<Button onClick={() => form.show()}><Plus size={18} /> ตั้งเป้า</Button>}>
      {live.length === 0 ? (
        <EmptyState kind="first" card title="ยังไม่มีเป้าออม" description="ตั้งชื่อกับยอดที่อยากได้ แล้วค่อยๆ เติมเงินเข้าเป้า" action={<Button onClick={() => form.show()}><Plus size={18} /> ตั้งเป้า</Button>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {live.map(({ goal, saved, remaining, percent, state, perMonth }) => (
            <li key={goal.id} data-testid="goal">
              <Card className="flex h-full flex-col p-5">
                <div className="flex items-start gap-4">
                  <ProgressRing percent={percent} size={76} />
                  <div className="min-w-0 flex-1">
                    <h2 className="line-clamp-2 font-sans text-base font-semibold text-ink wrap-anywhere">{goal.name}</h2>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-ink wrap-anywhere">{formatBaht(saved)}</p>
                    <p className="text-xs text-ink-mute wrap-anywhere">จาก {formatBaht(goal.target)}</p>
                  </div>
                  <RowMenu
                    label={`จัดการ ${goal.name}`}
                    items={[
                      { label: 'ดูประวัติ', icon: <History size={15} />, onClick: () => history.show(goal) },
                      { label: 'แก้ไข', icon: <Pencil size={15} />, onClick: () => form.show(goal) },
                      { label: 'ลบ', icon: <Trash2 size={15} />, danger: true, onClick: () => void remove(goal, saved) },
                    ]}
                  />
                </div>
                <div className="mt-4 min-h-10 text-sm text-ink-soft">
                  {state === 'complete' ? (
                    <StatusBadge status="ครบแล้ว" className="bg-ok-50 text-ok-700" />
                  ) : (
                    <>
                      <p>เหลืออีก {formatBaht(remaining)}{goal.targetDate && ` · ${thaiDate(goal.targetDate)}`}</p>
                      {state === 'late' && <StatusBadge status="เลยกำหนด" className="mt-1 bg-danger-50 text-danger-700" />}
                      {perMonth !== null && <p className="font-semibold text-ink">ต้องออมเดือนละ {formatBaht(perMonth)}</p>}
                    </>
                  )}
                </div>
                <div className="mt-auto flex gap-2 pt-4">
                  <Button size="sm" className="h-11 flex-1" onClick={() => move.show({ goal, direction: 'in' })}><ArrowDownToLine size={16} /> เติม</Button>
                  <Button size="sm" variant="outline" className="h-11 flex-1" disabled={saved === 0} onClick={() => move.show({ goal, direction: 'out' })}><ArrowUpFromLine size={16} /> ถอน</Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {form.key > 0 && <GoalDialog key={`f${form.key}`} open={form.open} goal={form.value} onClose={form.close} />}
      {move.value && <MoveDialog key={`m${move.key}`} open={move.open} move={move.value} onClose={move.close} />}
      <Drawer open={history.open} onClose={history.close} title="ประวัติการเติมและถอน" description={history.value?.name}>
        {moves.length === 0 ? (
          <EmptyState kind="nodata" size="sm" title="ยังไม่มีการเติมหรือถอน" />
        ) : (
          <ul className="divide-y divide-ink/6">
            {moves.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span><span className="block font-medium text-ink">{m.amount > 0 ? 'เติม' : 'ถอน'}</span><span className="text-xs text-ink-mute">{thaiDate(m.date)}</span></span>
                <Amount kind={m.amount > 0 ? 'income' : 'expense'} value={Math.abs(m.amount)} />
              </li>
            ))}
          </ul>
        )}
      </Drawer>
    </Page>
  );
}
