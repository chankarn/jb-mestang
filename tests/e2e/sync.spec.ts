import { expect, test, type Browser, type Page } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { DEFAULT_CATEGORIES } from '../../src/data/seed';
import { TODAY, demo } from '../demo';
import { data, rule, settings, tx } from '../factory';
import { seed, setToday } from './helpers';

async function exportFile(page: Page): Promise<string> {
  await page.goto('/backup');
  await expect(page.getByText('ไฟล์ไม่ได้เข้ารหัส')).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'ส่งออกข้อมูล' }).click()]);
  expect(file.suggestedFilename()).toMatch(/^jb-mestang-\d{4}-\d{2}-\d{2}-\d{4}\.json$/);
  return file.path();
}
const importFile = async (page: Page, path: string) => {
  await page.goto('/backup');
  await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: await readFile(path) });
};
const dump = (page: Page) => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('jb-mestang'); r.onsuccess = () => ok(r.result); });
  const names = [...db.objectStoreNames].filter((n) => n !== 'local');
  const t = db.transaction(names);
  const rows = await Promise.all(names.map((n) => new Promise((ok) => { const r = t.objectStore(n).getAll(); r.onsuccess = () => ok(r.result); })));
  db.close();
  return JSON.stringify(rows, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
});
const second = async (browser: Browser) => (await browser.newContext()).newPage();

test('US-17 AC1, US-17 AC4, US-17 AC8, US-16 AC1, US-16 AC3: ส่งไปกลับสองเครื่องแล้วข้อมูลเหมือนกัน', async ({ page, browser }) => {
  const shared = data({ categories: DEFAULT_CATEGORIES, settings: [settings()], recurring: [rule({ day: 20 })] });
  await seed(page, { ...shared, transactions: [tx({ id: 'x', name: 'กาแฟ', amount: 6500 }), tx({ id: 'onlyA', name: 'เฉพาะเอ' })] });
  const other = await second(browser);
  await seed(other, { ...shared, transactions: [tx({ id: 'x', name: 'กาแฟ', amount: 9900, updatedAt: 50 }), tx({ id: 'onlyB', name: 'เฉพาะบี' })] });

  await importFile(other, await exportFile(page));
  await expect(other.getByTestId('count-เพิ่ม')).toHaveText('1');
  await expect(other.getByTestId('count-เปลี่ยน')).toHaveText('0');
  await other.getByRole('button', { name: 'รวมข้อมูล', exact: true }).dblclick();
  await expect(other.getByText('รวมข้อมูลแล้ว')).toBeVisible();

  await importFile(page, await exportFile(other));
  await expect(page.getByTestId('count-เปลี่ยน')).toHaveText('1');
  await page.getByRole('button', { name: /กาแฟ/ }).click();
  await expect(page.getByTestId('review')).toContainText('฿65 → ฿99');
  await page.getByRole('button', { name: 'รวมข้อมูล', exact: true }).click();
  await expect(page.getByText('รวมข้อมูลแล้ว')).toBeVisible();
  expect(await dump(page)).toBe(await dump(other));
  await page.goto('/transactions');
  await expect(page.getByTestId('entry')).toHaveCount(4);
});

test('US-01 AC4, US-17 AC9: เริ่มจากไฟล์อีกเครื่อง และปฏิเสธไฟล์ผิด', async ({ page, browser }) => {
  await seed(page, demo());
  const path = await exportFile(page);
  const other = await second(browser);
  await setToday(other);
  await other.goto('/');
  await other.getByRole('button', { name: 'ใช้ในเบราว์เซอร์ต่อ' }).click();
  await other.getByText('นำข้อมูลมาจากอีกเครื่อง').click();
  await other.getByRole('button', { name: 'ต่อไป' }).click();
  await other.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await expect(other.getByText('ใช้ไฟล์นี้ไม่ได้')).toBeVisible();
  await other.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: await readFile(path) });
  await other.getByRole('button', { name: 'รวมข้อมูล', exact: true }).click();
  await expect(other.getByTestId('balance')).toHaveText('฿70,377');
});

