/**
 * ตรรกะล้วนของปฏิทินตารางเวลา (CalendarWeek · ResourceDay · ResourceTimeline) — ไม่มี JSX จึงทดสอบด้วย vitest ได้
 * เวลาเป็นสตริงเวลาท้องถิ่น `YYYY-MM-DDTHH:mm` (แบบเดียวกับ DatePicker withTime) ไม่แตะ timezone
 */
import { pad2, parseYmd, toYmd, type YMD } from './calendar';

export type SchedEvent = {
  id: string;
  title: string;
  /** `YYYY-MM-DDTHH:mm` */
  start: string;
  /** `YYYY-MM-DDTHH:mm` (มากกว่า start) */
  end: string;
  /** ทรัพยากรที่จอง (ห้อง/คน/รถ) — ใช้ใน ResourceDay และ ResourceTimeline */
  resourceId?: string;
  /** ช่องสีกราฟ 0–7 (ตามสี CI) · ไม่ใส่ = สีของ resource หรือช่อง 0 */
  tone?: number;
  /** สี CSS ใดก็ได้ (`#f97316`, `rgb(var(--ok-500))`) · มีค่า = ชนะ tone และสีของ resource */
  color?: string;
  /** บรรทัดรอง (สถานที่ ลูกค้า) แสดงเมื่อกล่องสูงพอ */
  description?: string;
  /** true = ลาก/ย่อขยายไม่ได้ (ยังกดดูได้) */
  locked?: boolean;
};

export type Resource = {
  id: string;
  name: string;
  subtitle?: string;
  /** seed ของ Avatar (เลขคงที่ต่อทรัพยากร) */
  seed?: number;
  /** ช่องสีเริ่มต้นของ event ในทรัพยากรนี้ 0–7 */
  tone?: number;
  /** สี CSS ใดก็ได้ของทรัพยากรนี้ (เช่น สีห้องที่กำหนดเอง) · มีค่า = ชนะ tone */
  color?: string;
};

/** ช่วงเวลาที่จอง/สร้างไม่ได้ (ห้องปิด วันหยุด ลา ช่วงที่ผ่านไปแล้ว) — เวลาแบบเดียวกับ SchedEvent */
export type Blocked = {
  /** `YYYY-MM-DDTHH:mm` */
  start: string;
  end: string;
  /** ไม่ใส่ = ใช้กับทุกคอลัมน์ · ใส่ = เฉพาะทรัพยากรนั้น (ใน ResourceDay/ResourceTimeline) */
  resourceId?: string;
  /** ข้อความสั้นในแถบ (เช่น "ห้องปิด" "วันหยุด") */
  label?: string;
};

/** ช่วงนาทีของวัน [start, end) */
export type Range = { start: number; end: number };

const DT = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/;
const DAY = 1440;

/** แยกวันที่และนาทีของวัน · รูปแบบผิด = null */
export function parseDateTime(s: string): { ymd: string; min: number } | null {
  const m = DT.exec(s);
  if (!m || !parseYmd(m[1])) return null;
  return { ymd: m[1], min: Number(m[2]) * 60 + Number(m[3]) };
}

const dayIndex = (ymd: string) => {
  const v = parseYmd(ymd)!;
  return Date.UTC(v.y, v.m - 1, v.d) / 86_400_000;
};
const fromDayIndex = (n: number) => {
  const d = new Date(n * 86_400_000);
  return toYmd({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() });
};

/** นาทีนับจากจุดอ้างอิง (ใช้คำนวณระยะ/ข้ามวัน) */
export function absMinutes(s: string): number {
  const p = parseDateTime(s);
  if (!p) return NaN;
  return dayIndex(p.ymd) * DAY + p.min;
}

