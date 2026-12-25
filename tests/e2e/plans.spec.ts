import { expect, test } from '@playwright/test';
import { DEFAULT_CATEGORIES } from '../../src/data/seed';
import { demo } from '../demo';
import { data, goal, job, settings, tx } from '../factory';
import { seed } from './helpers';

const base = (p = {}) => data({ categories: DEFAULT_CATEGORIES, settings: [settings({ openingBalance: 1000000 })], ...p });

test('US-07 AC1, US-10 AC1, US-10 AC2: เพิ่มงานที่ถูกหักภาษี กดซ้ำได้งานเดียว', async ({ page }) => {
  await seed(page, base());
  await page.goto('/jobs');
  await page.getByRole('button', { name: 'เพิ่มงาน' }).first().click();
  const d = page.getByRole('dialog');
  await d.getByLabel('ชื่องานหรือแคมเปญ').fill('superstar');
  await d.getByRole('spinbutton', { name: 'ค่าจ้าง' }).fill('1005');
  await d.getByText('ถูกหักภาษี ณ ที่จ่าย').click();
  await expect(d.getByRole('spinbutton', { name: 'ยอดที่ถูกหัก' })).toHaveValue('30.15');
  await expect(d.getByTestId('net')).toHaveText('฿974.85');
  await d.getByRole('button', { name: 'บันทึก' }).dblclick();
  await expect(d).toBeHidden();
  await expect(page.getByTestId('job')).toHaveCount(1);
  await expect(page.getByTestId('job')).toContainText('ยังไม่ได้');
});

test('US-10 AC3: ยอดหักต้องน้อยกว่าค่าจ้าง และกรอกยอดเองได้', async ({ page }) => {
  await seed(page, base({ jobs: [job({ id: 'j', name: 'งานหนึ่ง', gross: 100000, withheld: 3000, withholdingRateBp: 300 })] }));
  await page.goto('/jobs?open=j');
  const d = page.getByRole('dialog');
  await d.getByRole('spinbutton', { name: 'ยอดที่ถูกหัก' }).fill('1000');
  await page.keyboard.press('Tab');
  await expect(d.getByRole('spinbutton', { name: 'อัตรา' })).toHaveValue('');
  await d.getByRole('button', { name: 'บันทึก' }).click();
  await expect(d.getByText('ยอดที่ถูกหักต้องน้อยกว่าค่าจ้าง')).toBeVisible();
});

test('US-07 AC3, US-08 AC1, US-08 AC3, US-08 AC5: เปลี่ยนสถานะในแถว รับเงิน และย้อนกลับ', async ({ page }) => {
  await seed(page, base({ jobs: [job({ id: 'j', name: 'Mirinda', gross: 300000, withheld: 9000, withholdingRateBp: 300, workStatus: 'waiting' })] }));
  await page.goto('/jobs');
  await page.getByRole('button', { name: 'สถานะงาน Mirinda: รอเริ่ม' }).click();
  await page.getByRole('menuitemcheckbox', { name: 'รอโพสต์' }).click();
  await expect(page.getByRole('button', { name: 'สถานะงาน Mirinda: รอโพสต์' })).toBeVisible();
  await page.getByTestId('job').getByRole('button', { name: /ได้รับเงิน/ }).click();
  await expect(page.getByRole('dialog')).toContainText('฿2,910');
  await page.getByRole('button', { name: 'ยืนยัน', exact: true }).dblclick();
  await expect(page.getByTestId('job')).toContainText('ได้รับแล้ว');
  await page.goto('/');
  await expect(page.getByTestId('balance')).toHaveText('฿12,910');
  await page.goto('/jobs');
  await page.getByRole('button', { name: 'จัดการ Mirinda' }).click();
  await page.getByText('เปลี่ยนกลับเป็นรอจ่าย').click();
  await expect(page.getByTestId('job')).toContainText('รอจ่าย');
  await page.goto('/');
  await expect(page.getByTestId('balance')).toHaveText('฿10,000');
});

