import { expect, test } from '@playwright/test';
import { DEFAULT_CATEGORIES } from '../../src/data/seed';
import { demo } from '../demo';
import { data, rule, settings, tx } from '../factory';
import { seed, setToday } from './helpers';

const empty = (opening = 100000) => data({ categories: DEFAULT_CATEGORIES, settings: [settings({ openingBalance: opening })] });

test('US-01 AC1, US-01 AC2, US-01 AC5: เริ่มใหม่พร้อมเงินเดือน', async ({ page }) => {
  await setToday(page, '2026-12-26');
  await page.goto('/');
  await expect(page.getByText('เป็นคนละชุด')).toBeVisible();
  await page.getByRole('button', { name: 'ใช้ในเบราว์เซอร์ต่อ' }).click();
  await expect(page.getByText('นำข้อมูลมาจากอีกเครื่อง')).toBeVisible();
  await page.getByRole('button', { name: 'ต่อไป' }).click();
  await page.getByRole('spinbutton', { name: 'ตอนนี้มีเงินอยู่เท่าไร' }).fill('5000');
  await page.getByRole('spinbutton', { name: 'เงินเดือนก่อนหักประกันสังคม' }).fill('30000');
  await page.getByRole('button', { name: 'เริ่มใช้งาน' }).dblclick();
  await expect(page.getByTestId('balance')).toHaveText('฿35,000');
  await page.goto('/recurring');
  await expect(page.getByTestId('rule')).toHaveCount(1);
});

test('US-01 AC3: ข้ามเงินเดือน', async ({ page }) => {
  await setToday(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'ใช้ในเบราว์เซอร์ต่อ' }).click();
  await page.getByRole('button', { name: 'ต่อไป' }).click();
  await page.getByRole('button', { name: 'ข้ามเงินเดือน' }).click();
  await expect(page.getByTestId('balance')).toHaveText('฿0');
  await expect(page.getByText('จดรายการแรกเพื่อเริ่มเห็นกราฟ')).toBeVisible();
});

test('US-02 AC1, US-02 AC2, US-02 AC5: จดรายจ่ายใน 3 การแตะ กดบันทึกซ้ำได้รายการเดียว', async ({ page }) => {
  await seed(page, empty());
  await page.getByRole('button', { name: 'จดรายการ' }).click();
  await expect(page.getByRole('spinbutton', { name: 'จำนวนเงิน' })).toBeFocused();
  await page.keyboard.type('120.50');
  await page.getByRole('dialog').getByText('อาหาร').click();
  await page.getByRole('button', { name: 'บันทึก' }).dblclick();
  await expect(page.getByTestId('balance')).toHaveText('฿879.50');
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.goto('/transactions');
  await expect(page.getByTestId('entry')).toHaveCount(1);
  await expect(page.getByTestId('entry')).toContainText('−฿120.50');
  await expect(page.getByRole('heading', { name: 'พฤ. 24 ธ.ค. 2569' })).toBeVisible();
});

test('US-02 AC3, US-02 AC4: ยอดผิดและวันที่อนาคตไม่ถูกบันทึก', async ({ page }) => {
  await seed(page, empty());
  await page.getByRole('button', { name: 'จดรายการ' }).click();
  const dialog = page.getByRole('dialog');
  const amount = dialog.getByRole('spinbutton', { name: 'จำนวนเงิน' });
  const save = dialog.getByRole('button', { name: 'บันทึก' });
  await save.click();
  await expect(dialog.getByText('กรอกจำนวนเงิน')).toBeVisible();
  await expect(dialog.getByText('เลือกหมวด')).toBeVisible();
  for (const [value, message] of [['0', 'จำนวนเงินต้องมากกว่า 0'], ['100000000', 'จำนวนเงินต้องไม่เกิน 99,999,999.99'], ['1.005', 'ใส่ทศนิยมได้ไม่เกิน 2 ตำแหน่ง']]) {
    await amount.fill(value);
    await save.click();
    await expect(dialog.getByText(message)).toBeVisible();
  }
  await amount.fill('50');
  await dialog.getByText('อาหาร').click();
  await dialog.getByRole('button', { name: 'เพิ่มรายละเอียด' }).click();
  await dialog.getByRole('button', { name: 'วันที่' }).click();
  await page.getByRole('gridcell', { name: /^25 ธันวาคม/ }).click();
  await save.click();
  await expect(dialog.getByText('เลือกวันที่ไม่เกินวันนี้')).toBeVisible();
  await dialog.getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(page.getByTestId('balance')).toHaveText('฿1,000');
});

