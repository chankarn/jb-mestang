import { ciTheme, ciThemeCss, contrast, oklchToRgb, parseHex, rgbToOklch, toHex } from '@/lib/ci-theme';
import { chartThemeCss } from '@/lib/chart-palette';
import { PALETTE_SIZE, extendPalette, paletteRoles, paletteVars } from '@/lib/palette';

/**
 * สถานะสี CI ระดับทั้งแอป (หลายหน้า/หลายแท็บใช้ร่วมกัน) — ดู `ci-store.ts`
 */
export type CiState = {
  /** ลำดับ = บทบาท: หลัก → รอง → ตกแต่ง (สีที่ 4 ขึ้นไปสำรอง) */
  colors: string[];
  /** ปรับโทนสีรอง/ตกแต่ง/พื้นหลังให้เข้ากับสีหลัก */
  harmonize: boolean;
  /** false = ใช้สีตั้งต้นของระบบ (globals.css) */
  active: boolean;
  /** สีพื้นหลังทั้งหน้า (ไม่ใส่ = ตามระบบ) */
  paper?: string;
  /** สีตัวหนังสือหลัก (ไม่ใส่ = ตามระบบ) */
  ink?: string;
  /** ให้สีรองเป็นสีเน้น (พื้นเน้นอ่อน + สีเติม) · ไม่ใส่ = อัตโนมัติ (เปิดเมื่อสีหลักเป็นดำ/เทา) */
  accentLed?: boolean;
  /**
   * 'brand' (ตั้งต้น) = สีหลัก + สีรอง + ตกแต่ง (`colors`) · ทั้งแอปเป็นเฉดของสีหลัก
   * 'palette' = ไม่มีสีหลัก: พาเลตหลายสี (`palette` อย่างน้อย 3) กระจายไปตามคอมโพเนนต์เอง · ปุ่ม/ช่องติ๊ก/สวิตช์ = สีแรกของพาเลต
   *   ตัวหนังสือบนปุ่มเป็นสีเข้ม (`ink`) · ไม่มีส่วนไหนเป็นดำนอกจากตัวหนังสือ
   */
  mode?: 'brand' | 'palette';
  /** โหมดพาเลต: ชุดสี 3–6 สี (ลำดับแรก = สีเติมของแถบความคืบหน้า/ตัวเลื่อน) */
  palette?: string[];
  /** โหมดพาเลต: ชนิดตัวควบคุม → ช่องพาเลต 1–6 (ชนิดเดียวกันสีเดียวกันทุกตัว) · ไม่ใส่ = DEFAULT_ROLES · ปุ่ม "สุ่มใหม่" ในแผงสลับให้ */
  roles?: Partial<ControlRoles>;
  /** พื้นหลัง/ตัวหนังสือของโหมดที่ไม่ได้ใช้อยู่ (เก็บไว้ตอนสลับโหมด ไม่ให้พื้นของโหมดหนึ่งค้างไปอีกโหมด) */
  stash?: Partial<Record<'brand' | 'palette', { paper?: string; ink?: string }>>;
  /** มุมการ์ด (rounded-card): ปกติ 18px · มน 24px · มนมาก 32px — ใช้ได้ทั้งสองโหมด */
  radius?: CardRadius;
  /** (เดิม) สีโครง — ตอนนี้ใช้เป็นสีตัวหนังสือเมื่อไม่ได้ใส่ `ink` เท่านั้น · ปุ่มในโหมดพาเลตเป็นสีพาเลตแล้ว */
  neutral?: string;
};

/** ชนิดตัวควบคุมที่ได้สีของตัวเองในโหมดพาเลต */
export const CONTROL_ROLES = [
  { key: 'btn', name: 'ปุ่มหลัก' },
  { key: 'check', name: 'ช่องติ๊ก / radio' },
  { key: 'switch', name: 'สวิตช์' },
  { key: 'fill', name: 'แถบความคืบหน้า / ตัวเลื่อน' },
  { key: 'sel', name: 'ที่ถูกเลือก (แท็บ วันที่ หน้า)' },
] as const;
export type ControlRole = (typeof CONTROL_ROLES)[number]['key'];
export type ControlRoles = Record<ControlRole, number>;
export const DEFAULT_ROLES: ControlRoles = { btn: 1, check: 2, switch: 3, fill: 4, sel: 5 };

