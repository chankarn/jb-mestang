import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { SectionCard } from '@/components/admin/kit';
import { SegmentedControl } from '@/components/SegmentedControl';
import { LoadingButton } from '@/components/Loading';
import { Dialog } from '@/components/Overlay';
import { useTheme } from '@/components/ThemeProvider';
import { toast } from '@/components/feedback';
import { Button, Field, Input } from '@/components/ui';
import { useData } from '@/data/live';
import { saveSettings, wipeAll } from '@/data/repo';
import { ExportButton } from '@/features/backup/ExportButton';
import { useLastExport } from '@/features/backup/Backup';
import { Page } from '@/features/shared/Page';
import { BahtField, TextField, signedBahtSchema } from '@/features/shared/form';
import { useDialog, useSave } from '@/features/shared/hooks';
import { toBaht } from '@/lib/money';
import { isInstalled } from '@/platform/install';
import { requestPersistentStorage, type StorageState } from '@/platform/storage';

const schema = z.object({ displayName: z.string().trim().max(40, 'ชื่อยาวได้ไม่เกิน 40 ตัวอักษร'), openingBalance: signedBahtSchema });
const WIPE_WORD = 'ล้างข้อมูล';
const STORAGE: Record<StorageState, string> = {
  granted: 'อนุญาตแล้ว เบราว์เซอร์จะไม่ลบข้อมูลเอง',
  denied: 'ยังไม่อนุญาต เบราว์เซอร์อาจลบข้อมูลเมื่อพื้นที่เหลือน้อย ติดตั้งแอปและส่งออกไฟล์สำรองไว้',
  unsupported: 'เบราว์เซอร์นี้ไม่บอกสถานะ ส่งออกไฟล์สำรองไว้เป็นระยะ',
};

function WipeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState('');
  const { saving, run } = useSave();
  const wipe = () => run(async () => {
    await wipeAll();
    toast.success('ล้างข้อมูลแล้ว');
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      tone="danger"
      title="ล้างข้อมูลทั้งหมดในเครื่องนี้?"
      description="กู้คืนไม่ได้ถ้าไม่มีไฟล์สำรอง"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>ยกเลิก</Button>
          <LoadingButton variant="danger" disabled={text.trim() !== WIPE_WORD} status={saving ? 'loading' : 'idle'} onClick={wipe}>ล้างข้อมูล</LoadingButton>
        </>
      }
    >
      <div className="space-y-5">
        <ExportButton className="w-full" />
        <Field label={`พิมพ์คำว่า "${WIPE_WORD}" เพื่อยืนยัน`}><Input value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" /></Field>
      </div>
    </Dialog>
  );
}

export default function SettingsPage() {
  const { profile } = useData();
  const { choice, setChoice } = useTheme();
  const { saving, run } = useSave();
  const wipe = useDialog();
  const last = useLastExport();
  const [storage, setStorage] = useState<StorageState | null>(null);
  useEffect(() => {
    void requestPersistentStorage().then(setStorage);
  }, []);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: profile?.displayName ?? '', openingBalance: toBaht(profile?.openingBalance ?? 0) },
  });
  const submit = form.handleSubmit((v) => run(async () => {
    await saveSettings(v);
    toast.success('บันทึกการตั้งค่าแล้ว');
  }));

  return (
    <Page title="ตั้งค่า">
      <SectionCard title="โปรไฟล์และเงินตั้งต้น">
        <form onSubmit={submit} noValidate className="max-w-md space-y-5">
          <TextField control={form.control} name="displayName" label="ชื่อที่แสดง" maxLength={40} />
          <BahtField control={form.control} name="openingBalance" label="เงินตั้งต้น" hint="เงินที่มีอยู่ก่อนเริ่มจดในแอป ติดลบได้" />
          <LoadingButton type="submit" status={saving ? 'loading' : 'idle'}>บันทึก</LoadingButton>
        </form>
      </SectionCard>
      <SectionCard title="ธีม">
        <SegmentedControl label="ธีม" value={choice} onChange={setChoice} options={[{ value: 'light', label: 'สว่าง' }, { value: 'dark', label: 'มืด' }]} />
      </SectionCard>
      <SectionCard title="ข้อมูลในเครื่อง">
        <dl className="space-y-4 text-sm">
          <div><dt className="text-ink-mute">การเก็บข้อมูลถาวร</dt><dd className="font-medium text-ink" data-testid="storage">{storage ? STORAGE[storage] : 'กำลังตรวจ…'}</dd></div>
          <div><dt className="text-ink-mute">การติดตั้ง</dt><dd className="font-medium text-ink">{isInstalled() ? 'ติดตั้งแล้ว' : 'เปิดผ่านเบราว์เซอร์อยู่'}</dd></div>
          <div><dt className="text-ink-mute">ส่งออกล่าสุด</dt><dd className="font-medium text-ink">{last}</dd></div>
          <div><dt className="text-ink-mute">เวอร์ชันแอป</dt><dd className="font-medium text-ink">{__APP_VERSION__}</dd></div>
        </dl>
      </SectionCard>
      <SectionCard title="ล้างข้อมูล" hint="ลบทุกอย่างในเครื่องนี้ ไม่กระทบอีกเครื่อง">
        <Button variant="outline" onClick={() => wipe.show()}>ล้างข้อมูลทั้งหมด</Button>
      </SectionCard>
      {wipe.key > 0 && <WipeDialog key={wipe.key} open={wipe.open} onClose={wipe.close} />}
    </Page>
  );
}
