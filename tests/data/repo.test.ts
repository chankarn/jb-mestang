import Dexie from 'dexie';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { applyImport, exportBackup, readBackup } from '@/data/backup';
import { db, readAll } from '@/data/db';
import { postDueRecurring } from '@/data/post-due';
import * as repo from '@/data/repo';
import { availableBalance, buildLedger } from '@/domain/ledger';
import type { Job, Recurring, Transaction } from '@/domain/types';
import { settings, taxProfile } from '../factory';

const TODAY = '2026-12-26';
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 26, 9, 0) });
  await repo.wipeAll();
});

const expense = (p: Partial<Transaction> = {}) => ({ kind: 'expense' as const, amount: 12050, date: TODAY, categoryId: 'cat:food', name: '', note: '', status: 'posted' as const, recurringId: null, ...p });
const salary = (p: Partial<Recurring> = {}) => ({ name: 'เงินเดือน', kind: 'income' as const, amount: 3000000, categoryId: 'cat:salary', day: 25, startMonth: '2026-12', endMonth: null, amountMode: 'fixed' as const, ...p });
const work = (p: Partial<Job> = {}) => ({ name: 'Mirinda', gross: 300000, workStatus: 'waiting' as const, receivedDate: null, expectedDate: null, withheld: 0, withholdingRateBp: null, certificateReceived: false, note: '', ...p });
const alive = async () => (await db.transactions.toArray()).filter((t) => t.deletedAt === null);
const at = (y: number, m: number, d: number) => vi.setSystemTime(new Date(y, m - 1, d, 9, 0));

describe('transactions', () => {
  test('US-02 AC3, AC4: ชั้นข้อมูลไม่รับยอดผิดหรือวันที่ในอนาคต', async () => {
    await expect(repo.saveTransaction(expense({ amount: 0 }))).rejects.toThrow();
    await expect(repo.saveTransaction(expense({ amount: 10_000_000_000 }))).rejects.toThrow();
    await expect(repo.saveTransaction(expense({ date: '2026-12-27' }))).rejects.toThrow('ไม่เกินวันนี้');
    expect(await alive()).toHaveLength(0);
  });
  test('US-03 AC3, AC4: แก้ ลบ และเลิกทำ', async () => {
    const id = await repo.saveTransaction(expense());
    await repo.saveTransaction(expense({ id, amount: 500 }));
    expect((await alive())[0].amount).toBe(500);
    const undo = await repo.removeTransaction(id);
    expect(await alive()).toHaveLength(0);
    await undo();
    expect(await alive()).toMatchObject([{ id, amount: 500 }]);
  });
  test('US-17: เวลาแก้เดินหน้าเสมอแม้ตั้งนาฬิกาย้อน', async () => {
    const id = await repo.saveTransaction(expense());
    const first = (await db.transactions.get(id))!.updatedAt;
    vi.setSystemTime(new Date(2020, 0, 1));
    await repo.removeTransaction(id);
    expect((await db.transactions.get(id))!.updatedAt).toBe(first + 1);
  });
});

describe('recurring', () => {
  test('US-05 AC1, US-04 AC2: บันทึกแล้วลงรอบที่ถึงกำหนดทันที', async () => {
    await repo.saveRecurring(salary());
    expect(await alive()).toMatchObject([{ amount: 3000000, date: '2026-12-25', touched: false }]);
  });
  test('US-05 AC5: เรียกพร้อมกันหลายครั้งได้รายการเดียว', async () => {
    await repo.saveRecurring(salary({ startMonth: '2027-01' }));
    at(2027, 1, 25);
    const r = await Promise.all([1, 2, 3, 4].map(() => postDueRecurring('2027-01-25')));
    expect(r.reduce((a, x) => a + x.posted, 0)).toBe(1);
    expect(await alive()).toHaveLength(1);
  });
  test('US-05 AC6, US-06 AC3: ลบหรือข้ามแล้วไม่กลับมา แต่รอบถัดไปยังมี', async () => {
    await repo.saveRecurring(salary({ amountMode: 'variable' }));
    const [row] = await alive();
    expect(row.status).toBe('pending');
    await repo.removeTransaction(row.id);
    expect(await postDueRecurring(TODAY)).toEqual({ posted: 0, pending: 0 });
    expect(await postDueRecurring('2027-01-25')).toEqual({ posted: 0, pending: 1 });
  });
  test('US-06 AC2: ยืนยันยอดจริง', async () => {
    await repo.saveRecurring(salary({ name: 'ค่าไฟ', kind: 'expense', categoryId: 'cat:utilities', amount: 120000, amountMode: 'variable' }));
    const [{ updatedAt: _u, touched: _t, deletedAt: _d, ...row }] = await alive();
    expect(availableBalance(await readAll())).toBe(0);
    await repo.saveTransaction({ ...row, amount: 134575, status: 'posted' });
    expect(availableBalance(await readAll())).toBe(-134575);
  });
  test('US-04 AC3: แก้กฎไม่กระทบรอบที่ลงแล้ว และเปลี่ยนวันไม่ลงซ้ำในเดือนเดิม', async () => {
    const id = await repo.saveRecurring(salary());
    await repo.saveRecurring({ ...salary({ amount: 3500000, day: 26 }), id });
    expect(await alive()).toMatchObject([{ amount: 3000000, date: '2026-12-25' }]);
    await postDueRecurring('2027-01-26');
    expect((await alive()).map((t) => t.amount).sort()).toEqual([3000000, 3500000]);
  });
  test('US-04 AC4, AC5: ปิดแล้วเปิดใหม่ไม่ย้อนหลัง และลบกฎแล้วของเดิมอยู่', async () => {
    const id = await repo.saveRecurring(salary());
    await repo.setRecurringEnabled(id, false, TODAY);
    at(2027, 3, 1);
    await repo.setRecurringEnabled(id, true, '2027-03-01');
    expect(await alive()).toHaveLength(1);
    at(2027, 3, 26);
    expect((await postDueRecurring('2027-03-26')).posted).toBe(1);
    await repo.removeRecurring(id, '2027-03-26');
    expect((await postDueRecurring('2027-05-26')).posted).toBe(0);
    expect(await alive()).toHaveLength(2);
  });
});