/** การจับคู่ตั้งต้นสำหรับพาเลต n สี: ใช้เฉพาะสีที่ใส่มา (วนซ้ำเมื่อมีน้อยกว่า 5) ไม่ใช้สีที่ระบบสร้างเติม */
export function defaultRoles(n: number): ControlRoles {
  const k = Math.max(1, Math.min(PALETTE_SIZE, n));
  return Object.fromEntries(CONTROL_ROLES.map((r, i) => [r.key, (i % k) + 1])) as ControlRoles;
}

/** สุ่มจับคู่ชนิด → ช่องพาเลตใหม่ (ไม่ซ้ำกันเท่าที่มีช่อง) · `n` = จำนวนสีที่ใส่มา (สุ่มเฉพาะในสีเหล่านั้น) · `rand` ส่งเข้ามาได้เพื่อทดสอบ */
export function shuffleRoles(rand: () => number = Math.random, n = PALETTE_SIZE): ControlRoles {
  const k = Math.max(1, Math.min(PALETTE_SIZE, n));
  const slots = Array.from({ length: k }, (_, i) => i + 1);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  return Object.fromEntries(CONTROL_ROLES.map((r, i) => [r.key, slots[i % k]])) as ControlRoles;
}

export type CardRadius = 'default' | 'soft' | 'round';
export const CARD_RADIUS: Record<CardRadius, { px: number; name: string }> = {
  default: { px: 18, name: 'ปกติ' }, soft: { px: 24, name: 'มน' }, round: { px: 32, name: 'มนมาก' },
};
const radiusCss = (r?: CardRadius) => (r && r !== 'default' ? `\nbody { --card-radius: ${CARD_RADIUS[r].px}px !important; }` : '');

/** โหมดพาเลตต้องมีอย่างน้อยกี่สี (น้อยกว่านี้ไม่หลากพอ) และมากสุดกี่สี (= จำนวนช่องพาเลต) */
export const MIN_PALETTE = 3;
export const MAX_PALETTE = PALETTE_SIZE;
export const DEFAULT_NEUTRAL = '#111111';

/**
 * ชุดสำเร็จรูปของโหมดสีหลัก + สีรอง: `colors` = [หลัก, รอง, ตกแต่ง, …สีตกแต่งเพิ่ม] · paper/ink ใส่ให้เข้าชุด
 * สีหลักที่สดเกินให้ตัวหนังสือขาวทับ ระบบหรี่ปุ่ม (600) ให้อ่านออกเอง — สีจริงยังใช้กับไอคอน/เส้น/แถบ (500)
 */
export const BRAND_PRESETS: { key: string; name: string; colors: string[]; harmonize: boolean; paper?: string; ink?: string }[] = [
  // ปะการังนำ (ปุ่มเป็นปะการังเข้ม #C64B44) · เทอร์ควอยซ์เป็นสีรอง · พีชเป็นลวดลาย · น้ำเงินทะเล/ม่วงสนธยา/เขียวสาหร่ายเป็นสีตกแต่งเพิ่ม
  { key: 'coral', name: 'ปะการัง', colors: ['#F07167', '#00AFB9', '#FED9B7', '#0081A7', '#8E7DBE', '#A7C957'], harmonize: false, ink: '#0B3A4A' },
];

/** ชุดพาเลตสำเร็จรูป (โหมดพาเลต) — paper/ink ใส่ให้เข้าชุด */
export const PALETTE_PRESETS: { key: string; name: string; palette: string[]; neutral: string; paper?: string; ink?: string }[] = [
  { key: 'pastel', name: 'พาสเทล', palette: ['#FFE59A', '#FFB5C1', '#B7E1D1', '#A9D3FF'], neutral: '#111111', paper: '#F7F3EF', ink: '#111111' },
  { key: 'candy', name: 'ลูกกวาด', palette: ['#FF7A90', '#FFC145', '#3DD6B5', '#7C83FD', '#FF9F68'], neutral: '#1F1B3A', paper: '#FFF8F5', ink: '#1F1B3A' },
  { key: 'earth', name: 'เอิร์ธโทน', palette: ['#D9A066', '#9CAF88', '#C97C5D', '#E8C8A0', '#7D9D9C'], neutral: '#3B2F2A', paper: '#F6F1EA', ink: '#3B2F2A' },
  // จากภาพ "Pastel UI Design Colors" (ตัด #FDFCDC ครีมเกือบขาวออก — จางเกินเป็นสีของชิ้นงาน) + เติม 2 สีในช่องว่างของวงล้อสี:
  // ม่วงสนธยา #8E7DBE และเขียวสาหร่าย #A7C957 (ห่างจากสีเดิมอย่างน้อย ΔE 13 / 17 ใน OKLab)
  { key: 'coral', name: 'ปะการัง', palette: ['#F07167', '#FED9B7', '#00AFB9', '#0081A7', '#8E7DBE', '#A7C957'], neutral: '#0B3A4A', ink: '#0B3A4A' },
  { key: 'ocean', name: 'ทะเล', palette: ['#8ECAE6', '#219EBC', '#FFB703', '#A8DADC'], neutral: '#023047', paper: '#F4F9FB', ink: '#023047' },
];

