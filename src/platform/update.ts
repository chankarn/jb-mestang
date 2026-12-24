import { useEffect, useState } from 'react';

let waiting: ServiceWorker | null = null;
const subs = new Set<() => void>();

function found(worker: ServiceWorker) {
  waiting = worker;
  subs.forEach((f) => f());
}

/** ลงทะเบียน service worker เอง: โหลดหน้าใหม่เฉพาะแท็บที่กดอัปเดต แท็บอื่นที่กำลังกรอกฟอร์มไม่ถูกรบกวน */
export async function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    if (reg.waiting && navigator.serviceWorker.controller) found(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) found(worker);
      });
    });
    // แอปที่ติดตั้งบน iPhone เปิดค้างได้หลายวัน จึงตรวจเวอร์ชันใหม่ตอนกลับมาที่แอป
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {});
    });
  } catch (e) {
    console.error('ลงทะเบียน service worker ไม่สำเร็จ', e);
  }
}

function apply() {
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  waiting?.postMessage({ type: 'SKIP_WAITING' });
}

export function useAppUpdate(): { ready: boolean; apply: () => void } {
  const [ready, setReady] = useState(waiting !== null);
  useEffect(() => {
    const sync = () => setReady(waiting !== null);
    sync();
    subs.add(sync);
    return () => {
      subs.delete(sync);
    };
  }, []);
  return { ready, apply };
}
