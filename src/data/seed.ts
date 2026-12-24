import type { Category, Kind } from '@/domain/types';

const make = (kind: Kind, slug: string, name: string): Category => ({
  id: `cat:${slug}`, name, kind, monthlyBudget: null, hidden: false,
  // 0 + touched=false: ชื่อหรืองบที่ผู้ใช้ตั้งบนอีกเครื่องต้องชนะค่าเริ่มต้นเสมอ
  updatedAt: 0, touched: false, deletedAt: null,
});

export const DEFAULT_CATEGORIES: Category[] = [
  make('expense', 'food', 'อาหาร'),
  make('expense', 'travel', 'เดินทาง'),
  make('expense', 'home', 'ที่พัก'),
  make('expense', 'utilities', 'น้ำ ไฟ เน็ต'),
  make('expense', 'shopping', 'ช้อปปิ้ง'),
  make('expense', 'health', 'สุขภาพ'),
  make('expense', 'fun', 'บันเทิง'),
  make('expense', 'other-expense', 'อื่นๆ'),
  make('income', 'salary', 'เงินเดือน'),
  make('income', 'freelance', 'ฟรีแลนซ์'),
  make('income', 'other-income', 'อื่นๆ'),
];

export const PROTECTED_CATEGORIES = new Set(['cat:freelance', 'cat:other-expense', 'cat:other-income']);

const ORDER = new Map(DEFAULT_CATEGORIES.map((c, i) => [c.id, i]));

/** หมวดเริ่มต้นตามลำดับที่ใช้บ่อย ต่อด้วยหมวดที่เพิ่มเอง และ "อื่นๆ" ท้ายสุด */
export function sortCategories(categories: Category[]): Category[] {
  const rank = (c: Category) => (c.id.startsWith('cat:other-') ? 1000 : (ORDER.get(c.id) ?? 500));
  return categories.filter((c) => c.deletedAt === null).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'th'));
}

/** ช่องสีกราฟ 0–7 ติดกับหมวด ไม่เปลี่ยนตามอันดับหรือเมื่อเพิ่มหมวดใหม่ */
export function categorySlot(id: string): number {
  const known = ORDER.get(id);
  if (known !== undefined) return known % 8;
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 8;
}