test('US-09 AC2, US-09 AC4, US-07 AC4, US-07 AC6: จาก dashboard ไปงานเลยกำหนด กรอง และลบ', async ({ page }) => {
  await seed(page, demo());
  await page.getByRole('link', { name: 'งานเลยกำหนดรับเงิน 1 งาน' }).click();
  await expect(page.getByTestId('job')).toHaveCount(1);
  await expect(page.getByTestId('job')).toContainText('เลยกำหนด 3 วัน');
  await page.goto('/jobs?q=น้ำยา');
  await expect(page.getByText('1 งาน · ก่อนหักภาษี')).toBeVisible();
  await page.getByRole('button', { name: 'จัดการ น้ำยาบ้วนปาก' }).click();
  await page.getByText('ลบ', { exact: true }).click();
  await expect(page.getByRole('alertdialog')).toContainText('รายรับ ฿3,000');
  await page.getByRole('alertdialog').getByRole('button', { name: 'ลบ' }).click();
  await expect(page.getByText('ไม่พบงานที่ตรงกับตัวกรอง')).toBeVisible();
});

test('US-10 AC4, US-10 AC5, US-10 AC6: สรุปภาษีและทำเครื่องหมายได้ใบทวิ 50', async ({ page }) => {
  await seed(page, demo());
  await page.goto('/tax');
  await expect(page.getByText('ตัวเลขคร่าวๆ จากที่จดไว้')).toBeVisible();
  await expect(page.locator('.stat-card', { hasText: 'รายได้เสริมก่อนหัก' })).toBeVisible();
  await expect(page.getByText('ยังขาด 1 ใบ')).toBeVisible();
  await page.getByRole('button', { name: 'ได้ใบแล้ว' }).click();
  await expect(page.getByText('ยังขาด 1 ใบ')).toBeHidden();
});

test('US-11 AC2, US-11 AC3, US-11 AC4: ชื่อซ้ำ ซ่อน และหมวดที่ซ่อนไม่ได้', async ({ page }) => {
  await seed(page, base({ transactions: [tx({ id: 'a', categoryId: 'cat:fun' })] }));
  await page.goto('/categories');
  await page.getByRole('button', { name: 'เพิ่มหมวด' }).click();
  await page.getByLabel('ชื่อหมวด').fill('อาหาร');
  await page.getByRole('button', { name: 'บันทึก' }).click();
  await expect(page.getByText('มีหมวดชื่อนี้แล้ว')).toBeVisible();
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: 'จัดการหมวด อื่นๆ' }).click();
  await expect(page.getByText('แก้ชื่อและงบ')).toBeVisible();
  await expect(page.getByText('ซ่อนหมวดนี้')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'จัดการหมวด บันเทิง' }).click();
  await page.getByText('ซ่อนหมวดนี้').click();
  await expect(page.getByText('ซ่อนอยู่')).toBeVisible();
  await page.goto('/transactions');
  await expect(page.getByTestId('entry')).toContainText('บันเทิง');
  await page.getByRole('button', { name: 'จดรายการ' }).click();
  await expect(page.getByRole('dialog').getByText('อาหาร')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('บันเทิง')).toHaveCount(0);
});

test('US-12 AC2, US-12 AC4, US-12 AC5: เตือนเมื่อใกล้เต็มงบ', async ({ page }) => {
  await seed(page, base({ categories: DEFAULT_CATEGORIES.map((c) => (c.id === 'cat:food' ? { ...c, monthlyBudget: 500000 } : c)), transactions: [tx({ id: 'a', amount: 390000 })] }));
  await page.getByRole('button', { name: 'จดรายการ' }).click();
  await page.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('100');
  await page.getByRole('dialog').getByText('อาหาร').click();
  await page.getByRole('button', { name: 'บันทึก' }).click();
  await expect(page.getByText('หมวดอาหารใกล้เต็มงบ ใช้ไป 80%')).toBeVisible();
  await page.goto('/categories');
  await expect(page.getByTestId('category').first()).toContainText('ใกล้เต็ม');
});