describe('jobs', () => {
  test('US-08 AC1, AC3, AC4: ได้เงิน แก้ยอด และย้อนกลับ มีรายรับไม่เกินหนึ่ง', async () => {
    const id = await repo.saveJob(work({ receivedDate: TODAY, withheld: 9000 }));
    const income = async () => buildLedger([], await db.jobs.toArray()).map((e) => e.amount);
    expect(await income()).toEqual([291000]);
    await repo.saveJob({ ...work({ receivedDate: TODAY, gross: 500000 }), id });
    expect(await income()).toEqual([500000]);
    await repo.saveJob({ ...work(), id });
    expect(await income()).toEqual([]);
  });
  test('US-10 AC3, US-07 AC6: ยอดหักต้องน้อยกว่าค่าจ้าง และลบงานแล้วรายรับหาย', async () => {
    await expect(repo.saveJob(work({ withheld: 300000 }))).rejects.toThrow();
    const id = await repo.saveJob(work({ receivedDate: TODAY }));
    await repo.removeJob(id);
    expect(availableBalance(await readAll())).toBe(0);
  });
});

describe('categories', () => {
  test('US-11 AC1, AC2, AC4: ค่าเริ่มต้น ชื่อซ้ำ และหมวดที่ซ่อนไม่ได้', async () => {
    expect(await db.categories.count()).toBe(11);
    const base = { kind: 'expense' as const, monthlyBudget: null, hidden: false };
    expect(await repo.saveCategory({ ...base, name: ' อาหาร ' })).toEqual({ ok: false, error: 'duplicate_name' });
    expect((await repo.saveCategory({ ...base, name: 'อาหาร', kind: 'income' })).ok).toBe(true);
    expect(await repo.saveCategory({ ...base, id: 'cat:other-expense', name: 'อื่นๆ', hidden: true })).toEqual({ ok: false, error: 'protected' });
    expect((await repo.saveCategory({ ...base, id: 'cat:food', name: 'อาหาร', monthlyBudget: 500000 })).ok).toBe(true);
  });
});

describe('goals', () => {
  test('US-14 AC1, AC2, AC3: เติมและถอนได้ไม่เกินยอดที่มี แม้กดพร้อมกัน', async () => {
    await repo.saveSettings({ openingBalance: 1000000, displayName: '' });
    const id = await repo.saveGoal({ name: 'เที่ยว', target: 5000000, targetDate: null });
    const r = await Promise.all([repo.moveGoalMoney(id, 600000, TODAY), repo.moveGoalMoney(id, 600000, TODAY)]);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(availableBalance(await readAll())).toBe(400000);
    expect(await repo.moveGoalMoney(id, -600001, TODAY)).toEqual({ ok: false, error: 'insufficient_saved' });
    expect((await repo.moveGoalMoney(id, -600000, TODAY)).ok).toBe(true);
    expect(availableBalance(await readAll())).toBe(1000000);
  });
  test('US-14 AC5: ลบเป้าแล้วเงินกลับ', async () => {
    await repo.saveSettings({ openingBalance: 1000000, displayName: '' });
    const id = await repo.saveGoal({ name: 'เที่ยว', target: 5000000, targetDate: null });
    await repo.moveGoalMoney(id, 300000, TODAY);
    await repo.removeGoal(id);
    expect(availableBalance(await readAll())).toBe(1000000);
  });
});

