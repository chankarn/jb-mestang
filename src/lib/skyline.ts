/**
 * คณิตของ CalendarSkyline (calendar heatmap ที่ยกขึ้นเป็นตึก 3 มิติ) — ฟังก์ชันล้วน ไม่พึ่ง DOM
 * พิกัดโลก: x = สัปดาห์ (คอลัมน์) · y = วันในสัปดาห์ (แถว) · z = ความสูง
 * กล้องตัวเดียวเหวี่ยงระหว่าง "มองตรงลงมา" (e = 0 → heatmap แบน) กับ "มองจากมุม" (e = 1 → isometric)
 * ดัดแปลงแนวคิดจาก Contribution Skyline (21st.dev)
 */

export type RGB = [number, number, number];
export type Cam = { cs: number; sn: number; se: number; ce: number };

export const clamp01 = (v: number) => (v > 0 ? (v < 1 ? v : 1) : 0);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** ความสูงแท่ง (หน่วยช่อง) · วันว่างเป็นแผ่นบาง · วันสูงสุดสูง ~7.6 ช่อง (ยกกำลัง 0.85 ให้วันเล็กยังพอเห็น) */
export const barHeight = (value: number, max: number, scale = 1) =>
  value > 0 && max > 0 ? 0.4 + Math.pow(value / max, 0.85) * 7.2 * scale : 0.2;

/** สัดส่วนเวลาที่แท่งรอก่อนยก — คลื่นกวาดจากสัปดาห์เก่าสุดไปใหม่สุด */
export const WAVE = 0.42;

/** 0 → 1 ตอนแท่งยกขึ้นระหว่างเปลี่ยนมุมมอง · ที่ t = 0 แบนทุกแท่ง ที่ t = 1 ขึ้นครบทุกแท่ง */
export function riseAt(t: number, week: number, weeks: number, day: number) {
  const delay = (weeks > 1 ? week / (weeks - 1) : 0) * 0.36 + (day / 6) * 0.06;
  return easeOutCubic((t - delay) / (1 - WAVE));
}

export const YAW_3D = Math.PI / 4;
export const ELEV_3D = (34 * Math.PI) / 180;
export const YAW_RANGE: [number, number] = [(8 * Math.PI) / 180, (82 * Math.PI) / 180];
export const ELEV_RANGE: [number, number] = [(18 * Math.PI) / 180, (62 * Math.PI) / 180];

/**
 * กล้องที่ระดับ e (0 = มองตรงลง · 1 = มุม isometric) · การหมุน (dYaw/dElev จากการลาก) มีผลตามสัดส่วน e
 * มุมมองแบนจึงไม่เอียงเด็ดขาด
 */
export function camera(e: number, dYaw = 0, dElev = 0): Cam {
  const yaw = Math.min(YAW_RANGE[1], Math.max(0, lerp(0, YAW_3D + dYaw, e)));
  const elev = lerp(Math.PI / 2, Math.min(ELEV_RANGE[1], Math.max(ELEV_RANGE[0], ELEV_3D + dElev)), e);
  return { cs: Math.cos(yaw), sn: Math.sin(yaw), se: Math.sin(elev), ce: Math.cos(elev) };
}

/** พิกัดโลก → จอ (ก่อนคูณสเกล/เลื่อน) */
export const project = (c: Cam, x: number, y: number, z: number): [number, number] => [x * c.cs - y * c.sn, (x * c.sn + y * c.cs) * c.se - z * c.ce];

/** ความลึกสำหรับวาดแบบ painter (yaw 0°–90°): มาก = ใกล้ผู้ดู จึงวาดจากน้อยไปมาก */
export const depthOf = (c: Cam, x: number, y: number) => x * c.sn + y * c.cs;

export const mixRGB = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** ตัวแปร CSS แบบ "R G B" (รูปแบบของ globals.css) → RGB · อ่านไม่ได้คืน fallback */
export function parseChannels(v: string | null | undefined, fallback: RGB): RGB {
  const n = (v ?? '').trim().split(/[\s,]+/).map(Number);
  return n.length >= 3 && n.slice(0, 3).every((x) => Number.isFinite(x)) ? [n[0], n[1], n[2]] : fallback;
}

/** จุดอยู่ในสี่เหลี่ยมนูน (4 จุดใน p เริ่มที่ o) หรือไม่ — ใช้หาว่าเมาส์ชี้แท่งไหน */
export function pointInQuad(p: ArrayLike<number>, o: number, x: number, y: number) {
  let sign = 0;
  for (let k = 0; k < 4; k++) {
    const ax = p[o + k * 2];
    const ay = p[o + k * 2 + 1];
    const bx = p[o + ((k + 1) % 4) * 2];
    const by = p[o + ((k + 1) % 4) * 2 + 1];
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (Math.abs(cross) < 1e-9) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return sign !== 0;
}
