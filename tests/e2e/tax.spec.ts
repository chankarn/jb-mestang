import { expect, test, type Page } from '@playwright/test';
import { DEFAULT_CATEGORIES } from '../../src/data/seed';
import type { Dataset } from '../../src/domain/types';
import { demo } from '../demo';
import { data, job, rule, settings, taxProfile } from '../factory';
import { overflow, seed } from './helpers';

const base = (p: Partial<Dataset> = {}) => data({ categories: DEFAULT_CATEGORIES, settings: [settings({ openingBalance: 1000000 })], ...p });
const review = (receivedDate = '2026-05-10') => job({ id: 'j', name: 'รีวิว', gross: 6000000, withheld: 180000, withholdingRateBp: 300, receivedDate });
const salary = rule({ amount: 4000000 });
const field = (page: Page, name: string) => page.getByRole('dialog').getByRole('spinbutton', { name, exact: true });
const fill = async (page: Page, name: string, value: string) => {
  await field(page, name).fill(value);
  await page.keyboard.press('Tab');
};
const save = (page: Page) => page.getByRole('dialog').getByRole('button', { name: 'บันทึก' });
const WITHHELD = 'ภาษีที่นายจ้างหักไว้';

test('US-20 AC1, US-20 AC4, US-20 AC5: เปิดหน้าแล้วเห็นผลทันทีโดยไม่ต้องกรอก', async ({ page }) => {
  await seed(page, base({ recurring: [salary], jobs: [review()] }));
  await page.goto('/tax');
  await expect(page.getByTestId('tax-income')).toContainText('฿540,000');
  await expect(page.getByTestId('tax-balance')).toContainText('ต้องจ่ายเพิ่มราว');
  await expect(page.getByTestId('tax-balance')).toContainText('฿4,200');
  await expect(page.locator('.stat-card', { hasText: 'ภาษีทั้งปี' })).toContainText('฿14,450');
  await expect(page.getByTestId('tax-notes')).toContainText('เงินเดือน 12 เดือนที่ไม่ได้ลงไว้');
  await expect(page.getByTestId('tax-notes')).toContainText('ต้องยื่น ภ.ง.ด.90 ภายใน 31 มี.ค. 2570');
  await page.getByRole('button', { name: 'ดูวิธีคิด' }).click();
  await expect(page.getByTestId('tax-steps')).toContainText('−฿10,500');
  await expect(page.getByTestId('tax-steps')).toContainText('฿369,500');
});

test('US-20 AC6: ขึ้นปีใหม่บอกว่าใช้กฎปีไหน ดูปีที่แล้วได้ และปีเก่าไม่คำนวณ', async ({ page }) => {
  await seed(page, base({ recurring: [salary], jobs: [review(), { ...review('2024-05-10'), id: 'old' }] }), '2027-01-02');
  await page.goto('/tax');
  await expect(page.getByText('ใช้กฎปี 2569 ไปก่อน')).toBeVisible();
  await page.goto('/tax?y=2026');
  await expect(page.getByTestId('tax-balance')).toContainText('฿4,200');
  await expect(page.getByText('ไปก่อน')).toHaveCount(0);
  await page.goto('/tax?y=2024');
  await expect(page.getByText('แอปประมาณภาษีได้ตั้งแต่ปี 2568')).toBeVisible();
});

test('US-20 AC7: ยังไม่มีรายได้บอกว่าต้องเพิ่มอะไร', async ({ page }) => {
  await seed(page, base());
  await page.goto('/tax');
  await expect(page.getByText('ยังไม่มีรายได้ของปี 2569')).toBeVisible();
});

test('US-20 AC8: กด ? แล้วเห็นที่มาของส่วนที่นายจ้างน่าจะหัก', async ({ page }) => {
  await seed(page, base({ recurring: [salary] }));
  await page.goto('/tax');
  await page.getByTestId('tax-withheld').getByRole('button').click();
  await expect(page.getByRole('note')).toContainText('เงินเดือน ฿480,000 − ค่าใช้จ่าย ฿100,000 − ส่วนตัว ฿60,000 − ประกันสังคม ฿10,500 เหลือ ฿309,500 คิดภาษีได้ ฿8,450');
  const box = (await page.getByRole('note').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('note')).toHaveCount(0);
});

test('US-20 AC9: ช่องเติมค่าให้แล้ว แก้ช่องเดียว กดบันทึกซ้ำ เปิดใหม่ยังอยู่', async ({ page }) => {
  await seed(page, base({ recurring: [salary], jobs: [review()] }));
  await page.goto('/tax');
  await page.getByRole('button', { name: 'ปรับตัวเลข' }).click();
  await expect(field(page, WITHHELD)).toHaveValue('8,450');
  await fill(page, WITHHELD, '0');
  await save(page).dblclick();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByTestId('tax-balance')).toContainText('฿12,650');
  await expect(page.getByTestId('tax-withheld')).toContainText('ปรับเอง');
  await page.reload();
  await expect(page.getByTestId('tax-balance')).toContainText('฿12,650');
  await page.getByRole('button', { name: 'ปรับตัวเลข' }).click();
  await expect(field(page, WITHHELD)).toHaveValue('0');
});