const valid = (s: string | undefined) => !!s && parseHex(s) !== null;
const norm = (s: string) => toHex(parseHex(s)!);

/**
 * CSS ที่ทับตัวแปรสีทั้งหมด (แบรนด์ + สีกราฟ) · null = ไม่ต้องทาอะไร (ปิดอยู่ หรือสีหลักยังพิมพ์ไม่ครบ)
 *
 * ฟังก์ชันล้วน ไม่พึ่ง React — import จาก server component (root layout) ได้ ใช้ไฟล์นี้ ไม่ใช่ `ci-store`
 * (ci-store ใช้ hook จึงใช้ได้เฉพาะฝั่ง client)
 */
export function ciStyleCss(s: CiState): string | null {
  if (!s.active) return null;
  if (s.mode === 'palette') { const css = paletteModeCss(s); return css && css + radiusCss(s.radius); }
  if (!valid(s.colors[0])) return null;
  const [primary, secondary, decor] = s.colors.slice(0, 3).map((c) => (valid(c) ? norm(c) : undefined));
  // สีที่ 4 ขึ้นไป = สีตกแต่งเพิ่ม (accent-3 …) · ไม่เข้าสีกราฟ (กราฟสร้าง 8 ช่องจาก 3 สีแรกเอง)
  const theme = ciTheme({
    primary: primary!, secondary, decor, harmonize: s.harmonize,
    paper: valid(s.paper) ? norm(s.paper!) : undefined, ink: valid(s.ink) ? norm(s.ink!) : undefined, extras: s.colors.slice(3).filter(valid), accentLed: s.accentLed,
  });
  // พาเลต 6 ช่อง: สีหลัก (ถ้ามีเฉดสี) + สีรอง + ตกแต่ง + สีเพิ่ม แล้วสร้างเฉดที่ขาด
  const chartCi = { primary: primary!, secondary: theme.info.secondary, decor: theme.info.decor };
  const pal = paletteSource(primary!, [theme.info.secondary, theme.info.decor, ...theme.info.extras]);
  Object.assign(theme.light, paletteVars(pal, 'light'));
  Object.assign(theme.dark, paletteVars(pal, 'dark'));
  return `${ciThemeCss(theme)}\n${chartThemeCss(chartCi)}${radiusCss(s.radius)}`;
}

/**
 * ที่มาของพาเลต: สีหลัก (ถ้ามีเฉดสี — ดำ/เทาไม่ใช่สีหมวดหมู่) สีรอง ตกแต่ง สีเพิ่ม แล้วสร้างเฉดที่ขาดให้ครบ 6 ช่อง
 * ใช้ชุดเดียวกันทั้งสองโหมด (paletteVars แปลงบทบาทของโหมดมืดเอง)
 */
export function paletteSource(primary: string, rest: string[]) {
  return extendPalette([primary, ...rest]);
}

/**
 * โหมดพาเลต: สีโครงเป็นปุ่ม/ลิงก์/โฟกัส · พาเลตเป็นทั้งพาเลต 6 ช่อง สีตกแต่ง (accent…) สีเติม และที่มาของสีกราฟ
 * + กฎ `.auto-*` ให้คอมโพเนนต์ที่ปกติใช้สีแบรนด์ (ชิป แท็ก กรอบไอคอนการ์ด Avatar) หยิบช่องพาเลตของตัวเองแทน
 * พาเลตยังไม่ครบ 3 สีที่ถูกต้อง → null (คงธีมล่าสุดไว้ระหว่างพิมพ์)
 */
