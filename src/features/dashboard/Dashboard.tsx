import { addDays, differenceInCalendarDays, parseISO } from 'date-fns';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Plus, Scale } from 'lucide-react';
import { Suspense, lazy, type ReactNode } from 'react';
import { Link } from 'react-router';
import { InfoNote, SectionCard, StatCard } from '@/components/admin/kit';
import { ProgressRing } from '@/components/ProgressRing';
import { StatusBadge } from '@/components/StatusBadge';
import { Button, Card, Progress, Skeleton } from '@/components/ui';
import { db } from '@/data/db';
import { useData } from '@/data/live';
import { addMonths, monthOf } from '@/domain/dates';
import { goalProgress } from '@/domain/goals';
import { isReceivable, jobTotals, overdueDays } from '@/domain/jobs';
import { budgetStatus, monthSummary, savedInGoals } from '@/domain/ledger';
import { upcoming } from '@/domain/recurring';
import { Amount, MonthNav, Page, StatGrid } from '@/features/shared/Page';
import { useMonth } from '@/features/shared/hooks';
import { useOpenEntry } from '@/features/transactions/entry-context';
import { formatBaht } from '@/lib/money';
import { thaiDate, thaiMonth, thaiMonthShort } from '@/lib/thai-date';

const Charts = lazy(() => import('./Charts'));

const change = (now: number, before: number) => (before === 0 ? null : Math.round(((now - before) * 100) / before));

/** ควรสำรอง: ไม่ได้ส่งออกเกิน 14 วัน และมีข้อมูลที่คนแก้หลังจากนั้น */
function useBackupReminder() {
  const { today, ...data } = useData();
  const local = useLiveQuery(() => db.local.toArray());
  if (!local) return null;
  const value = (key: string) => Number(local.find((r) => r.key === key)?.value ?? 0);
  const last = value('lastExportAt');
  const now = parseISO(today);
  const days = differenceInCalendarDays(now, last || value('firstUseAt'));
  if (now.getTime() < value('reminderHiddenUntil') || days <= 14) return null;
  const rows = [data.transactions, data.recurring, data.jobs, data.categories, data.goals, data.goalMoves];
  if (!rows.some((list) => list.some((r) => r.touched && r.updatedAt > last))) return null;
  return {
    text: last ? `ไม่ได้สำรองข้อมูลมา ${days} วัน` : 'ยังไม่เคยสำรองข้อมูล',
    hide: () => db.local.put({ key: 'reminderHiddenUntil', value: addDays(now, 7).getTime() }),
  };
}

function Todo({ to, children, onHide }: { to: string; children: ReactNode; onHide?: () => void }) {
  return (
    <li className="flex min-h-11 items-center gap-2 text-sm">
      <Link to={to} className="flex min-h-11 min-w-0 flex-1 items-center gap-1 font-medium text-ink hover:text-brand-link">
        <span className="min-w-0">{children}</span>
        <ChevronRight size={16} className="shrink-0 text-ink-mute" aria-hidden />
      </Link>
      {onHide && <Button variant="ghost" size="sm" className="h-11 bg-transparent" onClick={onHide}>ปิด 7 วัน</Button>}
    </li>
  );
}

const More = ({ to, label }: { to: string; label: string }) => (
  <Link to={to} className="inline-flex min-h-11 items-center text-xs font-semibold text-brand-link hover:underline">ดูทั้งหมด<span className="sr-only"> {label}</span></Link>
);