test('US-20 AC9: กลับไปใช้ค่าที่แอปคิดทั้งหมด', async ({ page }) => {
  await seed(page, base({ recurring: [salary], jobs: [review()], taxProfiles: [taxProfile({ salaryWithheld: 0, rmf: 1000000 })] }));
  await page.goto('/tax');
  await expect(page.getByTestId('tax-withheld')).toContainText('ปรับเอง');
  await page.getByRole('button', { name: 'ปรับตัวเลข' }).click();
  await page.getByRole('button', { name: 'ใช้ค่าที่แอปคิดทั้งหมด' }).click();
  await expect(field(page, WITHHELD)).toHaveValue('8,450');
  await save(page).click();
  await expect(page.getByTestId('tax-balance')).toContainText('฿4,200');
  await expect(page.getByTestId('tax-withheld')).not.toContainText('ปรับเอง');
});

test('US-20 AC9: ยอดที่ถูกหักเกินเงินเดือนบันทึกไม่ได้', async ({ page }) => {
  await seed(page, base({ recurring: [salary] }));
  await page.goto('/tax');
  await page.getByRole('button', { name: 'ปรับตัวเลข' }).click();
  await fill(page, WITHHELD, '500000');
  await save(page).click();
  await expect(page.getByText('ต้องไม่น้อยกว่ายอดที่ถูกหักรวมกัน')).toBeVisible();
  await fill(page, WITHHELD, '5000');
  await save(page).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('US-20 AC10: เพิ่มประกันแล้วได้เงินคืน และบอกเมื่อถูกตัดตามเพดาน', async ({ page }) => {
  await seed(page, base({ recurring: [salary] }));
  await page.goto('/tax');
  await page.getByRole('button', { name: 'ปรับตัวเลข' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /ประกัน กองทุน/ }).click();
  await fill(page, 'เบี้ยประกันสุขภาพ', '30000');
  await save(page).click();
  await expect(page.getByTestId('tax-balance')).toContainText('น่าจะได้คืนราว');
  await page.getByRole('button', { name: 'ดูวิธีคิด' }).click();
  await expect(page.getByTestId('tax-steps')).toContainText('กรอก ฿30,000 ใช้ได้แค่นี้ตามเพดาน');
  await expect(page.getByTestId('tax-notes')).not.toContainText('ภาษีจะน้อยลง');
});

test('US-20 AC11: เปลี่ยนเป็น 40(8) หักตามจริงและเตือนยื่นครึ่งปี', async ({ page }) => {
  await seed(page, base({ recurring: [salary], jobs: [{ ...review(), gross: 20000000, withheld: 600000 }] }));
  await page.goto('/tax');
  await expect(page.getByTestId('tax-notes')).not.toContainText('ภ.ง.ด.94');
  await page.getByRole('button', { name: 'ปรับตัวเลข' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /วิธีคิดรายได้เสริม/ }).click();
  await page.getByText('ทำเป็นธุรกิจ 40(8)').click();
  await fill(page, 'ค่าใช้จ่ายจริงของรายได้เสริม', '70000');
  await save(page).click();
  await expect(page.getByTestId('tax-notes')).toContainText('ต้องยื่น ภ.ง.ด.94 ภายใน 30 ก.ย. 2569');
  await page.getByRole('button', { name: 'ดูวิธีคิด' }).click();
  await expect(page.getByTestId('tax-steps')).toContainText('−฿170,000');
});

test('US-20 AC9, US-20 AC10: ฟอร์มที่ยอดยาวสุดไม่ล้นจอ', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 360, height: 740 });
  await seed(page, demo({ long: true }));
  await page.goto('/tax');
  await page.getByRole('button', { name: 'ปรับตัวเลข' }).click();
  await expect(field(page, 'RMF')).toHaveValue('99,999,999.99');
  expect(await overflow(page)).toBe(0);
  expect(await page.getByRole('dialog').evaluate((d) => [d, ...d.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX + getComputedStyle(e).overflowY) && e.scrollWidth > e.clientWidth + 1).length)).toBe(0);
  await save(page).click();
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('US-20 AC9: ใส่เงินเดือนเดือนเดียวในช่องทั้งปี แอปถามและคูณ 12 ให้', async ({ page }) => {
  await seed(page, base({ jobs: [review()] }));
  await page.goto('/tax');
  await page.getByRole('button', { name: 'ปรับตัวเลข' }).click();
  await fill(page, 'เงินเดือนและโบนัสทั้งปี (ก่อนหัก)', '35500');
  await expect(page.getByText('ทั้งปีคือ ฿426,000')).toBeVisible();
  await page.getByRole('button', { name: 'คูณ 12 ให้เลย' }).click();
  await expect(field(page, 'เงินเดือนและโบนัสทั้งปี (ก่อนหัก)')).toHaveValue('426,000');
  await expect(page.getByRole('button', { name: 'คูณ 12 ให้เลย' })).toHaveCount(0);
  await save(page).click();
  await expect(page.getByTestId('tax-income')).toContainText('฿486,000');
});
