import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { DEFAULT_CATEGORIES } from '../../src/data/seed';
import { demo } from '../demo';
import { data, settings, tx } from '../factory';
import { overflow, seed } from './helpers';

const PAGES = ['/', '/transactions', '/jobs', '/recurring', '/goals', '/categories', '/tax', '/backup', '/settings'];

test('US-15 AC5, US-15 AC6: เห็นส่วนสำคัญของ dashboard โดยไม่ต้องเลื่อน', async ({ page, isMobile }) => {
  await seed(page, demo());
  await expect(page.locator('.recharts-surface').first()).toBeVisible();
  const bottom = (l: ReturnType<typeof page.locator>) => l.evaluate((e) => e.getBoundingClientRect().bottom);
  const height = page.viewportSize()!.height;
  expect(await bottom(page.locator('.stat-card', { hasText: 'ส่วนต่างเดือนนี้' }))).toBeLessThanOrEqual(height);
  if (!isMobile) for (const title of ['รายรับเทียบรายจ่าย', 'รายจ่ายตามหมวด']) {
    expect(await bottom(page.locator('div', { has: page.getByText(title, { exact: true }) }).filter({ has: page.locator('.recharts-surface') }).last().locator('.recharts-surface').first())).toBeLessThanOrEqual(height);
  }
});

for (const width of [360, 390, 1024, 1280, 1440]) {
  test(`ค่ายาวสุดไม่ล้นที่ ${width}px (US-07, US-13, US-15 AC6)`, async ({ page, isMobile }) => {
    test.skip(isMobile !== width < 1000);
    await page.setViewportSize({ width, height: 844 });
    await seed(page, { ...demo({ long: true }), transactions: [...demo().transactions, tx({ id: 'max', amount: 9999999999, name: 'ก'.repeat(100), note: 'ข'.repeat(500) })] });
    for (const path of PAGES) {
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).waitFor();
      await page.waitForTimeout(400);
      expect(await overflow(page), path).toBe(0);
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll('.stat-card > p, [data-testid=balance]')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
      expect(clipped, path).toEqual([]);
    }
  });
}

for (const theme of ['light', 'dark']) {
  test(`WCAG AA ธีม ${theme} ทุกหน้า`, async ({ page, isMobile }) => {
    test.skip(isMobile && theme === 'dark', 'ตรวจครั้งเดียวพอต่อธีม');
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seed(page, demo());
    await page.evaluate((t) => localStorage.setItem('theme', t), theme);
    const found: string[] = [];
    for (const path of PAGES) {
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).waitFor();
      await page.waitForTimeout(500);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      // ป้ายของปุ่มค้นหาและเมนูผู้ใช้อยู่ในไฟล์ kit ซึ่งแอปแก้ไม่ได้ (docs/pipeline/KIT_ISSUES.md)
      const ours = violations.filter((v) => v.id !== 'label-content-name-mismatch' || v.nodes.some((n) => !/ค้นหาเมนู|เมนูผู้ใช้/.test(n.html)));
      found.push(...ours.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`));
    }
    expect(found).toEqual([]);
  });
}

test('ความเร็วเมื่อมี 10,000 รายการ: เปิดใน 2 วินาที บันทึกแล้วยอดเปลี่ยนใน 200 ms', async ({ page, isMobile }) => {
  test.skip(isMobile);
  const many = Array.from({ length: 10_000 }, (_, i) => tx({ id: `p${i}`, amount: 100 + i, date: `2026-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 24)).padStart(2, '0')}` }));
  await seed(page, { ...demo(), transactions: many });
  const start = Date.now();
  await page.reload();
  await page.getByTestId('balance').waitFor();
  const open = Date.now() - start;
  await page.getByRole('button', { name: 'จดรายการ' }).click();
  await page.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('50');
  await page.getByRole('dialog').getByText('อาหาร').click();
  const save = await page.evaluate(async () => {
    const balance = document.querySelector('[data-testid=balance]')!;
    const before = balance.textContent;
    const button = [...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent?.startsWith('บันทึก')) as HTMLButtonElement;
    const t0 = performance.now();
    button.click();
    while (balance.textContent === before) {
      if (performance.now() - t0 > 5000) return -1;
      await new Promise(requestAnimationFrame);
    }
    return Math.round(performance.now() - t0);
  });
  console.log(`10,000 รายการ: เปิด ${open} ms · บันทึก ${save} ms`);
  expect(open).toBeLessThan(2000);
  expect(save).toBeGreaterThan(0);
  expect(save).toBeLessThan(200);
});

test('US-15 AC7: ยังไม่มีข้อมูล ทุกส่วนบอกว่าต้องทำอะไรต่อ ไม่มีกราฟเปล่า', async ({ page }) => {
  await seed(page, data({ categories: DEFAULT_CATEGORIES, settings: [settings()] }));
  for (const text of ['จดรายการแรกเพื่อเริ่มเห็นกราฟ', 'เพิ่มงานรายได้เสริมเพื่อติดตามเงินค้างรับ', 'ตั้งงบให้หมวดรายจ่ายเพื่อดูว่าใช้ไปเท่าไร', 'ตั้งเป้าแรก แล้วดูว่าต้องออมเดือนละเท่าไร', 'ตั้งเงินเดือนหรือค่าน้ำค่าไฟ']) {
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await expect(page.locator('.recharts-surface')).toHaveCount(0);
});

test('US-18 AC2: มีข้อมูลครบสำหรับติดตั้งเป็นแอป', async ({ page, request }) => {
  await page.goto('/');
  const manifest = await (await request.get((await page.locator('link[rel=manifest]').getAttribute('href'))!)).json();
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '/' });
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  for (const src of [...manifest.icons.map((i: { src: string }) => i.src), await page.locator('link[rel=apple-touch-icon]').getAttribute('href')]) {
    const r = await request.get(new URL(src, page.url()).href);
    expect(r.headers()['content-type'], src).toContain('image/png');
  }
});

test('US-15 AC1: ยอดเดือนนี้แสดงครบทุกหลักในหน้าต่าง Mac ที่แคบลง', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await seed(page, demo());
  for (const width of [1024, 1100, 1280, 1399, 1400]) {
    await page.setViewportSize({ width, height: 800 });
    const cards = page.locator('.stat-card > p');
    await expect(cards.filter({ hasText: '฿17,385.50' })).toBeVisible();
    expect(await cards.evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)), `${width}px`).toEqual([]);
  }
});