function paletteModeCss(s: CiState): string | null {
  const pal = (s.palette ?? []).filter(valid).map(norm).slice(0, MAX_PALETTE);
  if (pal.length < MIN_PALETTE) return null;
  // สีตัวหนังสือ (ink) = สีเข้มสีเดียวของโหมดนี้ · ปุ่ม/ช่องติ๊ก/สวิตช์/ตัวโหลดเป็นสีพาเลตทั้งหมด
  const ink = valid(s.ink) ? norm(s.ink!) : valid(s.neutral) ? norm(s.neutral!) : DEFAULT_NEUTRAL;
  const theme = ciTheme({
    primary: pal[0], secondary: pal[0], decor: pal[1], extras: pal.slice(2), harmonize: false,
    paper: valid(s.paper) ? norm(s.paper!) : undefined, ink,
  });
  const full = extendPalette(pal);
  const roles = { ...defaultRoles(pal.length), ...s.roles };
  const at = (k: ControlRole) => full[Math.min(PALETTE_SIZE, Math.max(1, Math.round(roles[k]))) - 1];
  // ส่วนที่ยังอ้าง brand-* ตรงๆ (วงโฟกัส ลิงก์ โลโก้) ตามสีของปุ่ม
  const b = paletteBrand(at('btn'), ink);
  Object.assign(theme.light, b.light, { 'brand-fill': channelsOf(at('fill')) });
  Object.assign(theme.dark, b.dark, { 'brand-fill': channelsOf(at('fill')) });
  for (const mode of ['light', 'dark'] as const) {
    const out = mode === 'light' ? theme.light : theme.dark;
    for (const r of CONTROL_ROLES) Object.assign(out, controlVars(r.key, at(r.key), ink, mode));
    Object.assign(out, paletteExtras(at('sel'), at('fill'), mode === 'light' ? channelsOf(ink) : theme.dark.ink ?? '242 241 247', mode));
  }
  Object.assign(theme.light, paletteVars(full, 'light'));
  Object.assign(theme.dark, paletteVars(full, 'dark'));
  return `${ciThemeCss(theme)}\n${chartThemeCss({ primary: pal[0], secondary: pal[1], decor: pal[2] })}\n${AUTO_PALETTE_CSS}`;
}

/**
 * สเกลแบรนด์ของโหมดพาเลตจากสีแรก (ไม่มีดำ): ปุ่ม/ช่องที่ติ๊ก (600) = สีนั้นตามที่ใส่ ตัวหนังสือบนปุ่ม (brand-on) = สีตัวหนังสือหรือขาว แล้วแต่อันไหนอ่านง่ายกว่า
 * เส้นขอบ/วงโฟกัส/จุด radio (500) = เฉดเข้มของสีเดียวกัน (≥ 3:1 บนพื้นขาว) · ลิงก์ = เฉดเข้มที่อ่านได้ · พื้นเน้น 50–300 = เฉดอ่อน
 */
export function paletteBrand(hex: string, ink: string) {
  const rgb = parseHex(hex)!;
  const o = rgbToOklch(rgb);
  const L = paletteRoles(hex, 'light');
  const D = paletteRoles(hex, 'dark');
  const inkRgb = parseHex(ink)!;
  const on = contrast(rgb, inkRgb) >= contrast(rgb, [1, 1, 1]) ? inkRgb : ([1, 1, 1] as [number, number, number]);
  const ch = (x: [number, number, number]) => x.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(' ');
  const tint = (l: number, cf: number) => ch(oklchToRgb({ l, c: o.c * cf, h: o.h }));
  const light: Record<string, string> = {
    'brand-50': tint(0.975, 0.25), 'brand-100': tint(0.955, 0.45), 'brand-200': tint(0.93, 0.7), 'brand-300': tint(Math.max(0.86, o.l - 0.02), 0.9), 'brand-400': L.solid,
    'brand-500': L.solid, 'brand-600': ch(rgb), 'brand-700': ch(oklchToRgb({ ...o, l: o.l - 0.06 })),
    'brand-link': L.fg, 'brand-fill': ch(rgb), 'brand-on': ch(on),
  };
  const dark: Record<string, string> = {
    'brand-50': D.bg, 'brand-100': D.bg, 'brand-200': D.bg,
    'brand-500': D.solid, 'brand-600': ch(rgb), 'brand-700': ch(oklchToRgb({ ...o, l: Math.min(0.97, o.l + 0.04) })),
    'brand-link': D.fg, 'brand-fill': ch(rgb), 'brand-on': ch(on),
  };
  return { light, dark };
}