test('US-16 AC4, US-16 AC5: เตือนให้สำรองเมื่อเกิน 14 วัน และปิดได้', async ({ page }) => {
  await seed(page, demo());
  await setToday(page, '2027-01-07');
  await page.goto('/');
  await expect(page.getByTestId('balance')).toBeVisible();
  await expect(page.getByText('ยังไม่เคยสำรองข้อมูล')).toHaveCount(0);
  await setToday(page, '2027-01-08');
  await page.goto('/');
  await expect(page.getByText('ยังไม่เคยสำรองข้อมูล')).toBeVisible();
  await page.getByRole('button', { name: 'ปิด 7 วัน' }).click();
  await expect(page.getByText('ยังไม่เคยสำรองข้อมูล')).toHaveCount(0);
});

test.describe('service worker', () => {
  test.beforeEach(({ browserName }) => test.skip(browserName !== 'chromium', 'WebKit ของ Playwright ไม่รองรับ service worker แบบออฟไลน์'));

  test('US-18 AC1, US-18 AC4: ออฟไลน์ใช้ได้ทุกหน้า บันทึกได้ และไม่มีคำขอออกนอกแอป', async ({ page, context }) => {
    const outside: string[] = [];
    context.on('request', (r) => { if (!r.url().startsWith('http://localhost:4321/') && !/^(data|blob):/.test(r.url()) || r.method() !== 'GET') outside.push(r.url()); });
    await seed(page, demo());
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    for (const [path, title] of [['/', 'ภาพรวม'], ['/transactions', 'รายการ'], ['/jobs', 'รายได้เสริม'], ['/recurring', 'รายการประจำ'], ['/goals', 'เป้าออม'], ['/categories', 'หมวดและงบ'], ['/tax', 'สรุปภาษี'], ['/backup', 'สำรองและรวมข้อมูล'], ['/settings', 'ตั้งค่า']]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    }
    await page.goto('/');
    await page.getByRole('button', { name: 'จดรายการ' }).click();
    await page.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('77');
    await page.getByRole('dialog').getByText('อาหาร').click();
    await page.getByRole('button', { name: 'บันทึก' }).click();
    await expect(page.getByTestId('balance')).toHaveText('฿70,300');
    await page.reload();
    await expect(page.getByTestId('balance')).toHaveText('฿70,300');
    expect(outside).toEqual([]);
  });

  test('US-18 AC3: มีเวอร์ชันใหม่ให้กดเอง แท็บอื่นไม่ถูกโหลดใหม่ ข้อมูลอยู่ครบ', async ({ context }) => {
    let version = 1;
    const types: Record<string, string> = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
    const server = createServer((req, res) => {
      const path = req.url!.split('?')[0];
      const file = extname(path) ? path : '/index.html';
      readFile(join('dist', file)).then(
        (body) => { res.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream').end(path === '/sw.js' ? `${body}\n// v${version}` : body); },
        () => res.writeHead(404).end(),
      );
    });
    await new Promise<void>((ok) => server.listen(0, ok));
    const url = `http://localhost:${(server.address() as { port: number }).port}/`;
    try {
      const [page, form] = [await context.newPage(), await context.newPage()];
      await page.goto(url);
      await page.getByRole('button', { name: 'ใช้ในเบราว์เซอร์ต่อ' }).click();
      await page.getByRole('button', { name: 'ต่อไป' }).click();
      await page.getByRole('spinbutton', { name: 'ตอนนี้มีเงินอยู่เท่าไร' }).fill('123');
      await page.getByRole('button', { name: 'ข้ามเงินเดือน' }).click();
      await expect(page.getByTestId('balance')).toHaveText('฿123');
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
      await page.reload();
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await form.goto(url);
      await form.getByRole('button', { name: 'จดรายการ' }).click();
      await form.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('55');

      version = 2;
      await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r!.update()).then(() => undefined));
      await expect(page.getByText('มีเวอร์ชันใหม่')).toBeVisible();
      await expect(form.getByRole('spinbutton', { name: 'จำนวนเงิน' })).toHaveValue('55');
      await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'อัปเดต' }).click()]);
      await expect(page.getByTestId('balance')).toHaveText('฿123');
      await expect(page.getByText('มีเวอร์ชันใหม่')).toHaveCount(0);
      await expect(form.getByRole('spinbutton', { name: 'จำนวนเงิน' })).toHaveValue('55');
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
});

test('เปิดฐานข้อมูลไม่ได้ แสดงสาเหตุ ไม่ใช่หน้าขาว (PRD ข้อ 6)', async ({ page }) => {
  await setToday(page, TODAY);
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('blocked', 'SecurityError'); };
  });
  await page.goto('/');
  await expect(page.getByText('เปิดที่เก็บข้อมูลในเครื่องไม่ได้')).toBeVisible();
});
