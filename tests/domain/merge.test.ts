import { describe, expect, test } from 'vitest';
import { normalize, pickWinner, planImport } from '@/domain/merge';
import { planOccurrences } from '@/domain/recurring';
import type { Dataset, Recurring, Transaction } from '@/domain/types';
import { cat, data, rule, tx } from '../factory';

const canon = (d: Dataset) => JSON.stringify(Object.entries(d).map(([k, rows]) => [k, [...rows].sort((a, b) => (a.id < b.id ? -1 : 1)).map((r) => Object.entries(r).sort())]));
const merge = (a: Dataset, b: Dataset) => planImport(a, b).merged;

describe('merge', () => {
  test('US-17 AC2, AC1: ของที่มีเฉพาะเครื่องนี้ไม่หาย และนับจำนวนถูก', () => {
    const p = planImport(data({ transactions: [tx({ id: 'a' }), tx({ id: 'b' })] }), data({ transactions: [tx({ id: 'b' }), tx({ id: 'c' })] }));
    expect(p.merged.transactions.map((t) => t.id).sort()).toEqual(['a', 'b', 'c']);
    expect(p).toMatchObject({ added: 1, removed: 0, unchanged: 2 });
    expect(p.changed).toHaveLength(0);
  });
  test('US-17 AC3: นำเข้าไฟล์เดิมซ้ำไม่มีอะไรเปลี่ยน', () => {
    const d = data({ transactions: [tx({ id: 'a' })], recurring: [rule()] });
    const p = planImport(d, structuredClone(d));
    expect(p).toMatchObject({ added: 0, removed: 0, changed: [] });
    expect(canon(p.merged)).toBe(canon(d));
  });
  test('US-17 AC4: ใช้ฉบับที่แก้ล่าสุดและแสดงให้เห็น', () => {
    const p = planImport(data({ transactions: [tx({ id: 'a', updatedAt: 5 })] }), data({ transactions: [tx({ id: 'a', updatedAt: 9, amount: 777 })] }));
    expect(p.merged.transactions[0].amount).toBe(777);
    expect(p.changed).toHaveLength(1);
    expect(planImport(data({ transactions: [tx({ id: 'a', updatedAt: 9 })] }), data({ transactions: [tx({ id: 'a', updatedAt: 5, amount: 777 })] })).changed).toHaveLength(0);
  });
  test('US-17 AC5: ลบหลังแก้แล้วไม่กลับมา', () => {
    const del = data({ transactions: [tx({ id: 'a', updatedAt: 9, deletedAt: 9 })] });
    const p = planImport(data({ transactions: [tx({ id: 'a', updatedAt: 5 })] }), del);
    expect(p.merged.transactions[0].deletedAt).toBe(9);
    expect(p.removed).toBe(1);
  });
  test('US-17 AC1: แถวที่ลบแล้วจากอีกเครื่องซึ่งเครื่องนี้ไม่เคยมี ไม่นับว่าเพิ่ม', () => {
    expect(planImport(data(), data({ transactions: [tx({ id: 'a', deletedAt: 9 })] }))).toMatchObject({ added: 0, removed: 0 });
  });
  test('US-17 AC6: เงินเดือนที่ลงเองทั้งสองเครื่องเหลือรายการเดียว', () => {
    const make = () => data({ recurring: [rule()], transactions: planOccurrences([rule()], new Set(), '2026-12-25') });
    expect(merge(make(), make()).transactions).toHaveLength(1);
  });
  test('US-17 AC7: ฉบับที่คนแก้หรือลบชนะฉบับที่ระบบเพิ่งสร้าง แม้กฎใหม่กว่า', () => {
    const [auto] = planOccurrences([rule({ updatedAt: 999 })], new Set(), '2026-12-25');
    const human: Transaction = { ...auto, touched: true, updatedAt: 5, amount: 1 };
    expect(pickWinner(auto, human)).toBe(human);
    expect(pickWinner(human, auto)).toBe(human);
    const gone: Transaction = { ...human, deletedAt: 5 };
    expect(pickWinner(auto, gone)).toBe(gone);
  });
  test('US-17, US-04: ตัดรอบที่อีกเครื่องลงให้หลังกฎถูกหยุด แต่เก็บรอบที่คนแตะ', () => {
    const r = rule({ pauses: [{ from: '2026-12-01', to: null }], updatedAt: 50 });
    const [auto] = planOccurrences([rule()], new Set(), '2026-12-25');
    expect(normalize(data({ recurring: [r], transactions: [auto] })).transactions).toHaveLength(0);
    expect(normalize(data({ recurring: [r], transactions: [{ ...auto, touched: true }] })).transactions).toHaveLength(1);
  });
  test('US-17 AC11, AC12: เตือนรายการประจำและหมวดที่อาจซ้ำ', () => {
    const p = planImport(data({ recurring: [rule()], categories: [cat({ id: 'x', name: 'กาแฟ' })] }), data({ recurring: [rule({ id: 'other' })], categories: [cat({ id: 'y', name: ' กาแฟ ' })] }));
    expect(p.possibleDuplicateRules).toHaveLength(1);
    expect(p.duplicateCategories).toHaveLength(1);
    expect(p.merged.categories).toHaveLength(2);
  });
  test('หมวดที่ไม่มีข้อมูลถูกย้ายไป "อื่นๆ" (PRD ข้อ 6)', () => {
    const p = planImport(data({ categories: [cat({ id: 'cat:other-expense' })] }), data({ transactions: [tx({ id: 'a', categoryId: 'หาย' })] }));
    expect(p.merged.transactions[0].categoryId).toBe('cat:other-expense');
  });

  test('US-17 AC8, AC7: จำลองสองเครื่องแบบสุ่ม 2,000 รอบ ผลตรงกันและการแก้ของคนไม่หาย', () => {
    let seed = 20261224;
    const R = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    const day = (n: number) => `2026-${String(1 + Math.floor(n / 28)).padStart(2, '0')}-${String(1 + (n % 28)).padStart(2, '0')}`;
    for (let round = 0; round < 2000; round++) {
      const start: Recurring = rule({ id: 'r', day: 1 + R(28), startMonth: '2026-01' });
      const dev: Dataset[] = [data({ recurring: [start] }), data({ recurring: [start] })];
      const last = new Map<string, number>();
      for (let step = 1; step <= 12; step++) {
        for (const i of [0, 1] as const) {
          if (R(3) === 0) continue;
          let d = dev[i];
          const today = day(step * 14);
          const ts = step * 10 + i;
          d = { ...d, transactions: [...d.transactions, ...planOccurrences(d.recurring, new Set(d.transactions.map((t) => t.id)), today)] };
          const op = R(6);
          const pick = d.transactions.length ? d.transactions[R(d.transactions.length)] : null;
          if (op <= 1 && pick) {
            const next = { ...pick, touched: true, updatedAt: Math.max(ts, pick.updatedAt + 1), ...(op ? { deletedAt: ts } : { amount: 1 + R(900) }) };
            d = { ...d, transactions: d.transactions.map((t) => (t === pick ? next : t)) };
            last.set(pick.id, next.updatedAt);
          }
          const r = d.recurring[0];
          if (op === 2) d = { ...d, recurring: [{ ...r, amount: 1 + R(900), updatedAt: Math.max(ts, r.updatedAt + 1) }] };
          if (op === 3) {
            const open = r.pauses.some((p) => p.to === null);
            const pauses = open ? r.pauses.map((p) => (p.to === null ? { ...p, to: today } : p)) : [...r.pauses, { from: today, to: null }];
            d = { ...d, recurring: [{ ...r, pauses, updatedAt: Math.max(ts, r.updatedAt + 1) }] };
          }
          if (op === 4) d = merge(d, dev[1 - i]);
          dev[i] = d;
        }
      }
      const b = merge(dev[1], dev[0]);
      const a = merge(dev[0], b);
      expect(canon(a)).toBe(canon(b));
      expect(canon(merge(a, dev[1]))).toBe(canon(a));
      expect(canon(merge(dev[0], dev[1]))).toBe(canon(merge(dev[1], dev[0])));
      for (const [id, at] of last) {
        const row = a.transactions.find((t) => t.id === id);
        expect(row?.touched).toBe(true);
        expect(row!.updatedAt).toBeGreaterThanOrEqual(at);
      }
    }
  }, 30_000);
});