describe('backup', () => {
  const parsed = async (f: File) => {
    const r = await readBackup(f);
    if (!r.ok) throw new Error(r.error);
    return r.value;
  };
  test('US-16 AC1, US-17 AC3: ส่งออกแล้วนำเข้าเครื่องเปล่าได้ข้อมูลเดิมครบ', async () => {
    await repo.saveSettings({ openingBalance: 5000, displayName: 'ทดสอบ' });
    await repo.saveTransaction(expense());
    await repo.saveRecurring(salary());
    const before = await readAll();
    const file = await exportBackup();
    expect(file.name).toBe('jb-mestang-2026-12-26-0900.json');
    await repo.wipeAll();
    await applyImport(await parsed(file));
    expect(await readAll()).toEqual(before);
    await applyImport(await parsed(file));
    expect(await readAll()).toEqual(before);
  });
  test('US-17 AC9: ไฟล์ผิดชนิด ไม่ใช่ของแอป ใหม่กว่า หรือเสีย', async () => {
    const f = (x: unknown) => new File([typeof x === 'string' ? x : JSON.stringify(x)], 'a.json');
    const good = JSON.parse(await (await exportBackup()).text());
    expect(await readBackup(f('ไม่ใช่ json'))).toEqual({ ok: false, error: 'not_json' });
    expect(await readBackup(f('null'))).toEqual({ ok: false, error: 'not_ours' });
    expect(await readBackup(f({ hello: 1 }))).toEqual({ ok: false, error: 'not_ours' });
    expect(await readBackup(f({ ...good, schemaVersion: 3 }))).toEqual({ ok: false, error: 'newer_version' });
    const bad = structuredClone(good);
    bad.data.transactions = [{ ...expense({ date: '2026-02-30' }), id: 'a', updatedAt: 1, touched: true, deletedAt: null }];
    expect(await readBackup(f(bad))).toEqual({ ok: false, error: 'corrupt' });
  });
  test('US-20 AC12: ข้อมูลภาษีไปกับไฟล์สำรอง และบันทึกซ้ำปีเดิมได้ระเบียนเดียว', async () => {
    const { id: _i, updatedAt: _u, touched: _t, deletedAt: _d, ...input } = taxProfile({ salary: 60000000, socialSecurity: 1050000 });
    await repo.saveTaxProfile(input);
    await repo.saveTaxProfile({ ...input, rmf: 500 });
    const file = await exportBackup();
    await repo.wipeAll();
    expect((await readAll()).taxProfiles).toEqual([]);
    await applyImport(await parsed(file));
    expect((await readAll()).taxProfiles).toMatchObject([{ id: 'tax:2026', salary: 60000000, rmf: 500, touched: true }]);
    await expect(repo.saveTaxProfile({ ...input, salary: 100 })).rejects.toThrow();
  });
  test('US-20 AC12: ไฟล์เวอร์ชัน 1 ที่ไม่มีข้อมูลภาษียังนำเข้าได้ และไม่ลบข้อมูลภาษีในเครื่อง', async () => {
    const old = JSON.parse(await (await exportBackup()).text());
    old.schemaVersion = 1;
    delete old.data.taxProfiles;
    const { id: _i, updatedAt: _u, touched: _t, deletedAt: _d, ...input } = taxProfile({ salary: 100 });
    await repo.saveTaxProfile(input);
    await applyImport(await parsed(new File([JSON.stringify(old)], 'old.json')));
    expect((await readAll()).taxProfiles).toHaveLength(1);
  });
  test('US-20 AC12: ฐานข้อมูลเวอร์ชัน 1 ในเครื่องอัปเกรดแล้วข้อมูลเดิมอยู่ครบ', async () => {
    await db.delete();
    const v1 = new Dexie('jb-mestang');
    v1.version(1).stores({ transactions: 'id, date, categoryId, recurringId', recurring: 'id', jobs: 'id, receivedDate', categories: 'id', goals: 'id', goalMoves: 'id, goalId', settings: 'id', local: 'key' });
    await v1.table('settings').add(settings({ openingBalance: 777 }));
    v1.close();
    await db.open();
    expect(await readAll()).toMatchObject({ settings: [{ openingBalance: 777 }], taxProfiles: [], categories: [] });
  });
  test('US-17 AC10: ล้มเหลวกลางทาง ข้อมูลเดิมอยู่ครบ', async () => {
    await repo.saveTransaction(expense());
    await repo.saveGoal({ name: 'เที่ยว', target: 100, targetDate: null });
    const backup = await parsed(await exportBackup());
    const before = await readAll();
    backup.data.goals.push({ ...backup.data.goals[0], id: undefined as unknown as string });
    await expect(applyImport(backup)).rejects.toThrow();
    expect(await readAll()).toEqual(before);
  });
  test('US-19 AC3: ล้างข้อมูลเหลือแค่หมวดเริ่มต้น', async () => {
    await repo.saveSettings({ openingBalance: 5000, displayName: '' });
    await repo.saveTransaction(expense());
    await repo.wipeAll();
    const d = await readAll();
    expect([d.transactions.length, d.settings.length, d.categories.length]).toEqual([0, 0, 11]);
  });
});
