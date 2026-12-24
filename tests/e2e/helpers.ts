import type { Page } from '@playwright/test';
import type { Dataset } from '../../src/domain/types';
import { TODAY } from '../demo';

export const setToday = (page: Page, date = TODAY) => page.clock.setFixedTime(new Date(`${date}T10:00:00+07:00`));

/** เปิดแอปครั้งแรกให้สร้างฐานข้อมูล แล้วแทนที่ด้วยชุดที่กำหนด */
export async function seed(page: Page, dataset: Dataset, date = TODAY) {
  await setToday(page, date);
  await page.goto('/');
  await page.getByRole('heading', { name: 'มีตังค์' }).waitFor();
  await page.evaluate(async (rows) => {
    const db = await new Promise<IDBDatabase>((ok, no) => {
      const r = indexedDB.open('jb-mestang');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    const t = db.transaction(Object.keys(rows), 'readwrite');
    for (const [name, list] of Object.entries(rows)) {
      if (list.length) t.objectStore(name).clear();
      for (const row of list) t.objectStore(name).put(row);
    }
    await new Promise((ok, no) => {
      t.oncomplete = ok;
      t.onerror = no;
    });
    db.close();
  }, dataset as unknown as Record<string, object[]>);
  await page.goto('/');
  await page.getByTestId('balance').waitFor();
}

export const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