test('US-03 AC1, US-03 AC2, US-15 AC8: ตัวกรองอยู่ใน URL และยอดตรงกับ dashboard', async ({ page }) => {
  await seed(page, demo());
  const expense = await page.locator('.stat-card', { hasText: 'รายจ่ายเดือนนี้' }).locator('p').nth(1).textContent();
  await page.goto('/transactions');
  await expect(page.locator('.stat-card', { hasText: 'รายจ่าย' }).locator('p').nth(1)).toHaveText(expense!);
  await page.getByPlaceholder('ค้นชื่อหรือหมายเหตุ').fill('BTS');
  await expect(page.getByTestId('entry')).toHaveCount(1);
  await expect(page).toHaveURL(/q=BTS/);
  await page.reload();
  await expect(page.getByTestId('entry')).toHaveCount(1);
  await page.getByRole('button', { name: 'ล้างตัวกรอง' }).click();
  await expect(page.getByTestId('entry').nth(3)).toBeVisible();
  await page.getByRole('button', { name: 'เดือนก่อน' }).click();
  await expect(page.getByText('พฤศจิกายน 2569')).toBeVisible();
});

test('US-03 AC3, US-03 AC4: แก้ ลบ และเลิกทำ', async ({ page }) => {
  await seed(page, { ...empty(), transactions: [tx({ id: 'a', name: 'กาแฟ', amount: 6500 })] });
  await page.goto('/transactions');
  await page.getByRole('button', { name: 'จัดการ กาแฟ' }).click();
  await page.getByText('แก้ไข').click();
  await page.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('70');
  await page.getByRole('button', { name: 'บันทึก' }).click();
  await expect(page.getByTestId('entry')).toContainText('−฿70');
  await page.getByRole('button', { name: 'จัดการ กาแฟ' }).click();
  await page.getByText('ลบ', { exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'ลบ' }).click();
  await expect(page.getByTestId('entry')).toHaveCount(0);
  await page.waitForTimeout(5000);
  await page.getByRole('button', { name: 'เลิกทำ' }).click();
  await expect(page.getByTestId('entry')).toHaveCount(1);
});

test('US-03 AC5: รายรับจากงานพาไปที่งานต้นทาง', async ({ page }) => {
  await seed(page, demo());
  await page.goto('/transactions?q=น้ำยาบ้วนปาก&m=2026-12');
  await page.getByRole('button', { name: 'จัดการ น้ำยาบ้วนปาก' }).click();
  await expect(page.getByText('ลบ', { exact: true })).toHaveCount(0);
  await page.getByText('ไปที่งานนี้').click();
  await expect(page.getByRole('dialog', { name: 'แก้งาน' })).toBeVisible();
  await expect(page.getByLabel('ชื่องานหรือแคมเปญ')).toHaveValue('น้ำยาบ้วนปาก');
});

