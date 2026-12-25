import { useState } from 'react';
import { InfoNote } from '@/components/admin/kit';
import { Accordion } from '@/components/Accordion';
import { FileDrop } from '@/components/FileDrop';
import { LoadingButton } from '@/components/Loading';
import { toast } from '@/components/feedback';
import { Button } from '@/components/ui';
import { applyImport, readBackup } from '@/data/backup';
import { readAll } from '@/data/db';
import { postDueRecurring } from '@/data/post-due';
import { toISODate } from '@/domain/dates';
import { planImport, type ImportPlan } from '@/domain/merge';
import type { BackupFile, Dataset, Synced } from '@/domain/types';
import { useSave } from '@/features/shared/hooks';
import { workStatusOf } from '@/features/jobs/status';
import { AUTO_KEYS, MONEY_KEYS, PROFILE_FIELD, PROFILE_WORD } from '@/features/tax/fields';
import { formatBaht } from '@/lib/money';
import { thaiDate, thaiYear } from '@/lib/thai-date';

const READ_ERROR = {
  not_json: 'ไฟล์นี้อ่านไม่ได้ เลือกไฟล์ .json ที่ส่งออกจากแอปนี้',
  not_ours: 'ไฟล์นี้ไม่ได้มาจากแอปมีตังค์',
  newer_version: 'ไฟล์นี้มาจากแอปเวอร์ชันใหม่กว่า อัปเดตแอปในเครื่องนี้ก่อน',
  corrupt: 'ข้อมูลในไฟล์ไม่ครบหรือเสียหาย ลองส่งออกจากอีกเครื่องใหม่',
};
const TABLE: Record<keyof Dataset, string> = {
  transactions: 'รายการ', recurring: 'รายการประจำ', jobs: 'งาน', categories: 'หมวด', goals: 'เป้าออม', goalMoves: 'การเติม/ถอนเป้า', settings: 'ตั้งค่า', taxProfiles: 'ข้อมูลภาษี',
};
const FIELD: Record<string, string> = {
  name: 'ชื่อ', amount: 'จำนวนเงิน', gross: 'ค่าจ้าง', withheld: 'ยอดที่ถูกหัก', target: 'ยอดเป้าหมาย', monthlyBudget: 'งบต่อเดือน', openingBalance: 'เงินตั้งต้น',
  date: 'วันที่', receivedDate: 'วันที่ได้รับเงิน', expectedDate: 'วันที่คาดว่าจะได้เงิน', targetDate: 'วันที่อยากได้', note: 'หมายเหตุ', categoryId: 'หมวด',
  workStatus: 'สถานะงาน', displayName: 'ชื่อที่แสดง', day: 'ทุกวันที่', kind: 'ประเภท', hidden: 'ซ่อน', certificateReceived: 'ใบทวิ 50', status: 'สถานะ',
  startMonth: 'เริ่มเดือน', endMonth: 'ถึงเดือน', amountMode: 'แบบยอด', withholdingRateBp: 'อัตราหัก', pauses: 'ช่วงที่ปิดใช้งาน', ...PROFILE_FIELD,
};
const MONEY = new Set(['amount', 'gross', 'withheld', 'target', 'monthlyBudget', 'openingBalance', ...MONEY_KEYS, ...AUTO_KEYS]);
const WORD: Record<string, string> = { income: 'รายรับ', expense: 'รายจ่าย', posted: 'ลงแล้ว', pending: 'รอยืนยันยอด', fixed: 'ยอดเท่ากันทุกเดือน', variable: 'ยอดไม่แน่นอน', ...PROFILE_WORD };

type Review = { backup: BackupFile; plan: ImportPlan };

function differences(before: Synced, after: Synced, categoryName: (id: string) => string) {
  const a = before as unknown as Record<string, unknown>;
  const b = after as unknown as Record<string, unknown>;
  const show = (key: string, v: unknown): string => {
    if (v === null || v === '' || v === undefined) return 'ว่าง';
    if (key === 'pauses') return `${(v as unknown[]).length} ช่วง`;
    if (typeof v === 'number') return MONEY.has(key) ? formatBaht(v) : key === 'withholdingRateBp' ? `${v / 100}%` : String(v);
    if (typeof v === 'boolean') return v ? 'ใช่' : 'ไม่';
    const s = String(v);
    if (key === 'categoryId') return categoryName(s);
    if (key === 'workStatus') return workStatusOf(s as never).label;
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? thaiDate(s) : (WORD[s] ?? s);
  };
  return Object.keys(FIELD).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => ({ label: FIELD[k], from: show(k, a[k]), to: show(k, b[k]) }));
}