/** คอมโพเนนต์ใส่คลาส auto-* + ตัวแปร --auto-* (ช่องพาเลตตาม seed) ไว้เสมอ · กฎนี้มีเฉพาะโหมดพาเลต จึงไม่มีผลกับโหมดสีหลัก */
export const AUTO_PALETTE_CSS = `body .auto-tile { background: rgb(var(--auto-bg)) !important; color: rgb(var(--auto-fg)) !important; }
body .auto-dot { background: rgb(var(--auto-solid)) !important; }
body .ld:not(.ld-current) { --ld-c1: rgb(var(--pal-1-solid)); --ld-c2: rgb(var(--pal-2-solid)); --ld-c3: rgb(var(--pal-3-solid)); }
body .cta-band { background-image: none !important; background-color: rgb(var(--brand-600)) !important; }
body .variant-dark { background: rgb(var(--ctl-sel)) !important; color: rgb(var(--ctl-sel-on)) !important; }
body .brand-mark { background-image: linear-gradient(135deg, rgb(var(--pal-1-solid)), rgb(var(--pal-3-solid))) !important; color: rgb(var(--ink)) !important; }`;

const channelsOf = (hex: string) => parseHex(hex)!.map((v) => Math.round(v * 255)).join(' ');

/** สีของตัวควบคุมหนึ่งชนิดจากสีพาเลตหนึ่งสี: พื้น = สีนั้น · hover = เข้มขึ้นนิด · on = สีตัวหนังสือหรือขาว (อันที่อ่านง่ายกว่า) · edge = เฉดเข้ม ≥ 3:1 */
export function controlVars(role: ControlRole, hex: string, ink: string, mode: 'light' | 'dark'): Record<string, string> {
  const rgb = parseHex(hex)!;
  const o = rgbToOklch(rgb);
  const inkRgb = parseHex(ink)!;
  const on = contrast(rgb, inkRgb) >= contrast(rgb, [1, 1, 1]) ? inkRgb : ([1, 1, 1] as [number, number, number]);
  const ch = (x: [number, number, number]) => x.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(' ');
  const hover = ch(oklchToRgb({ ...o, l: mode === 'light' ? o.l - 0.06 : Math.min(0.97, o.l + 0.04) }));
  const edge = paletteRoles(hex, mode).solid;
  const all: Record<string, string> = { [`ctl-${role}`]: ch(rgb), [`ctl-${role}-hover`]: hover, [`ctl-${role}-on`]: ch(on), [`ctl-${role}-edge`]: edge };
  // ส่งเฉพาะตัวแปรที่ globals.css ประกาศไว้ของชนิดนั้น
  const keep: Record<ControlRole, string[]> = {
    btn: ['ctl-btn', 'ctl-btn-hover', 'ctl-btn-on'], check: ['ctl-check', 'ctl-check-on', 'ctl-check-edge'],
    switch: ['ctl-switch', 'ctl-switch-hover'], fill: ['ctl-fill-edge'], sel: ['ctl-sel', 'ctl-sel-on', 'ctl-sel-edge'],
  };
  return Object.fromEntries(keep[role].map((k) => [k, all[k]]));
}

/**
 * ส่วนที่เหลือของโหมดพาเลตที่ไม่ใช่ตัวควบคุม: ลิงก์ = สีตัวหนังสือ (ดำได้แค่ตัวหนังสือ) · วงโฟกัส/ขอบเน้น (brand-500) + พื้นเน้นอ่อน (brand-50…300)
 * = สีของ "ที่ถูกเลือก" · heatmap / วงความคืบหน้า = สีของแถบ · `link` = ค่า "R G B" ของตัวหนังสือในโหมดนั้น
 */
export function paletteExtras(sel: string, fill: string, link: string, mode: 'light' | 'dark'): Record<string, string> {
  const ch = (x: [number, number, number]) => x.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(' ');
  const s = rgbToOklch(parseHex(sel)!);
  const S = paletteRoles(sel, mode);
  const F = paletteRoles(fill, mode);
  const fillRgb = channelsOf(fill);
  const out: Record<string, string> = {
    'brand-500': S.solid,
    'heat-lo': F.bg, 'heat-hi': F.solid, 'ring-from': fillRgb, 'ring-to': F.solid,
  };
  if (mode === 'light') {
    Object.assign(out, {
      'brand-50': ch(oklchToRgb({ l: 0.975, c: s.c * 0.25, h: s.h })), 'brand-100': ch(oklchToRgb({ l: 0.955, c: s.c * 0.45, h: s.h })),
      'brand-200': ch(oklchToRgb({ l: 0.93, c: s.c * 0.7, h: s.h })), 'brand-300': ch(oklchToRgb({ l: Math.max(0.86, s.l - 0.02), c: s.c * 0.9, h: s.h })),
      'brand-link': link,
    });
  } else {
    Object.assign(out, { 'brand-50': S.bg, 'brand-100': S.bg, 'brand-200': S.bg, 'brand-link': link });
  }
  return out;
}