export default function Dashboard() {
  const data = useData();
  const { today, ledger, balance, jobs, categories, recurring, goals, goalMoves, transactions, categoryName } = data;
  const { month, setMonth } = useMonth(today);
  const openEntry = useOpenEntry();
  const reminder = useBackupReminder();

  const period = month === monthOf(today) ? 'เดือนนี้' : ` ${thaiMonthShort(month)}`;
  const summary = monthSummary(ledger, month);
  const previous = monthSummary(ledger, addMonths(month, -1));
  const inGoals = savedInGoals(data);
  const pending = transactions.filter((t) => t.deletedAt === null && t.status === 'pending').length;
  const unpaid = jobs.filter(isReceivable);
  const overdue = unpaid.filter((j) => overdueDays(j, today) > 0).length;
  const budgets = budgetStatus(ledger, categories, month);
  const alerts = budgets.filter((b) => b.level !== 'ok').sort((a, b) => b.spent / b.budget - a.spent / a.budget);
  const over = budgets.filter((b) => b.level === 'over').length;
  const soon = upcoming(recurring, today, 7);
  const liveGoals = goals
    .filter((g) => g.deletedAt === null)
    .map((goal) => ({ goal, ...goalProgress(goal, goalMoves, today) }))
    .sort((a, b) => Number(a.state === 'complete') - Number(b.state === 'complete') || b.percent - a.percent);
  const hasTodo = pending > 0 || overdue > 0 || over > 0 || reminder !== null;

  return (
    <Page
      title="ภาพรวม"
      actions={
        <>
          <MonthNav month={month} today={today} onChange={setMonth} />
          <Button className="hidden lg:inline-flex" onClick={() => openEntry()}><Plus size={18} /> จดรายการ</Button>
        </>
      }
    >
      <StatGrid
        aria-label="ยอดเงิน"
        values={[summary.income, summary.expense, summary.net]}
        lead={
          <Card className="flex h-full flex-col justify-between bg-linear-to-br from-brand-600 to-accent p-5 text-brand-on">
            <p className="text-sm font-medium">ยอดคงเหลือ ณ วันนี้</p>
            <p data-testid="balance" className="mt-2 font-display text-[34px] font-semibold leading-tight tracking-tight tabular-nums wrap-anywhere lg:text-[40px]">{formatBaht(balance)}</p>
            <p className="mt-2 text-sm">{inGoals > 0 ? `อยู่ในเป้าออมอีก ${formatBaht(inGoals)}` : 'ยังไม่มีเงินในเป้าออม'}</p>
          </Card>
        }
      >
        <StatCard label={`รายรับ${period}`} value={formatBaht(summary.income)} tone="done" icon={<ArrowDownLeft size={16} />} delta={change(summary.income, previous.income)} hint="เทียบเดือนก่อน" />
        <StatCard label={`รายจ่าย${period}`} value={formatBaht(summary.expense)} icon={<ArrowUpRight size={16} />} delta={change(summary.expense, previous.expense)} deltaInverse hint="เทียบเดือนก่อน" />
        <div className="col-span-full lg:col-span-1">
          <StatCard label={`ส่วนต่าง${period}`} value={formatBaht(summary.net)} icon={<Scale size={16} />} hint={summary.net < 0 ? 'จ่ายมากกว่ารับ' : summary.net > 0 ? 'รับมากกว่าจ่าย' : undefined} />
        </div>
      </StatGrid>

      {balance < 0 && (
        <InfoNote tone="warn" title="ยอดคงเหลือติดลบ">
          {inGoals > 0 ? 'ถอนเงินจากเป้าออมกลับมาได้ที่หน้าเป้าออม' : 'ตรวจเงินตั้งต้นในหน้าตั้งค่า หรือรายรับที่ยังไม่ได้จด'}
        </InfoNote>
      )}

      {hasTodo && (
        <Card className="px-5 py-3">
          <h2 className="text-xs font-semibold text-ink-mute">เรื่องที่ต้องจัดการ</h2>
          <ul className="grid gap-x-8 lg:grid-cols-2">
            {pending > 0 && <Todo to="/transactions?status=pending">รอยืนยันยอด {pending} รายการ</Todo>}
            {overdue > 0 && <Todo to="/jobs?pay=overdue">งานเลยกำหนดรับเงิน {overdue} งาน</Todo>}
            {over > 0 && <Todo to="/categories">{thaiMonth(month)} เกินงบ {over} หมวด</Todo>}
            {reminder && <Todo to="/backup" onHide={reminder.hide}>{reminder.text}</Todo>}
          </ul>
        </Card>
      )}

      <Suspense fallback={<div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-92" /><Skeleton className="h-92" /></div>}>
        <Charts month={month} />
      </Suspense>

      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <SectionCard title="เงินค้างรับ" actions={<More to="/jobs?pay=unpaid" label="งานที่ค้างรับ" />}>
          {unpaid.length === 0 ? (
            <p className="text-sm text-ink-mute">{jobs.some((j) => j.deletedAt === null) ? 'ได้รับเงินครบทุกงานแล้ว' : 'เพิ่มงานรายได้เสริมเพื่อติดตามเงินค้างรับ'}</p>
          ) : (
            <div>
              <p className="text-2xl font-semibold tabular-nums text-ink wrap-anywhere">{formatBaht(jobTotals(jobs).receivable)}</p>
              <p className="mt-1 text-sm text-ink-mute">
                {unpaid.length} งาน{overdue > 0 && <span className="font-semibold text-danger-700"> · เลยกำหนด {overdue} งาน</span>}
              </p>
            </div>
          )}
        </SectionCard>

        <SectionCard title={`งบ${period}`} actions={<More to="/categories" label="งบ" />}>
          {budgets.length === 0 ? (
            <p className="text-sm text-ink-mute">ตั้งงบให้หมวดรายจ่ายเพื่อดูว่าใช้ไปเท่าไร</p>
          ) : alerts.length === 0 ? (
            <p className="text-sm text-ink-mute">ทุกหมวดอยู่ในงบ</p>
          ) : (
            <ul className="space-y-4">
              {alerts.slice(0, 4).map((b) => (
                <li key={b.categoryId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate font-medium text-ink">{categoryName(b.categoryId)}</span>
                    <StatusBadge status={b.level === 'over' ? `เกินงบ ${formatBaht(b.spent - b.budget)}` : 'ใกล้เต็ม'} className={b.level === 'over' ? 'bg-danger-50 text-danger-700' : 'bg-warn-50 text-warn-700'} />
                  </div>
                  <Progress percent={(b.spent * 100) / b.budget} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="เป้าออม" actions={<More to="/goals" label="เป้าออม" />}>
          {liveGoals.length === 0 ? (
            <p className="text-sm text-ink-mute">ตั้งเป้าแรก แล้วดูว่าต้องออมเดือนละเท่าไร</p>
          ) : (
            <ul className="space-y-4">
              {liveGoals.slice(0, 3).map((g) => (
                <li key={g.goal.id} className="flex items-center gap-3">
                  <ProgressRing percent={g.percent} size={48} stroke={5} />
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium text-ink">{g.goal.name}</p>
                    <p className="text-ink-mute">{g.state === 'complete' ? 'ครบแล้ว' : g.state === 'late' ? 'เลยกำหนด' : `เหลืออีก ${formatBaht(g.remaining)}`}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard title="รายการประจำใน 7 วัน" actions={<More to="/recurring" label="รายการประจำ" />}>
        {soon.length === 0 ? (
          <p className="text-sm text-ink-mute">{recurring.some((r) => r.deletedAt === null) ? 'ไม่มีรายการที่จะถึงใน 7 วันนี้' : 'ตั้งเงินเดือนหรือค่าน้ำค่าไฟ แล้วแอปจะลงให้เมื่อถึงวัน'}</p>
        ) : (
          <ul className="divide-y divide-ink/6">
            {soon.map(({ rule, date }) => (
              <li key={`${rule.id}${date}`} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{rule.name}</span>
                  <span className="text-xs text-ink-mute">{thaiDate(date)}{rule.amountMode === 'variable' && ' · ยอดประมาณ'}</span>
                </span>
                <Amount kind={rule.kind} value={rule.amount} />
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </Page>
  );
}