/** เลือกไฟล์ → ตรวจ → ยืนยัน ไม่มีอะไรถูกบันทึกจนกว่าจะกดยืนยัน */
export function ImportPanel({ onDone }: { onDone?: () => void }) {
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const { saving, run } = useSave();

  async function read(file: File): Promise<string> {
    setError('');
    const r = await readBackup(file);
    if (!r.ok) {
      setError(READ_ERROR[r.error]);
      // FileDrop นับไฟล์ที่อ่านไม่ผ่านเป็นไฟล์ที่เลือกแล้ว ต้องล้างเพื่อให้เลือกไฟล์ใหม่ได้ทันที
      setAttempt((n) => n + 1);
      throw new Error(READ_ERROR[r.error]);
    }
    setReview({ backup: r.value, plan: planImport(await readAll(), r.value.data) });
    return file.name;
  }

  if (!review) {
    return (
      <div className="space-y-4">
        <FileDrop key={attempt} upload={read} accept=".json,application/json" multiple={false} maxFiles={1} hint="ไฟล์ .json ที่ส่งออกจากแอปนี้ อ่านในเครื่องเท่านั้น" />
        <div role="alert">{error && <InfoNote tone="danger" title="ใช้ไฟล์นี้ไม่ได้">{error}</InfoNote>}</div>
      </div>
    );
  }

  const { plan, backup } = review;
  const names = new Map(plan.merged.categories.map((c) => [c.id, c.name]));
  const nothing = plan.added === 0 && plan.changed.length === 0 && plan.removed === 0;
  const counts = [['เพิ่ม', plan.added], ['เปลี่ยน', plan.changed.length], ['ลบ', plan.removed], ['เหมือนเดิม', plan.unchanged]] as const;
  const titleOf = (row: Synced) => {
    const r = row as unknown as { name?: string; categoryId?: string; year?: number };
    return r.name || (r.year && `ภาษีปี ${thaiYear(r.year)}`) || (r.categoryId && names.get(r.categoryId)) || 'ไม่มีชื่อ';
  };

  const confirm = () => run(async () => {
    await applyImport(backup);
    await postDueRecurring(toISODate(new Date()));
    setReview(null);
    toast.success('รวมข้อมูลแล้ว');
    onDone?.();
  });

  return (
    <div className="space-y-5" data-testid="review">
      <div>
        <h3 className="font-sans text-base font-semibold text-ink">ตรวจก่อนรวมข้อมูล</h3>
        <p className="text-xs text-ink-mute">ไฟล์ส่งออกเมื่อ {new Date(backup.exportedAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counts.map(([label, n]) => (
          <div key={label} className="rounded-xl bg-ink/4 px-4 py-3">
            <dt className="text-xs text-ink-mute">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums text-ink" data-testid={`count-${label}`}>{n}</dd>
          </div>
        ))}
      </dl>
      {plan.changed.length > 0 && (
        <Accordion
          items={plan.changed.slice(0, 100).map((c) => ({
            id: `${c.table}:${c.after.id}`,
            title: titleOf(c.after),
            subtitle: `${TABLE[c.table]} · ใช้ฉบับที่แก้ล่าสุด`,
            content: (
              <ul className="space-y-1 text-sm">
                {differences(c.before, c.after, (id) => names.get(id) ?? 'อื่นๆ').map((d) => (
                  <li key={d.label} className="wrap-anywhere"><span className="text-ink-mute">{d.label}:</span> {d.from} → <b className="text-ink">{d.to}</b></li>
                ))}
              </ul>
            ),
          }))}
        />
      )}
      {plan.possibleDuplicateRules.length > 0 && (
        <InfoNote tone="warn" title="รายการประจำอาจซ้ำ">
          {plan.possibleDuplicateRules.map(([a]) => a.name).join(', ')} ถูกตั้งไว้ทั้งสองเครื่อง หลังรวมแล้วให้ลบออกหนึ่งรายการที่หน้ารายการประจำ ไม่เช่นนั้นจะลงซ้ำทุกเดือน
        </InfoNote>
      )}
      {plan.duplicateCategories.length > 0 && (
        <InfoNote tone="warn" title="หมวดชื่อซ้ำ">
          {plan.duplicateCategories.map(([a]) => a.name).join(', ')} มีในทั้งสองเครื่อง จะเก็บไว้ทั้งสองหมวด เปลี่ยนชื่อหรือซ่อนได้ภายหลัง
        </InfoNote>
      )}
      <div className="flex flex-wrap gap-2">
        <LoadingButton status={saving ? 'loading' : 'idle'} onClick={confirm}>{nothing ? 'ข้อมูลตรงกันแล้ว ปิด' : 'รวมข้อมูล'}</LoadingButton>
        <Button variant="ghost" disabled={saving} onClick={() => setReview(null)}>ยกเลิก</Button>
      </div>
    </div>
  );
}
