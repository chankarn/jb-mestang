import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Select } from '@/components/Select';
import { useEffect, type ReactNode } from 'react';
import { AdminPageHeader } from '@/components/admin/kit';
import { Button, Skeleton } from '@/components/ui';
import { cn } from '@/lib/utils';
import { formatBaht } from '@/lib/money';
import { thaiMonth } from '@/lib/thai-date';
import { addMonths, monthOf } from '@/domain/dates';
import type { ISODate, Kind, Month, Satang } from '@/domain/types';

export function Page({ title, description, actions, children }: { title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · มีตังค์`;
  }, [title]);
  return (
    <>
      <AdminPageHeader title={title} description={description} actions={actions} />
      <div className="space-y-6">{children}</div>
    </>
  );
}

export function PageSkeleton() {
  return (
    <div className="show-late space-y-6" role="status" aria-label="กำลังโหลด">
      <Skeleton className="h-9 w-40" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-34" />
        <Skeleton className="h-34" />
        <Skeleton className="h-34" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function MonthNav({ month, today, onChange }: { month: Month; today: ISODate; onChange: (m: Month) => void }) {
  const latest = month >= monthOf(today);
  return (
    <div className="flex items-center gap-1 rounded-pill bg-surface p-0.5 shadow-card" role="group" aria-label="เลือกเดือน">
      <Button variant="ghost" size="sm" className="size-11 bg-transparent px-0" aria-label="เดือนก่อน" onClick={() => onChange(addMonths(month, -1))}>
        <ChevronLeft size={18} />
      </Button>
      <span className="min-w-32 text-center text-sm font-semibold text-ink" aria-live="polite">{thaiMonth(month)}</span>
      <Button variant="ghost" size="sm" className="size-11 bg-transparent px-0" aria-label="เดือนถัดไป" disabled={latest} onClick={() => onChange(addMonths(month, 1))}>
        <ChevronRight size={18} />
      </Button>
    </div>
  );
}

/** รายรับสีเขียวมี + นำหน้า รายจ่ายสีข้อความปกติมี − นำหน้า */
export function Amount({ kind, value, className }: { kind: Kind; value: Satang; className?: string }) {
  return (
    <span className={cn('shrink-0 font-semibold tabular-nums', kind === 'income' ? 'text-ok-700' : 'text-ink', className)}>
      {kind === 'income' ? '+' : '−'}
      {formatBaht(value)}
    </span>
  );
}

/** แถวการ์ดตัวเลข: ถ้ามียอดยาวเกินครึ่งจอจะเรียงลงแทนการล้นการ์ด */
export function StatGrid({ values, lead, four, children, ...rest }: { values: Satang[]; lead?: ReactNode; four?: boolean; children: ReactNode; 'aria-label': string }) {
  const long = values.some((v) => formatBaht(v).length > 11);
  return (
    <section
      {...rest}
      className={cn('grid gap-4 max-[87.5rem]:[&_.stat-card>p]:text-[1.35rem]', long ? 'grid-cols-1' : 'grid-cols-2', four ? 'lg:grid-cols-2 xl:grid-cols-4' : 'lg:grid-cols-3', lead && !long && 'min-[87.5rem]:grid-cols-5')}
    >
      {lead && <div className={cn('col-span-full', !long && 'min-[87.5rem]:col-span-2')}>{lead}</div>}
      {children}
    </section>
  );
}

/** เหมือน FilterSelect ของ kit แต่มีชื่อให้โปรแกรมอ่านหน้าจอ */
export function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <Select variant="pill" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="w-auto min-w-32">
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </Select>
  );
}
