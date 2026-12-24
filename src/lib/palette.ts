import { contrast, oklchToRgb, parseHex, rgbToOklch, toHex, type Oklch } from '@/lib/ci-theme';

/**
 * พาเลต (สีหมวดหมู่ / พาสเทล) — ชุดสี 6 ช่องที่ศักดิ์เท่ากัน ให้แต่ละรายการได้สีของตัวเอง (ชิป ไอคอนในการ์ด จุดในรายการ)
 * แยกจากสีแบรนด์ (ปุ่ม ลิงก์ โฟกัส) — ธีมแนวโครงขาวดำ + พาสเทลหลายสีจึงทำได้ โดยปุ่มยังเป็นสีหลักสีเดียว
 *
 * แต่ละช่องมี 3 บทบาท (แนวเดียวกับ container / on-container ของ Material 3 และขั้นพื้น/ทึบ/ตัวหนังสือของ Radix):
 *   bg    = พื้นพาสเทล (ชิป กรอบไอคอน การ์ดหมวดหมู่ blob) — ห้ามใช้เป็นตัวหนังสือ
 *   fg    = ตัวหนังสือ/ไอคอนบน bg ของช่องเดียวกัน (≥ 4.5:1)
 *   solid = จุด เส้น ไอคอนเดี่ยวบนพื้นการ์ด (≥ 3:1 บนพื้นขาว ตามเกณฑ์ non-text contrast)
 * ฟังก์ชันล้วน ไม่พึ่ง DOM/React
 */

export const PALETTE_SIZE = 6;
export type PaletteRoles = { bg: string; fg: string; solid: string };

const WHITE: [number, number, number] = [1, 1, 1];
const DARK_SURFACE = oklchToRgb({ l: 0.24, c: 0.02, h: 285 });
const ch = (rgb: [number, number, number]) => rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(' ');

/** ไล่ความสว่างจาก `from` ทีละ `step` จนคอนทราสต์กับ `bg` ถึง `min` */
function untilContrast(o: Oklch, from: number, step: number, bg: [number, number, number], min: number) {
  let l = from;
  // เผื่อ 0.05 กันค่าปัดเป็น 8 บิตแล้วตกเกณฑ์
  while (l > 0.05 && l < 0.98 && contrast(oklchToRgb({ ...o, l }), bg) < min + 0.05) l += step;
  return oklchToRgb({ ...o, l });
}

/** สีเดียว → 3 บทบาท ของโหมดสว่าง/มืด · สีพาสเทล (สว่างมาก) ใช้เป็นพื้นตามที่ใส่ · สีสดทำเฉดอ่อนให้ */
export function paletteRoles(hex: string, mode: 'light' | 'dark'): PaletteRoles {
  const rgb = parseHex(hex);
  if (!rgb) throw new Error(`invalid color: ${hex}`);
  const o = rgbToOklch(rgb);
  // สีที่จางมาก (เทา/ขาว) ยังต้องดูเป็นสีบ้าง: ความสดของจุด/ตัวหนังสืออย่างน้อยระดับหนึ่ง ยกเว้นตั้งใจเป็นเทา (c < 0.01)
  const vivid = o.c < 0.01 ? 0 : Math.min(0.16, Math.max(o.c, 0.1));
  if (mode === 'light') {
    const bgRgb = o.l >= 0.8 ? rgb : oklchToRgb({ l: 0.93, c: Math.min(o.c, 0.06), h: o.h });
    return {
      bg: ch(bgRgb),
      fg: ch(untilContrast({ l: 0.5, c: Math.min(vivid, 0.13), h: o.h }, 0.5, -0.01, bgRgb, 5)),
      solid: ch(untilContrast({ l: 0.78, c: vivid, h: o.h }, 0.78, -0.01, WHITE, 3)),
    };
  }
  const bgRgb = oklchToRgb({ l: 0.33, c: Math.min(Math.max(o.c, o.c < 0.01 ? 0 : 0.04), 0.07), h: o.h });
  return {
    bg: ch(bgRgb),
    fg: ch(untilContrast({ l: 0.86, c: Math.min(vivid, 0.1), h: o.h }, 0.86, 0.01, bgRgb, 5)),
    solid: ch(untilContrast({ l: 0.66, c: vivid, h: o.h }, 0.66, 0.01, DARK_SURFACE, 3)),
  };
}

