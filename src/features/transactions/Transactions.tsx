import { BriefcaseBusiness, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { StatCard, Toolbar } from '@/components/admin/kit';
import { RowMenu } from '@/components/admin/RowMenu';
import { EmptyState } from '@/components/EmptyState';
import { confirmDialog, toast } from '@/components/feedback';
import { Button, Card } from '@/components/ui';
import { useData } from '@/data/live';
import { removeTransaction } from '@/data/repo';
import { monthOf } from '@/domain/dates';
import type { LedgerEntry, Transaction } from '@/domain/types';
import { Amount, MonthNav, Page, StatGrid, Filter } from '@/features/shared/Page';
import { useFilters, useMonth, useSave } from '@/features/shared/hooks';
import { formatBaht } from '@/lib/money';
import { thaiDate, thaiDayDate } from '@/lib/thai-date';
import { useOpenEntry } from './entry-context';

export default function Transactions() {
  const { today, ledger, transactions, jobs, sortedCategories, categoryName } = useData();
  const { month, setMonth } = useMonth(today);
  const { get, set, setQ } = useFilters();
  const openEntry = useOpenEntry();
  const navigate = useNavigate();
  const { run } = useSave();
  const q = get('q');
  const kind = get('kind');
  const category = get('cat');
  const onlyPending = get('status') === 'pending';

  const byId = new Map(transactions.map((t) => [t.id, t]));
  const jobNote = new Map(jobs.map((j) => [j.id, j.note]));
  const needle = q.toLowerCase();
  const match = (e: Pick<LedgerEntry, 'kind' | 'categoryId' | 'name'>, note: string) =>
    (!kind || e.kind === kind) && (!category || e.categoryId === category) &&
    (!needle || `${e.name} ${note} ${categoryName(e.categoryId)}`.toLowerCase().includes(needle));

  // รายการรอยืนยันแสดงทุกเดือน เพราะยังค้างให้จัดการ
  const pending = transactions.filter((t) => t.deletedAt === null && t.status === 'pending' && match(t, t.note)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const inMonth = ledger.filter((e) => monthOf(e.date) === month);
  const shown = onlyPending ? [] : inMonth.filter((e) => match(e, (e.jobId ? jobNote.get(e.jobId) : byId.get(e.id)?.note) ?? ''));
  const income = shown.reduce((a, e) => a + (e.kind === 'income' ? e.amount : 0), 0);
  const expense = shown.reduce((a, e) => a + (e.kind === 'expense' ? e.amount : 0), 0);
  const filtered = Boolean(q || kind || category);
  const clear = () => set({ q: '', kind: '', cat: '', status: '' });

  const days = new Map<string, LedgerEntry[]>();
  for (const e of shown) days.set(e.date, [...(days.get(e.date) ?? []), e]);

  async function remove(t: Transaction) {
    const title = t.name || categoryName(t.categoryId);
    if (!(await confirmDialog(`ลบ "${title}" ${formatBaht(t.amount)}?`, { confirmLabel: 'ลบ', danger: true }))) return;
    await run(async () => {
      const undo = await removeTransaction(t.id);
      toast.success('ลบแล้ว', { duration: 8000, action: { label: 'เลิกทำ', onClick: () => void undo() } });
    });
  }

  return (
    <Page
      title="รายการ"
      actions={
        <>
          <MonthNav month={month} today={today} onChange={setMonth} />
          <Button className="hidden lg:inline-flex" onClick={() => openEntry()}><Plus size={18} /> จดรายการ</Button>
        </>
      }
    >
      {!onlyPending && (
        <StatGrid aria-label={filtered ? 'ยอดรวมตามตัวกรอง' : 'ยอดรวมของเดือน'} values={[income, expense, income - expense]}>
          <StatCard label="รายรับ" value={formatBaht(income)} tone="done" />
          <StatCard label="รายจ่าย" value={formatBaht(expense)} />
          <div className="col-span-full lg:col-span-1"><StatCard label="ส่วนต่าง" value={formatBaht(income - expense)} hint={filtered ? 'เฉพาะรายการที่กรองไว้' : undefined} /></div>
        </StatGrid>
      )}

      <Toolbar q={q} onSearch={setQ} placeholder="ค้นชื่อหรือหมายเหตุ">
        <Filter label="ประเภท" value={kind} onChange={(v) => set({ kind: v, cat: '' })} options={[{ value: '', label: 'ทุกประเภท' }, { value: 'income', label: 'รายรับ' }, { value: 'expense', label: 'รายจ่าย' }]} />
        <Filter
          label="หมวด"
          value={category}
          onChange={(v) => set({ cat: v })}
          options={[
            { value: '', label: 'ทุกหมวด' },
            ...sortedCategories.filter((c) => !kind || c.kind === kind).map((c) => ({ value: c.id, label: `${c.name}${c.id.startsWith('cat:other-') ? (c.kind === 'income' ? ' (รับ)' : ' (จ่าย)') : ''}` })),
          ]}
        />
        {(filtered || onlyPending) && <Button variant="ghost" size="sm" className="h-10" onClick={clear}>ล้างตัวกรอง</Button>}
      </Toolbar>

      {pending.length > 0 && (
        <Card className="px-5 py-4">
          <h2 className="text-sm font-semibold text-ink">รอยืนยันยอด</h2>
          <ul className="mt-2 divide-y divide-ink/6">
            {pending.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block font-medium text-ink wrap-anywhere">{t.name}</span>
                  <span className="text-xs text-ink-mute">{thaiDate(t.date)} · ประมาณ {formatBaht(t.amount)}</span>
                </span>
                <Button variant="outline" size="sm" className="h-11" onClick={() => openEntry(t)}>ใส่ยอดจริง</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {shown.length === 0 && !(onlyPending && pending.length > 0) ? (
        filtered ? (
          <EmptyState kind="search" card title="ไม่พบรายการที่ตรงกับตัวกรอง" action={<Button variant="outline" onClick={clear}>ล้างตัวกรอง</Button>} />
        ) : onlyPending ? (
          <EmptyState kind="done" card title="ยืนยันครบทุกรายการแล้ว" action={<Button variant="outline" onClick={clear}>ดูรายการทั้งหมด</Button>} />
        ) : (
          <EmptyState kind="first" card title="เดือนนี้ยังไม่มีรายการ" description="จดรายการแรกของเดือน แล้วยอดจะอัปเดตทันที" action={<Button onClick={() => openEntry()}><Plus size={18} /> จดรายการ</Button>} />
        )
      ) : (
        [...days].map(([date, entries]) => (
          <section key={date}>
            <h2 className="mb-2 px-1 text-xs font-semibold text-ink-mute">{thaiDayDate(date)}</h2>
            <Card className="p-0">
              <ul className="divide-y divide-ink/6">
                {entries.map((e) => {
                  const t = byId.get(e.id);
                  const title = e.name || categoryName(e.categoryId);
                  return (
                    <li key={e.id} data-testid="entry" className="flex min-h-14 items-center gap-3 py-2 pl-5 pr-2">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 font-medium text-ink">
                          {e.source === 'job' && <BriefcaseBusiness size={14} className="shrink-0 text-ink-mute" aria-label="จากรายได้เสริม" />}
                          {e.source === 'recurring' && <Repeat size={14} className="shrink-0 text-ink-mute" aria-label="จากรายการประจำ" />}
                          <span className="truncate">{title}</span>
                        </span>
                        <span className="block truncate text-xs text-ink-mute">{categoryName(e.categoryId)}{t?.note && ` · ${t.note}`}</span>
                      </span>
                      <Amount kind={e.kind} value={e.amount} />
                      <RowMenu
                        label={`จัดการ ${title}`}
                        items={
                          t
                            ? [
                                { label: 'แก้ไข', icon: <Pencil size={15} />, onClick: () => openEntry(t) },
                                { label: 'ลบ', icon: <Trash2 size={15} />, danger: true, onClick: () => void remove(t) },
                              ]
                            : [{ label: 'ไปที่งานนี้', icon: <BriefcaseBusiness size={15} />, onClick: () => void navigate(`/jobs?open=${e.jobId}`) }]
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            </Card>
          </section>
        ))
      )}
    </Page>
  );
}
