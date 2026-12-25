import { InfoNote, SectionCard, StatCard } from '@/components/admin/kit';
import { EmptyState } from '@/components/EmptyState';
import { Select } from '@/components/Select';
import { StatusBadge } from '@/components/StatusBadge';
import { toast } from '@/components/feedback';
import { Button } from '@/components/ui';
import { useData } from '@/data/live';
import { saveJob } from '@/data/repo';
import { taxYearSummary } from '@/domain/jobs';
import { computeTax, filingDuty, fillProfile, rulesFor, salaryOnlyTax, yearSalary } from '@/domain/tax';
import type { Job } from '@/domain/types';
import { Page, StatGrid } from '@/features/shared/Page';
import { useDialog, useFilters, useSave } from '@/features/shared/hooks';
import { formatBaht } from '@/lib/money';
import { thaiDate, thaiYear } from '@/lib/thai-date';
import { Estimate } from './Estimate';
import { TaxDrawer } from './TaxDrawer';

export default function Tax() {
  const { today, jobs, ledger, recurring, taxProfiles } = useData();
  const { get, set } = useFilters();
  const { run } = useSave();
  const drawer = useDialog();
  const thisYear = Number(today.slice(0, 4));
  const years = [...new Set([thisYear, thisYear - 1, ...jobs.filter((j) => j.deletedAt === null && j.receivedDate).map((j) => Number(j.receivedDate!.slice(0, 4)))])].sort((a, b) => b - a);
  const year = years.includes(Number(get('y'))) ? Number(get('y')) : thisYear;
  const summary = taxYearSummary(jobs, year);
  const rules = rulesFor(year);
  const salary = yearSalary(ledger, recurring, year);
  const profile = taxProfiles.find((t) => t.year === year && t.deletedAt === null);
  const firstHalf = taxYearSummary(jobs.filter((j) => j.receivedDate && j.receivedDate < `${year}-07-01`), year).gross;
  const input = rules && fillProfile(profile, salary.monthly, rules, year);
  const withheldJobs = jobs
    .filter((j) => j.deletedAt === null && j.withheld > 0 && j.receivedDate?.startsWith(String(year)))
    .sort((a, b) => Number(a.certificateReceived) - Number(b.certificateReceived) || a.receivedDate!.localeCompare(b.receivedDate!));

  const setCertificate = (job: Job, certificateReceived: boolean) => run(async () => {
    await saveJob({ ...job, certificateReceived });
    toast.success(certificateReceived ? `ได้ใบทวิ 50 ของ ${job.name} แล้ว` : `เปลี่ยนเป็นยังไม่ได้ใบทวิ 50`);
  });

  return (
    <Page
      title="สรุปภาษี"
      description="นับจากวันที่ได้รับเงินในปีที่เลือก"
      actions={
        <>
          <Select aria-label="ปี" variant="pill" className="w-auto min-w-32" value={year} onChange={(e) => set({ y: Number(e.target.value) === thisYear ? '' : e.target.value })}>
            {years.map((y) => <option key={y} value={y}>ปี {thaiYear(y)}</option>)}
          </Select>
          {rules && <Button variant="outline" onClick={() => drawer.show()}>ปรับตัวเลข</Button>}
        </>
      }
    >
      {rules && input ? (
        <Estimate
          year={year}
          rules={rules}
          guessedMonths={salary.guessed}
          profile={profile}
          input={input}
          result={computeTax(input, summary, rules)}
          employer={salaryOnlyTax(input, rules)}
          duty={filingDuty(input, { gross: summary.gross, firstHalf })}
          freelance={summary}
        />
      ) : (
        <InfoNote>แอปประมาณภาษีได้ตั้งแต่ปี 2568 ปีนี้แสดงเฉพาะรายได้เสริมและใบทวิ 50</InfoNote>
      )}
      <StatGrid aria-label="รายได้เสริมของปี" values={[summary.withheld, summary.net]}>
        <div className="col-span-full lg:col-span-1"><StatCard label="รายได้เสริมก่อนหัก" value={formatBaht(summary.gross)} /></div>
        <StatCard label="ภาษีที่ถูกหัก" value={formatBaht(summary.withheld)} />
        <StatCard label="ยอดสุทธิ" value={formatBaht(summary.net)} tone="done" />
      </StatGrid>
      <SectionCard title="ใบทวิ 50" hint={summary.missingCertificates.length > 0 ? `ยังขาด ${summary.missingCertificates.length} ใบ` : undefined}>
        {withheldJobs.length === 0 ? (
          <EmptyState kind="nodata" size="sm" title={`ไม่มีงานที่ถูกหักภาษีในปี ${thaiYear(year)}`} />
        ) : (
          <ul className="-my-3 divide-y divide-ink/6">
            {withheldJobs.map((job) => (
              <li key={job.id} data-testid="certificate" className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-medium text-ink wrap-anywhere">{job.name}</p>
                  <p className="text-xs text-ink-mute">ได้รับ {thaiDate(job.receivedDate!)} · ถูกหัก {formatBaht(job.withheld)} จาก {formatBaht(job.gross)}</p>
                </div>
                <StatusBadge status={job.certificateReceived ? 'ได้แล้ว' : 'ยังไม่ได้'} className={job.certificateReceived ? 'bg-ok-50 text-ok-700' : 'bg-warn-50 text-warn-700'} />
                <Button variant={job.certificateReceived ? 'ghost' : 'outline'} size="sm" className="h-11" onClick={() => void setCertificate(job, !job.certificateReceived)}>
                  {job.certificateReceived ? 'ยังไม่ได้ใบ' : 'ได้ใบแล้ว'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
      {rules && <TaxDrawer key={drawer.key} open={drawer.open} year={year} profile={profile} defaults={fillProfile(undefined, salary.monthly, rules, year)} freelance={summary} onClose={drawer.close} />}
    </Page>
  );
}