test('US-04 AC2, US-04 AC4, US-04 AC5: บอกก่อนว่าจะลงทันที ปิด และลบกฎ', async ({ page }) => {
  await seed(page, empty());
  await page.goto('/recurring');
  await page.getByRole('button', { name: 'เพิ่มรายการประจำ' }).first().click();
  const d = page.getByRole('dialog');
  await d.getByLabel('ชื่อรายการ').fill('ค่าเช่า');
  await d.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('500');
  await d.getByRole('spinbutton', { name: 'ทุกวันที่' }).fill('1');
  await page.keyboard.press('Tab');
  await expect(d.getByText('จะลงให้ทันที 1 รายการ')).toBeVisible();
  await expect(d.getByText('วันที่ 1 ธ.ค. 2569')).toBeVisible();
  await d.getByRole('button', { name: 'หมวด' }).or(d.getByRole('combobox', { name: 'หมวด' })).first().click();
  await page.getByRole('option', { name: 'ที่พัก' }).click();
  await d.getByRole('button', { name: 'บันทึก' }).dblclick();
  await expect(page.getByTestId('rule')).toHaveCount(1);
  await expect(page.getByTestId('rule')).toContainText('รอบถัดไป 1 ม.ค. 2570');
  await expect(d).toBeHidden();
  await page.getByLabel('เปิดใช้งาน ค่าเช่า').click({ force: true });
  await expect(page.getByTestId('rule')).toContainText('ปิดอยู่');
  await page.getByRole('button', { name: 'จัดการ ค่าเช่า' }).click();
  await page.getByText('ลบ', { exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'ลบ' }).click();
  await expect(page.getByTestId('rule')).toHaveCount(0);
  await page.goto('/transactions');
  await expect(page.getByTestId('entry')).toHaveCount(1);
});

test('US-05 AC2, US-05 AC7: ลงเงินเดือนเมื่อข้ามเที่ยงคืนโดยไม่ปิดแอป', async ({ page }) => {
  await seed(page, { ...empty(), recurring: [rule()] });
  await expect(page.getByTestId('balance')).toHaveText('฿1,000');
  await setToday(page, '2026-12-25');
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByTestId('balance')).toHaveText('฿31,000');
  await expect(page.getByText('ลงรายการประจำให้แล้ว 1 รายการ')).toBeVisible();
});

test('US-06 AC1, US-06 AC2, US-06 AC4: ยืนยันยอดจริงจาก dashboard', async ({ page }) => {
  await seed(page, { ...empty(200000), recurring: [rule({ id: 'power', name: 'ค่าไฟ', kind: 'expense', categoryId: 'cat:utilities', amount: 120000, day: 20, amountMode: 'variable' })] });
  await page.getByRole('link', { name: 'รอยืนยันยอด 1 รายการ' }).click();
  await page.getByRole('button', { name: 'ใส่ยอดจริง' }).click();
  await page.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('1345.75');
  await page.getByRole('button', { name: 'ยืนยัน', exact: true }).click();
  await expect(page.getByText('ยืนยันครบทุกรายการแล้ว')).toBeVisible();
  await page.goto('/');
  await expect(page.getByTestId('balance')).toHaveText('฿654.25');
});

test('US-06 AC3: ข้ามเดือนนี้แล้วไม่กลับมา', async ({ page }) => {
  await seed(page, { ...empty(), recurring: [rule({ id: 'power', name: 'ค่าไฟ', kind: 'expense', categoryId: 'cat:utilities', day: 20, amountMode: 'variable' })] });
  await page.goto('/transactions');
  await page.getByRole('button', { name: 'ใส่ยอดจริง' }).click();
  await page.getByRole('button', { name: 'ข้ามเดือนนี้' }).click();
  await expect(page.getByRole('button', { name: 'ใส่ยอดจริง' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('เดือนนี้ยังไม่มีรายการ')).toBeVisible();
  await expect(page.getByRole('button', { name: 'ใส่ยอดจริง' })).toHaveCount(0);
});

test('US-03 AC5: กดไปหน้าอื่นทันทีหลังพิมพ์ค้นหา ไม่ถูกดึงกลับ', async ({ page }) => {
  await seed(page, demo());
  await page.goto('/transactions');
  await page.getByPlaceholder('ค้นชื่อหรือหมายเหตุ').fill('BTS');
  // กดก่อนครบ 350 ms ที่ช่องค้นหาหน่วงไว้
  await page.evaluate(() => (document.querySelector('a[href="/settings"], a[href="/goals"]') as HTMLElement | null)?.click());
  await page.waitForTimeout(800);
  if (test.info().project.name === 'mac') await expect(page).toHaveURL(/\/(goals|settings)$/);
});