/** วันที่ + นาที → `YYYY-MM-DDTHH:mm` · นาทีเกินหรือติดลบเลื่อนวันให้เอง (1440 = 00:00 ของวันถัดไป) */
export function joinDateTime(ymd: string, min: number): string {
  const abs = dayIndex(ymd) * DAY + Math.round(min);
  const day = Math.floor(abs / DAY);
  const m = abs - day * DAY;
  return `${fromDayIndex(day)}T${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

export function addDaysYmd(ymd: string, n: number): string {
  return fromDayIndex(dayIndex(ymd) + n);
}

/** 7 วันของสัปดาห์ที่มีวันนี้อยู่ · weekStartsOn 1 = จันทร์ (ค่าตั้งต้น) · 0 = อาทิตย์ */
export function weekDays(anchor: string, weekStartsOn: 0 | 1 = 1): string[] {
  const v = parseYmd(anchor);
  if (!v) return [];
  const wd = new Date(Date.UTC(v.y, v.m - 1, v.d)).getUTCDay();
  const back = (wd - weekStartsOn + 7) % 7;
  return Array.from({ length: 7 }, (_, i) => addDaysYmd(anchor, i - back));
}

export function weekdayOf(ymd: string): number {
  const v = parseYmd(ymd)!;
  return new Date(Date.UTC(v.y, v.m - 1, v.d)).getUTCDay();
}

/** ปัดนาทีเข้าหาช่วง step (เช่น 15/30) · mode: round ใกล้สุด · floor ลง · ceil ขึ้น */
export function snap(min: number, step: number, mode: 'round' | 'floor' | 'ceil' = 'round'): number {
  const f = mode === 'floor' ? Math.floor : mode === 'ceil' ? Math.ceil : Math.round;
  return f(min / step) * step;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 570 → "09:30" · 1440 → "24:00" */
export function formatTime(min: number): string {
  const m = Math.round(min);
  return `${pad2(Math.floor(m / 60))}:${pad2(((m % 60) + 60) % 60)}`;
}

/** "09:00–10:30" */
export function timeRangeLabel(start: number, end: number): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}

/** ระยะเวลาอ่านง่าย: 90 → "1 ชม. 30 นาที" / "1h 30m" */
export function durationLabel(min: number, lang: 'th' | 'en' = 'th'): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (lang === 'en') return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ') || '0m';
  return [h && `${h} ชม.`, m && `${m} นาที`].filter(Boolean).join(' ') || '0 นาที';
}

/** ชิ้นของ event ที่อยู่ในวันหนึ่ง (ตัดให้อยู่ในช่วงเวลาที่แสดง) */
export type Segment = {
  event: SchedEvent;
  ymd: string;
  /** นาทีของวัน (ตัดตามช่วงที่แสดงแล้ว) */
  start: number;
  end: number;
  /** เริ่มก่อนช่วงที่แสดง/ก่อนวันนี้ */
  clippedStart: boolean;
  /** จบหลังช่วงที่แสดง/หลังวันนี้ */
  clippedEnd: boolean;
};

/** event ที่ตกในวันนั้น ในช่วงนาที [from, to) · event ข้ามวันถูกตัดเป็นชิ้นของแต่ละวัน */
export function daySegments(events: SchedEvent[], ymd: string, from = 0, to = DAY): Segment[] {
  const d0 = dayIndex(ymd) * DAY;
  const lo = d0 + from;
  const hi = d0 + to;
  const out: Segment[] = [];
  for (const ev of events) {
    const s = absMinutes(ev.start);
    const e = absMinutes(ev.end);
    if (!(e > s) || e <= lo || s >= hi) continue;
    out.push({ event: ev, ymd, start: Math.max(s, lo) - d0, end: Math.min(e, hi) - d0, clippedStart: s < lo, clippedEnd: e > hi });
  }
  return out;
}

export type Laid<T> = T & {
  /** ช่องที่วาง (เริ่ม 0) */
  lane: number;
  /** จำนวนช่องในกลุ่มที่ทับกัน */
  lanes: number;
  /** กว้างกี่ช่อง (ขยายไปทางขวาได้ถ้าช่องข้างๆ ว่างตลอดช่วงเวลา) */
  span: number;
};

/**
 * จัด event ที่เวลาทับกันให้อยู่คนละช่อง (lane) — แบบ Google Calendar
 * - กลุ่ม = ชุดที่ทับกันต่อเนื่อง · ทุกตัวในกลุ่มแบ่งความกว้างเท่ากัน (lanes)
 * - ตัวที่ช่องขวามือว่างตลอดช่วงของมัน ขยายกว้างกินช่องนั้น (span)
 * `minDur` = ความยาวขั้นต่ำที่ใช้คิดการทับ (กล่องสั้นๆ วาดสูงกว่าเวลาจริง จะได้ไม่ซ้อนกันบนจอ)
 */
export function layoutLanes<T extends { start: number; end: number }>(items: T[], minDur = 0): Laid<T>[] {
  const end = (x: T) => Math.max(x.end, x.start + minDur);
  const sorted = items.map((x, i) => ({ x, i })).sort((a, b) => a.x.start - b.x.start || end(b.x) - end(a.x) || a.i - b.i);
  const out: Laid<T>[] = new Array(items.length);
  let cluster: { x: T; i: number; lane: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -Infinity;

  const flush = () => {
    const lanes = laneEnds.length;
    for (const c of cluster) {
      let span = 1;
      // ขยายไปทางขวาตราบที่ไม่มีใครในช่องนั้นทับช่วงเวลาของเรา
      for (let l = c.lane + 1; l < lanes; l++) {
        const blocked = cluster.some((o) => o.lane === l && o.x.start < end(c.x) && end(o.x) > c.x.start);
        if (blocked) break;
        span++;
      }
      out[c.i] = { ...c.x, lane: c.lane, lanes, span };
    }
    cluster = [];
    laneEnds = [];
  };

  for (const { x, i } of sorted) {
    if (x.start >= clusterEnd && cluster.length) flush();
    let lane = laneEnds.findIndex((e) => e <= x.start);
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(end(x)); } else laneEnds[lane] = end(x);
    cluster.push({ x, i, lane });
    clusterEnd = Math.max(cluster.length === 1 ? -Infinity : clusterEnd, end(x));
  }
  if (cluster.length) flush();
  return out;
}

/** ชั่วโมงที่จองแล้วของทรัพยากรในวันนั้น (รวมช่วงที่ทับกันครั้งเดียว) — ใช้แถบ "ใช้งาน x%" */
export function bookedMinutes(segments: { start: number; end: number }[]): number {
  const s = [...segments].sort((a, b) => a.start - b.start);
  let total = 0;
  let curS = -1;
  let curE = -1;
  for (const x of s) {
    if (x.start > curE) { if (curE > curS) total += curE - curS; curS = x.start; curE = x.end; } else curE = Math.max(curE, x.end);
  }
  if (curE > curS) total += curE - curS;
  return total;
}

export const DAY_NAMES = {
  th: ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
} as const;

export function ymdParts(ymd: string): YMD {
  return parseYmd(ymd)!;
}

/* ── ช่วงปิด / ช่วงว่าง / การสร้างด้วยการกด ── */

/** ช่วง [a,b) ทับกับ [c,d) ไหม */
export const overlap = (a: number, b: number, c: number, d: number) => a < d && c < b;

/** ช่วงนาทีที่ถูกปิดของคอลัมน์ (วัน `ymd`, ทรัพยากร `resourceId`) ภายในช่วงแสดง [from,to) · `past` = ปิดทุกอย่างก่อน `now` */
export function blockedRanges(
  blocked: Blocked[] | undefined, ymd: string, resourceId: string | undefined, from: number, to: number,
  past?: { ymd: string; min: number } | null,
): (Range & { label?: string })[] {
  const out: (Range & { label?: string })[] = [];
  for (const b of blocked ?? []) {
    if (resourceId && b.resourceId && b.resourceId !== resourceId) continue;
    for (const seg of daySegments([{ id: 'blocked', title: b.label ?? '', start: b.start, end: b.end }], ymd, from, to)) out.push({ start: seg.start, end: seg.end, label: b.label });
  }
  if (past) {
    if (ymd < past.ymd) out.push({ start: from, end: to });
    else if (ymd === past.ymd && past.min > from) out.push({ start: from, end: Math.min(to, past.min) });
  }
  return out;
}

/** ช่วงว่าง = [from,to) ลบช่วงที่ถูกใช้ (busy) · ทิ้งช่วงที่สั้นกว่า minLen */
export function freeRanges(busy: Range[], from: number, to: number, minLen = 0): Range[] {
  const sorted = [...busy].sort((a, b) => a.start - b.start);
  const out: Range[] = [];
  let cur = from;
  for (const b of sorted) {
    if (b.start > cur) out.push({ start: cur, end: Math.min(b.start, to) });
    cur = Math.max(cur, b.end);
    if (cur >= to) break;
  }
  if (cur < to) out.push({ start: cur, end: to });
  return out.filter((r) => r.end - r.start >= Math.max(minLen, 1e-9));
}

/**
 * กดเฉยๆ บนช่องว่าง → ช่วงที่จะสร้าง: เริ่มที่ช่อง (ปัดลงตาม step) ยาว `duration` นาที ตัดที่ท้ายช่วงแสดงและที่ช่วงปิดถัดไป
 * (กดช่อง 17:30 ตอนจบ 18:00 ได้ 17:30–18:00 ไม่ใช่ 17:00) · ช่องที่ถูกปิด = null
 */
export function tapRange(downT: number, o: { step: number; from: number; to: number; duration: number; blocked?: Range[] }): Range | null {
  const start = clamp(snap(downT, o.step, 'floor'), o.from, o.to - o.step);
  const blocked = o.blocked ?? [];
  if (blocked.some((b) => overlap(start, start + o.step, b.start, b.end))) return null;
  let end = Math.min(o.to, start + o.duration);
  for (const b of blocked) if (b.start >= start + o.step && b.start < end) end = b.start;
  return { start, end };
}
