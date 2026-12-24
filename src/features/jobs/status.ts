import type { Job, WorkStatus } from '@/domain/types';

/** ลำดับและความหมายตรงกับ dropdown ในชีตเดิม */
export const WORK_STATUS: { value: WorkStatus; label: string; className: string }[] = [
  { value: 'waiting', label: 'รอเริ่ม', className: 'bg-warn-50 text-warn-700' },
  { value: 'waiting_script', label: 'รอสคริปต์', className: 'bg-pal-5-bg text-pal-5-fg' },
  { value: 'waiting_script_feedback', label: 'รอฟีดแบ็กสคริปต์', className: 'bg-pal-2-bg text-pal-2-fg' },
  { value: 'waiting_feedback', label: 'รอฟีดแบ็ก', className: 'bg-pal-6-bg text-pal-6-fg' },
  { value: 'waiting_post', label: 'รอโพสต์', className: 'bg-pal-3-bg text-pal-3-fg' },
  { value: 'done', label: 'เสร็จแล้ว', className: 'bg-ok-50 text-ok-700' },
  { value: 'cancelled', label: 'ยกเลิก', className: 'bg-danger-50 text-danger-700' },
];
export const workStatusOf = (value: WorkStatus) => WORK_STATUS.find((s) => s.value === value)!;

export function payStatus(job: Job, overdue: number): { label: string; className: string } {
  if (job.receivedDate) return { label: 'ได้รับแล้ว', className: 'bg-ok-50 text-ok-700' };
  if (job.workStatus === 'cancelled') return { label: 'ไม่มีการจ่าย', className: 'bg-ink/8 text-ink-soft' };
  if (overdue > 0) return { label: `เลยกำหนด ${overdue} วัน`, className: 'bg-danger-50 text-danger-700' };
  return { label: 'รอจ่าย', className: 'bg-warn-50 text-warn-700' };
}

export function certificateStatus(job: Job): { label: string; className: string } {
  if (job.withheld === 0) return { label: 'ไม่มีการหัก', className: 'bg-ink/8 text-ink-soft' };
  return job.certificateReceived ? { label: 'ได้แล้ว', className: 'bg-ok-50 text-ok-700' } : { label: 'ยังไม่ได้', className: 'bg-warn-50 text-warn-700' };
}
