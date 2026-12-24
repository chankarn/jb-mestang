import { BadgeCheck, ChevronDown, Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { DatePicker } from '@/components/DatePicker';
import { DropdownMenu } from '@/components/DropdownMenu';
import { EmptyState } from '@/components/EmptyState';
import { LoadingButton } from '@/components/Loading';
import { Dialog } from '@/components/Overlay';
import { StatusBadge } from '@/components/StatusBadge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/Table';
import { Tabs } from '@/components/Tabs';
import { StatCard, Toolbar } from '@/components/admin/kit';
import { RowMenu } from '@/components/admin/RowMenu';
import { confirmDialog, toast } from '@/components/feedback';
import { Button, Card, Field } from '@/components/ui';
import { useData } from '@/data/live';
import { removeJob, saveJob } from '@/data/repo';
import { isReceivable, jobTotals, netOf, overdueDays } from '@/domain/jobs';
import type { ISODate, Job } from '@/domain/types';
import { Page, StatGrid, Filter } from '@/features/shared/Page';
import { useDialog, useFilters, useMediaQuery, useSave } from '@/features/shared/hooks';
import { formatBaht } from '@/lib/money';
import { thaiDate } from '@/lib/thai-date';
import JobDrawer from './JobDrawer';
import { WORK_STATUS, certificateStatus, payStatus, workStatusOf } from './status';

type Pay = 'all' | 'unpaid' | 'overdue' | 'paid';

function StatusMenu({ job, onChange }: { job: Job; onChange: (s: Job['workStatus']) => void }) {
  const s = workStatusOf(job.workStatus);
  return (
    <DropdownMenu
      label={`เปลี่ยนสถานะงาน ${job.name}`}
      trigger={
        <Button variant="ghost" size="sm" className="h-11 gap-1 bg-transparent px-1" aria-label={`สถานะงาน ${job.name}: ${s.label}`}>
          <StatusBadge status={s.label} className={s.className} />
          <ChevronDown size={14} aria-hidden />
        </Button>
      }
      items={WORK_STATUS.map((o) => ({ type: 'checkbox' as const, label: o.label, checked: o.value === job.workStatus, onCheckedChange: () => onChange(o.value) }))}
    />
  );
}

function ReceiveDialog({ open, job, onClose }: { open: boolean; job: Job; onClose: () => void }) {
  const { today } = useData();
  const { saving, run } = useSave();
  const [date, setDate] = useState<ISODate>(today);
  const error = !date ? 'เลือกวันที่ได้รับเงิน' : date > today ? 'เลือกวันที่ไม่เกินวันนี้' : undefined;
  const confirm = () => run(async () => {
    if (error) return;
    await saveJob({ ...job, receivedDate: date });
    onClose();
    toast.success(`ลงรายรับ ${formatBaht(netOf(job))} แล้ว`);
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="ได้รับเงินแล้ว"
      description={job.name}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>
          <LoadingButton status={saving ? 'loading' : 'idle'} disabled={Boolean(error)} onClick={confirm}>ยืนยัน</LoadingButton>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="วันที่ได้รับเงิน" as="div" error={error}><DatePicker aria-label="วันที่ได้รับเงิน" value={date} onChange={setDate} /></Field>
        <p className="text-sm text-ink-soft">
          จะลงเป็นรายรับ <b className="tabular-nums text-ink">{formatBaht(netOf(job))}</b> ในหมวดฟรีแลนซ์
          {job.withheld > 0 && ` (ค่าจ้าง ${formatBaht(job.gross)} หักภาษี ${formatBaht(job.withheld)})`}
        </p>
      </div>
    </Dialog>
  );
}

export default function Jobs() {
  const { today, jobs } = useData();
  const { get, set, setQ } = useFilters();
  const form = useDialog<Job>();
  const receive = useDialog<Job>();
  const { run } = useSave();
  const wide = useMediaQuery('(min-width: 1200px)');

  const live = jobs.filter((j) => j.deletedAt === null);
  const raw = get('pay', 'all');
  const pay: Pay = raw === 'unpaid' || raw === 'overdue' || raw === 'paid' ? raw : 'all';
  const q = get('q');
  const status = get('st');
  const inPay = (j: Job, p: Pay) => p === 'all' || (p === 'paid' ? j.receivedDate !== null : p === 'unpaid' ? isReceivable(j) : overdueDays(j, today) > 0);
  const base = live.filter((j) => (!q || `${j.name} ${j.note}`.toLowerCase().includes(q.toLowerCase())) && (!status || j.workStatus === status));
  const shown = base
    .filter((j) => inPay(j, pay))
    // งานที่ยังไม่ได้เงินขึ้นก่อน ใกล้หรือเลยกำหนดก่อน แล้วตามด้วยงานที่ได้เงินล่าสุด
    .sort((a, b) =>
      Number(isReceivable(b)) - Number(isReceivable(a)) ||
      (isReceivable(a) ? (a.expectedDate ?? '9999').localeCompare(b.expectedDate ?? '9999') : (b.receivedDate ?? '').localeCompare(a.receivedDate ?? '')) ||
      a.name.localeCompare(b.name, 'th'));
  const totals = jobTotals(shown);
  const filtered = Boolean(q || status || pay !== 'all');
  const clear = () => set({ q: '', st: '', pay: '' });

  // มาจากหน้ารายการ: เปิดงานต้นทางให้เลย
  const openId = get('open');
  const { show } = form;
  const opened = useRef('');
  useEffect(() => {
    // URL เปลี่ยนตามหลังได้ ถ้าไม่จำไว้ ฟอร์มจะเปิดซ้ำและทับค่าที่เพิ่งพิมพ์
    if (opened.current === openId) return;
    opened.current = openId;
    if (!openId) return;
    const job = jobs.find((j) => j.id === openId && j.deletedAt === null);
    set({ open: '' });
    if (job) show(job);
  }, [openId, jobs, set, show]);

  const setStatus = (job: Job, workStatus: Job['workStatus']) => run(async () => {
    await saveJob({ ...job, workStatus });
    toast.success(`${job.name}: ${workStatusOf(workStatus).label}`);
  });
  const unreceive = (job: Job) => run(async () => {
    await saveJob({ ...job, receivedDate: null });
    toast.success('เปลี่ยนกลับเป็นรอจ่ายแล้ว', { description: `รายรับ ${formatBaht(netOf(job))} ถูกนำออก` });
  });
  async function remove(job: Job) {
    const description = job.receivedDate ? `รายรับ ${formatBaht(netOf(job))} ที่ลงไว้วันที่ ${thaiDate(job.receivedDate)} จะถูกลบด้วย` : undefined;
    if (!(await confirmDialog(`ลบงาน "${job.name}"?`, { description, confirmLabel: 'ลบ', danger: true }))) return;
    await run(async () => {
      await removeJob(job.id);
      toast.success('ลบงานแล้ว');
    });
  }
  const menu = (job: Job) => (
    <RowMenu
      label={`จัดการ ${job.name}`}
      items={[
        { label: 'แก้ไข', icon: <Pencil size={15} />, onClick: () => form.show(job) },
        { label: 'ได้รับเงินแล้ว', icon: <BadgeCheck size={15} />, hidden: job.receivedDate !== null, onClick: () => receive.show(job) },
        { label: 'เปลี่ยนกลับเป็นรอจ่าย', icon: <Undo2 size={15} />, hidden: job.receivedDate === null, onClick: () => void unreceive(job) },
        { label: 'ลบ', icon: <Trash2 size={15} />, danger: true, onClick: () => void remove(job) },
      ]}
    />
  );
  const badges = (job: Job) => ({ paid: payStatus(job, overdueDays(job, today)), cert: certificateStatus(job) });

  return (
    <Page title="รายได้เสริม" actions={<Button onClick={() => form.show()}><Plus size={18} /> เพิ่มงาน</Button>}>
      <StatGrid aria-label="ยอดรวม" values={[totals.received, totals.receivable]}>
        <div className="col-span-full lg:col-span-1"><StatCard label="รวมทั้งหมด" value={formatBaht(totals.gross)} hint={`${shown.length} งาน · ก่อนหักภาษี`} /></div>
        <StatCard label="ได้รับแล้ว" value={formatBaht(totals.received)} tone="done" hint="หลังหักภาษี" />
        <StatCard label="ค้างรับ" value={formatBaht(totals.receivable)} tone={totals.receivable > 0 ? 'warn' : 'default'} hint="หลังหักภาษี" />
      </StatGrid>

      {live.length === 0 ? (
        <EmptyState kind="first" card title="ยังไม่มีงาน" description="เพิ่มแคมเปญแรก แล้วติดตามได้ว่างานถึงขั้นไหนและได้เงินหรือยัง" action={<Button onClick={() => form.show()}><Plus size={18} /> เพิ่มงาน</Button>} />
      ) : (
        <>
          <Tabs<Pay>
            aria-label="สถานะการจ่าย"
            value={pay}
            onChange={(v) => set({ pay: v === 'all' ? '' : v })}
            items={([['all', 'ทั้งหมด'], ['unpaid', 'ค้างรับ'], ['overdue', 'เลยกำหนด'], ['paid', 'ได้รับแล้ว']] as const).map(([key, label]) => ({ key, label, count: base.filter((j) => inPay(j, key)).length }))}
          />
          <Toolbar q={q} onSearch={setQ} placeholder="ค้นชื่องานหรือหมายเหตุ">
            <Filter label="สถานะงาน" value={status} onChange={(v) => set({ st: v })} options={[{ value: '', label: 'ทุกสถานะงาน' }, ...WORK_STATUS]} />
            {filtered && <Button variant="ghost" size="sm" className="h-10" onClick={clear}>ล้างตัวกรอง</Button>}
          </Toolbar>

          {shown.length === 0 ? (
            <EmptyState kind="search" card title="ไม่พบงานที่ตรงกับตัวกรอง" action={<Button variant="outline" onClick={clear}>ล้างตัวกรอง</Button>} />
          ) : wide ? (
            <Card className="overflow-hidden p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    {['แคมเปญ', 'สถานะงาน', 'ค่าจ้าง', 'การจ่าย', 'ทวิ 50', 'หมายเหตุ', ''].map((h) => (
                      <TableHead key={h} className={h === 'ค่าจ้าง' ? 'text-right' : undefined}>{h || <span className="sr-only">จัดการ</span>}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((job) => {
                    const { paid, cert } = badges(job);
                    return (
                      <TableRow key={job.id} data-testid="job">
                        <TableCell className="max-w-64 truncate font-medium text-ink" title={job.name}>{job.name}</TableCell>
                        <TableCell className="py-0.5"><StatusMenu job={job} onChange={(s) => void setStatus(job, s)} /></TableCell>
                        <TableCell className="whitespace-nowrap text-right tabular-nums">
                          <span className="font-semibold text-ink">{formatBaht(job.gross)}</span>
                          {job.withheld > 0 && <span className="block text-xs text-ink-mute">สุทธิ {formatBaht(netOf(job))}</span>}
                        </TableCell>
                        <TableCell className="whitespace-nowrap py-0.5">
                          {isReceivable(job) ? (
                            <Button variant="ghost" size="sm" className="h-11 gap-1.5 bg-transparent px-1" onClick={() => receive.show(job)} aria-label={`${paid.label} กดเมื่อได้รับเงินจาก ${job.name}`}>
                              <StatusBadge status={paid.label} className={paid.className} /><BadgeCheck size={16} aria-hidden />
                            </Button>
                          ) : (
                            <StatusBadge status={paid.label} className={paid.className} />
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap"><StatusBadge status={cert.label} className={cert.className} /></TableCell>
                        <TableCell className="max-w-48 truncate text-ink-soft" title={job.note}>{job.note || '—'}</TableCell>
                        <TableCell className="w-12 py-0.5 pr-3">{menu(job)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {shown.map((job) => {
                const { paid, cert } = badges(job);
                return (
                  <li key={job.id} data-testid="job">
                    <Card className="flex h-full flex-col gap-1 py-3 pr-2">
                      <div className="flex items-start gap-2">
                        <p className="line-clamp-2 min-w-0 flex-1 pt-1.5 font-semibold text-ink wrap-anywhere">{job.name}</p>
                        {menu(job)}
                      </div>
                      <p className="tabular-nums text-ink">
                        <span className="text-lg font-semibold wrap-anywhere">{formatBaht(netOf(job))}</span>
                        {job.withheld > 0 && <span className="text-xs text-ink-mute"> หลังหักภาษี {formatBaht(job.withheld)}</span>}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2">
                        <StatusMenu job={job} onChange={(s) => void setStatus(job, s)} />
                        <StatusBadge status={paid.label} className={paid.className} />
                        {job.withheld > 0 && <StatusBadge status={`ทวิ 50 ${cert.label}`} className={cert.className} />}
                      </div>
                      {job.note && <p className="line-clamp-2 pr-2 text-xs text-ink-mute wrap-anywhere">{job.note}</p>}
                      {isReceivable(job) && (
                        <Button variant="outline" size="sm" className="mt-2 mr-2 h-11" onClick={() => receive.show(job)}><BadgeCheck size={16} /> ได้รับเงินแล้ว</Button>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {form.key > 0 && <JobDrawer key={`f${form.key}`} open={form.open} job={form.value} onClose={form.close} />}
      {receive.value && <ReceiveDialog key={`r${receive.key}`} open={receive.open} job={receive.value} onClose={receive.close} />}
    </Page>
  );
}