test('US-13 AC1, US-13 AC3, US-14 AC1, US-14 AC2, US-14 AC4, US-14 AC5: เป้าออมตั้งแต่เติมถึงลบ', async ({ page }) => {
  await seed(page, base({ goals: [goal({ name: 'ญี่ปุ่น' })] }));
  await page.goto('/goals');
  await page.getByRole('button', { name: 'เติม', exact: true }).click();
  await page.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('10000.01');
  await page.getByRole('button', { name: 'เติมเงิน' }).click();
  await expect(page.getByText('เติมได้ไม่เกิน ฿10,000')).toBeVisible();
  await page.getByRole('spinbutton', { name: 'จำนวนเงิน' }).fill('3000');
  await page.getByRole('button', { name: 'เติมเงิน' }).dblclick();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByTestId('goal')).toContainText('฿3,000');
  await page.getByRole('button', { name: 'จัดการ ญี่ปุ่น' }).click();
  await page.getByText('ดูประวัติ').click();
  await expect(page.getByRole('dialog').getByText('+฿3,000')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.goto('/');
  await expect(page.getByTestId('balance')).toHaveText('฿7,000');
  await page.goto('/goals');
  await page.getByRole('button', { name: 'จัดการ ญี่ปุ่น' }).click();
  await page.getByText('ลบ', { exact: true }).click();
  await expect(page.getByRole('alertdialog')).toContainText('เงิน ฿3,000 จะกลับไปที่ยอดคงเหลือ');
  await page.getByRole('alertdialog').getByRole('button', { name: 'ลบ' }).click();
  await expect(page.getByText('ยังไม่มีเป้าออม')).toBeVisible();
});

test('US-19 AC1, US-19 AC2, US-19 AC3, US-19 AC4: ตั้งค่า ธีม และล้างข้อมูล', async ({ page }) => {
  await seed(page, demo());
  await page.goto('/settings');
  await expect(page.getByTestId('storage')).not.toHaveText('กำลังตรวจ…');
  await page.getByLabel('ชื่อที่แสดง').fill('ฝน');
  await page.getByRole('spinbutton', { name: 'เงินตั้งต้น' }).fill('-500');
  await page.getByRole('button', { name: 'บันทึก' }).click();
  await expect(page.getByText('บันทึกการตั้งค่าแล้ว')).toBeVisible();
  await page.getByRole('radio', { name: 'มืด' }).or(page.getByRole('button', { name: 'มืด', exact: true })).first().click({ force: true });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('spinbutton', { name: 'เงินตั้งต้น' })).toHaveValue('-500');
  await page.getByRole('button', { name: 'ล้างข้อมูลทั้งหมด' }).click();
  const wipe = page.getByRole('dialog').getByRole('button', { name: 'ล้างข้อมูล' });
  await expect(wipe).toBeDisabled();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'ส่งออกข้อมูล' })).toBeVisible();
  await page.getByLabel(/พิมพ์คำว่า/).fill('ล้างข้อมูล');
  await wipe.click();
  await expect(page.getByRole('heading', { name: 'ติดตั้งแอปก่อนเริ่มจด' })).toBeVisible();
});

test('US-07 AC2, US-08 AC2, US-08 AC4: มี 7 สถานะ และแก้งานที่รับเงินแล้วยอดเปลี่ยนตามโดยไม่เกิดรายการใหม่', async ({ page }) => {
  await seed(page, base({ jobs: [job({ id: 'j', name: 'Mirinda', gross: 300000, withheld: 9000, withholdingRateBp: 300, receivedDate: '2026-12-10' })] }));
  await expect(page.getByTestId('balance')).toHaveText('฿12,910');
  await page.goto('/jobs');
  await page.getByRole('button', { name: /^สถานะงาน Mirinda/ }).click();
  await expect(page.getByRole('menuitemcheckbox')).toHaveText(['รอเริ่ม', 'รอสคริปต์', 'รอฟีดแบ็กสคริปต์', 'รอฟีดแบ็ก', 'รอโพสต์', 'เสร็จแล้ว', 'ยกเลิก']);
  await page.keyboard.press('Escape');
  await page.goto('/jobs?open=j');
  const d = page.getByRole('dialog');
  await d.getByRole('spinbutton', { name: 'ค่าจ้าง' }).fill('4000');
  await d.getByRole('button', { name: 'บันทึก' }).click();
  await expect(d).toBeHidden();
  await page.goto('/transactions');
  await expect(page.getByTestId('entry')).toHaveCount(1);
  await expect(page.getByTestId('entry')).toContainText('+฿3,880');
});
