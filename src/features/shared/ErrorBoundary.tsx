import { Component, type ReactNode } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui';

/** ไฟล์ของหน้าหายไปหลังแอปอัปเดตจากอีกแท็บ */
const isStaleChunk = (e: Error) => /dynamically imported module|Importing a module script|module script failed/i.test(e.message);

export function FatalError({ error }: { error: Error }) {
  const stale = isStaleChunk(error);
  const blocked = /IndexedDB|OpenFailed|MissingAPI|InvalidState|Security/i.test(`${error.name} ${error.message}`);
  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <EmptyState
        kind="error"
        title={stale ? 'แอปมีเวอร์ชันใหม่' : blocked ? 'เปิดที่เก็บข้อมูลในเครื่องไม่ได้' : 'เปิดหน้านี้ไม่ได้'}
        description={
          stale
            ? 'โหลดแอปใหม่เพื่อใช้งานต่อ ข้อมูลของคุณยังอยู่ครบ'
            : blocked
              ? 'มักเกิดเมื่อเปิดในโหมดส่วนตัว หรือพื้นที่ในเครื่องเต็ม ลองเปิดในหน้าต่างปกติแล้วโหลดใหม่'
              : 'ข้อมูลของคุณยังอยู่ในเครื่อง ลองโหลดแอปใหม่'
        }
        action={<Button onClick={() => location.reload()}>โหลดใหม่</Button>}
      />
    </div>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? <FatalError error={this.state.error} /> : this.props.children;
  }
}
