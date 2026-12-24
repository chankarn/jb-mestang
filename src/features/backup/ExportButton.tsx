import { Share } from 'lucide-react';
import { LoadingButton } from '@/components/Loading';
import { toast } from '@/components/feedback';
import { deliverFile, exportBackup, markExported } from '@/data/backup';
import { useSave } from '@/features/shared/hooks';

export function ExportButton({ className }: { className?: string }) {
  const { saving, run } = useSave();
  const send = () => run(async () => {
    const result = await deliverFile(await exportBackup());
    if (result === 'cancelled') return;
    await markExported();
    toast.success(result === 'shared' ? 'ส่งออกแล้ว' : 'บันทึกไฟล์ลงในโฟลเดอร์ดาวน์โหลดแล้ว');
  });
  return <LoadingButton className={className} status={saving ? 'loading' : 'idle'} onClick={send}><Share size={18} /> ส่งออกข้อมูล</LoadingButton>;
}