const hueDist = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

/**
 * เติมพาเลตให้ครบ `size` ช่อง: สีที่ให้มา (ตัดสีไม่มีเฉด เช่น ดำ เทา และสีซ้ำ) แล้วสร้างเฉดใหม่ที่ห่างจากเฉดที่มีอยู่มากที่สุดทีละสี
 * ความสว่าง/ความสดของสีใหม่ = ค่ากลางของสีที่ให้มา → ให้พาสเทลได้พาสเทล ให้สีสดได้สีสด · ไม่ให้สีเลยใช้พาสเทลกลางๆ
 */
export function extendPalette(hexes: string[], size = PALETTE_SIZE): string[] {
  const own = hexes
    .map((h) => parseHex(h)).filter((x): x is [number, number, number] => !!x)
    .map((rgb) => ({ hex: toHex(rgb), o: rgbToOklch(rgb) }))
    .filter((x, i, a) => x.o.c >= 0.03 && a.findIndex((y) => y.hex === x.hex) === i);
  const out = own.map((x) => x.hex).slice(0, size);
  const hues = own.map((x) => x.o.h);
  const l = own.length ? median(own.map((x) => x.o.l)) : 0.86;
  const c = own.length ? Math.max(0.05, median(own.map((x) => x.o.c))) : 0.08;
  while (out.length < size) {
    let best = hues.length ? 0 : 25;
    let bestD = -1;
    if (hues.length) for (let h = 0; h < 360; h += 5) { const d = Math.min(...hues.map((x) => hueDist(x, h))); if (d > bestD) { bestD = d; best = h; } }
    hues.push(best);
    out.push(toHex(oklchToRgb({ l, c, h: best })));
  }
  return out;
}

/** ชุดสี → ตัวแปร CSS `pal-1-bg` … `pal-6-solid` (ค่าแบบ "R G B" เหมือนโทเคนอื่น) */
export function paletteVars(hexes: string[], mode: 'light' | 'dark'): Record<string, string> {
  const out: Record<string, string> = {};
  hexes.slice(0, PALETTE_SIZE).forEach((h, i) => {
    const r = paletteRoles(h, mode);
    out[`pal-${i + 1}-bg`] = r.bg;
    out[`pal-${i + 1}-fg`] = r.fg;
    out[`pal-${i + 1}-solid`] = r.solid;
  });
  return out;
}

/**
 * seed (ข้อความหรือเลข เช่น ชื่อแท็ก id หมวด) → ช่องพาเลต 1–6 แบบคงที่ (ค่าเดิมได้ช่องเดิมทุกครั้ง ทุกหน้า)
 * เลขจำนวนเต็มใช้เป็นลำดับตรงๆ (0 → ช่อง 1) ให้รายการที่เรียงกันได้สีไม่ซ้ำกัน
 */
export function paletteSlot(seed: string | number): number {
  if (typeof seed === 'number' && Number.isInteger(seed)) return (((seed % PALETTE_SIZE) + PALETTE_SIZE) % PALETTE_SIZE) + 1;
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return ((h >>> 0) % PALETTE_SIZE) + 1;
}

/** สีของช่องพาเลตสำหรับ style={{…}} — `palette('ลาป่วย').bg` = 'rgb(var(--pal-3-bg))' */
export function palette(seed: string | number) {
  const n = paletteSlot(seed);
  return { slot: n, bg: `rgb(var(--pal-${n}-bg))`, fg: `rgb(var(--pal-${n}-fg))`, solid: `rgb(var(--pal-${n}-solid))` };
}

/**
 * ตัวแปรของช่องพาเลตตาม seed สำหรับคลาส `auto-tile` / `auto-dot` — ใส่ไว้เสมอ ไม่มีผลจนกว่าจะอยู่ในโหมดพาเลต
 * (โหมดพาเลตของ CI เพิ่มกฎให้ auto-tile ใช้พื้น/ตัวหนังสือของช่องนั้นแทนสีแบรนด์) — ชิป แท็ก กรอบไอคอน Avatar ใช้ตัวนี้
 */
export function autoPalette(seed: string | number): Record<string, string> {
  const n = paletteSlot(seed);
  return { '--auto-bg': `var(--pal-${n}-bg)`, '--auto-fg': `var(--pal-${n}-fg)`, '--auto-solid': `var(--pal-${n}-solid)` };
}
