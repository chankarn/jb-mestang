import { useLiveQuery } from 'dexie-react-hooks';
import { InfoNote, SectionCard } from '@/components/admin/kit';
import { db } from '@/data/db';
import { toISODate } from '@/domain/dates';
import { Page } from '@/features/shared/Page';
import { thaiDate } from '@/lib/thai-date';
import { ExportButton } from './ExportButton';
import { ImportPanel } from './ImportPanel';

/** วันที่ส่งออกล่าสุดของเครื่องนี้ */
export function useLastExport(): string {
  const row = useLiveQuery(() => db.local.get('lastExportAt'));
  return row ? thaiDate(toISODate(new Date(Number(row.value)))) : 'ยังไม่เคย';
}

export default function Backup() {
  const last = useLastExport();
  return (
    <Page title="สำรองและรวมข้อมูล" description="ใช้ไฟล์เดียวกันทั้งเก็บสำรองและส่งไปรวมกับอีกเครื่อง">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <SectionCard title="ส่งไปอีกเครื่อง" hint={`ส่งออกล่าสุด: ${last}`}>
          <p className="text-sm text-ink-soft">ส่งออกแล้วใช้ AirDrop ส่งไฟล์ไปอีกเครื่อง หรือเก็บไว้ใน Files เพื่อสำรอง</p>
          <InfoNote tone="warn">ไฟล์ไม่ได้เข้ารหัส ใครได้ไฟล์นี้ไปเปิดดูข้อมูลการเงินทั้งหมดได้</InfoNote>
          <ExportButton />
        </SectionCard>
        <SectionCard title="รับจากอีกเครื่อง" hint="ข้อมูลที่มีเฉพาะในเครื่องนี้ไม่หาย และนำเข้าไฟล์เดิมซ้ำได้">
          <ImportPanel />
        </SectionCard>
      </div>
      <InfoNote title="อยากให้สองเครื่องตรงกัน">ส่งจากเครื่องแรกไปรวมที่เครื่องที่สอง แล้วส่งจากเครื่องที่สองกลับมารวมที่เครื่องแรก</InfoNote>
    </Page>
  );
}
