import { lazy, useState, type ComponentType } from 'react';

type Load = () => Promise<{ default: ComponentType }>;
const loaders: (() => Promise<unknown>)[] = [];

/**
 * หน้าที่แยกไฟล์ไว้ ถ้าโหลดล่วงหน้าแล้วจะแสดงทันที
 * lazy() อย่างเดียวจะขึ้นโครงโหลดราว 300 ms ในการเปิดครั้งแรกเสมอ แม้ไฟล์อยู่ในเครื่องแล้ว
 */
export function page(load: Load): ComponentType {
  let ready: ComponentType | undefined;
  const loadOnce = () => load().then((m) => {
    ready = m.default;
    return m;
  });
  const Lazy = lazy(loadOnce);
  loaders.push(loadOnce);
  return function LoadedPage() {
    // เลือกครั้งเดียวตอนเปิดหน้า ไม่สลับกลางทาง ไม่งั้นค่าที่กรอกอยู่จะหาย
    const [Page] = useState<ComponentType>(() => ready ?? Lazy);
    return <Page />;
  };
}

export const preloadPages = () => Promise.allSettled(loaders.map((load) => load()));
