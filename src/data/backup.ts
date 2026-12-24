import { format } from 'date-fns';
import { TABLES, planImport } from '@/domain/merge';
import type { BackupFile, Result } from '@/domain/types';
import { SCHEMA_VERSION, db, readAll, syncedTables } from './db';
import { backupSchema } from './schemas';

export async function exportBackup(): Promise<File> {
  const now = new Date();
  const backup: BackupFile = {
    app: 'jb-mestang',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    deviceId: String((await db.local.get('deviceId'))?.value ?? ''),
    data: await db.transaction('r', syncedTables(), readAll),
  };
  return new File([JSON.stringify(backup)], `jb-mestang-${format(now, 'yyyy-MM-dd-HHmm')}.json`, { type: 'application/json' });
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function deliverFile(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  // แผ่นแชร์เฉพาะจอสัมผัส: บน Mac ดาวน์โหลดไฟล์ตรงกว่า
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    }
  }
  download(file);
  return 'downloaded';
}

export const markExported = () => db.local.put({ key: 'lastExportAt', value: Date.now() });

export async function readBackup(file: File): Promise<Result<BackupFile, 'not_json' | 'not_ours' | 'newer_version' | 'corrupt'>> {
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: 'not_json' };
  }
  const head = (json ?? {}) as { app?: unknown; schemaVersion?: unknown };
  if (head.app !== 'jb-mestang') return { ok: false, error: 'not_ours' };
  if (typeof head.schemaVersion === 'number' && head.schemaVersion > SCHEMA_VERSION) return { ok: false, error: 'newer_version' };
  const parsed = backupSchema.safeParse(json);
  return parsed.success ? { ok: true, value: parsed.data as BackupFile } : { ok: false, error: 'corrupt' };
}

export async function applyImport(backup: BackupFile): Promise<void> {
  await db.transaction('rw', syncedTables(), async () => {
    // อ่านใหม่ตอนเขียน: ข้อมูลอาจเปลี่ยนหลังเปิดหน้าตรวจ
    const { merged } = planImport(await readAll(), backup.data);
    for (const table of TABLES) {
      await db.table(table).clear();
      await db.table(table).bulkAdd(merged[table]);
    }
  });
}
