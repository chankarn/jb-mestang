'use client';

import * as React from 'react';
import { Box, LayoutGrid } from 'lucide-react';
import { buildCalendar, calendarStats, type DayValue } from '@/lib/calendar-heatmap';
import { MONTHS_SHORT, WEEKDAYS, formatYmd, parseYmd } from '@/lib/calendar';
import { useLang, useT } from '@/lib/i18n/client';
import {
  ELEV_3D, ELEV_RANGE, YAW_3D, YAW_RANGE, barHeight, camera, easeInOutCubic, lerp, mixRGB, parseChannels, pointInQuad, project, riseAt, smoothstep,
  type Cam, type RGB,
} from '@/lib/skyline';
import { cn } from '@/lib/utils';
import { SegmentedControl } from '@/components/SegmentedControl';
import { HEAT_MIX, TooltipCard, categoryIndex, categorySlot, formatFull, heatLevelColor, seriesColor, type CalendarCategory } from './theme';

type View = 'flat' | '3d';
/** `tone` = ช่องในตารางสีของ canvas: 0–4 = ระดับความเข้ม · 5–12 = สีพาเลตกราฟ 1–8 (เมื่อระบายตามหมวด) */
type Cell = { date: string; value: number; level: number; tone: number; category?: string; week: number; day: number };
const TONES = 13;

const LABEL_DOWS = [1, 3, 5];
const fmtDate = (s: string | null | undefined, lang: 'th' | 'en') => (s ? formatYmd(parseYmd(s)!, lang) : '—');
const rgb = (c: RGB, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
const rgba = (c: RGB, a: number) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a.toFixed(3)})`;

/**
 * CalendarSkyline: calendar heatmap ทั้งปีที่ "ยกขึ้น" เป็นเมืองตึก 3 มิติ และพับกลับเป็นแผ่นแบนได้
 * - เป็นฉากเดียว กล้องตัวเดียวเหวี่ยงจากมองตรงลง (แบน) ไปมุมเฉียง ขณะที่แท่งแต่ละสัปดาห์ยกขึ้นเป็นคลื่นจากเก่าไปใหม่
 * - `categories`: ระบายสีตามหมวด (`days[].category`) ด้วยสีพาเลตกราฟแทนความเข้ม · ชี้หมวดในคำอธิบายเพื่อเน้นหมวดนั้น
 * - ข้อมูลและระดับสีเหมือน `CalendarHeatmap` (`days: {date, value}[]` · สีเฉดเดียวจากสีหลัก ตาม CI/โหมดมืด)
 * - ชี้/แตะดูค่ารายวัน · ลูกศรเดินทีละวัน/สัปดาห์ · ชี้สีในคำอธิบายเพื่อเน้นระดับนั้น · โหมด 3 มิติลากเพื่อหมุน ดับเบิลคลิกกลับมุมเดิม
 * - เห็นครั้งแรกค่อยยกขึ้น (เลื่อนมาถึงก่อน) · ผู้ใช้ที่ตั้งลดการเคลื่อนไหวเปลี่ยนมุมมองทันทีไม่มีอนิเมชัน
 * - วาดบน canvas (เร็วกับ 371 แท่ง) จึงควรมีตารางข้อมูลคู่กันผ่าน ChartCard + `calendarTable` เหมือน CalendarHeatmap
 */
export function CalendarSkyline({
  days, from, to, weekStart = 0, valueLabel, valueFormat = formatFull, view: viewProp, defaultView = '3d', onViewChange,
  heightScale = 1, duration = 1300, orbit = true, showStats = true, showToggle = true, categories, onDayClick, label, className,
}: {
  days: DayValue[];
  from?: string;
  to?: string;
  /** 0 = แถวบนสุดเป็นวันอาทิตย์ (แบบ GitHub) · 1 = วันจันทร์ */
  weekStart?: 0 | 1;
  /** ชื่อหน่วย เช่น "ครั้ง" "commit" */
  valueLabel?: string;
  valueFormat?: (n: number) => string;
  /** ควบคุมมุมมองจากภายนอก */
  view?: View;
  defaultView?: View;
  onViewChange?: (v: View) => void;
  /** คูณความสูงแท่งในโหมด 3 มิติ */
  heightScale?: number;
  /** ความยาวอนิเมชันเปลี่ยนมุมมอง (ms) */
  duration?: number;
  /** ลากเพื่อหมุนในโหมด 3 มิติ */
  orbit?: boolean;
  /** แถวสถิติ: รวม · วันที่มากที่สุด · ต่อเนื่องยาวสุด · ต่อเนื่องตอนนี้ */
  showStats?: boolean;
  showToggle?: boolean;
  /** ระบายสีตามหมวดของวัน (`days[].category`) แทนความเข้ม · วันที่ไม่มีค่าเป็นสีเทาเหมือนเดิม */
  categories?: CalendarCategory[];
  onDayClick?: (day: DayValue) => void;
  /** ชื่อกราฟสำหรับ screen reader */
  label?: string;
  className?: string;
}) {
  const t = useT();
  const { lang } = useLang();
  const unit = valueLabel ? ` ${valueLabel}` : '';

  const model = React.useMemo(() => {
    const grid = buildCalendar(days, { from, to, weekStart });
    const cells: Cell[] = [];
    grid.weeks.forEach((wk, w) => wk.forEach((c, d) => {
      if (!c) return;
      const ci = c.value > 0 ? categoryIndex(categories, c.category) : -1;
      cells.push({ date: c.date, value: c.value, level: c.level, tone: ci >= 0 ? 5 + categorySlot(categories!, ci) : c.level, category: ci >= 0 ? categories![ci].label : undefined, week: w, day: d });
    }));
    return { cells, weeks: grid.weeks.length, max: grid.max, months: grid.months, from: grid.from, to: grid.to, stats: calendarStats(days, { from, to }) };
  }, [days, from, to, weekStart, categories]);

  const [inner, setInner] = React.useState<View>(defaultView);
  const view = viewProp ?? inner;
  const setView = (v: View) => { if (viewProp === undefined) setInner(v); onViewChange?.(v); };
  const [active, setActive] = React.useState(-1);
  const [legend, setLegend] = React.useState(-1);
  const [announce, setAnnounce] = React.useState('');

  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const tipRef = React.useRef<HTMLDivElement>(null);
  const engine = React.useRef<{ kick: () => void; load: () => void; tipWidth: (w: number) => void } | null>(null);

  const describe = (i: number) => {
    const c = model.cells[i];
    return c ? `${fmtDate(c.date, lang)}: ${c.category ? `${c.category} ` : ''}${valueFormat(c.value)}${unit}` : '';
  };
  // ทุกอย่างที่ลูปวาดอ่าน — อัปเดตทุกเรนเดอร์ ลูปจึงไม่จับค่า props เก่า
  const cfg = React.useRef({ model, duration, heightScale, orbit, legend, onDayClick, target: view === '3d' ? 1 : 0, lang, setActive, setAnnounce, describe });
  cfg.current = { model, duration, heightScale, orbit, legend, onDayClick, target: view === '3d' ? 1 : 0, lang, setActive, setAnnounce, describe };

  React.useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const tip = tipRef.current;
    const ctx = canvas?.getContext('2d');
    if (!stage || !canvas || !tip || !ctx) return;

    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = reduceMq.matches;
    // t: เวลาเชิงเส้น 0 (แบน) → 1 (3 มิติ) · กล้อง ease ค่านี้ แท่งยกเป็นคลื่นตามค่านี้
    let t = 0;
    let target = 0;
    let entered = false;
    let yaw = 0, elev = 0, yawGoal = 0, elevGoal = 0;
    let W = 0, H2 = 0, H3 = 0, Hmax = 0, lastH = -1, dpr = 1, gutter = 28, labelW = 28;
    let font = '11px sans-serif';
    // สี [ว่าง, ระดับ1..4, พาเลตกราฟ1..8] × rgb ค่อยๆ เปลี่ยนเข้าหาเป้า (เปลี่ยนธีม/CI แล้วสีไหลไม่กระพริบ)
    const col = new Float32Array(TONES * 3);
    const colGoal = new Float32Array(TONES * 3);
    let colReady = false;
    let fg: RGB = [20, 20, 30];
    let muted: RGB = [120, 120, 130];
    let n = 0, weeks = 0;
    let wk = new Float32Array(0), dy = new Float32Array(0), lv = new Uint8Array(0), hgt = new Float32Array(0), zs = new Float32Array(0);
    let hover = new Float32Array(0), dim = new Float32Array(0), polys = new Float32Array(0), faces = new Uint8Array(0);
    let order: number[] = [];
    let months: { week: number; label: string }[] = [];
    let dowRows: { day: number; label: string }[] = [];
    let hovered = -1, pinned = -1, activeIdx = -1, tipW = 0, raf = 0, last = 0;

    const load = () => {
      const m = cfg.current.model;
      n = m.cells.length;
      weeks = m.weeks;
      if (wk.length !== n) {
        wk = new Float32Array(n); dy = new Float32Array(n); lv = new Uint8Array(n); hgt = new Float32Array(n); zs = new Float32Array(n);
        hover = new Float32Array(n); dim = new Float32Array(n); polys = new Float32Array(n * 24); faces = new Uint8Array(n);
        order = Array.from({ length: n }, (_, i) => i);
      }
      for (let i = 0; i < n; i++) {
        const c = m.cells[i];
        wk[i] = c.week; dy[i] = c.day; lv[i] = c.tone; hgt[i] = barHeight(c.value, m.max, cfg.current.heightScale);
      }
      const L = cfg.current.lang;
      months = m.months.map((mm) => ({ week: mm.week, label: MONTHS_SHORT[L][mm.month - 1] }));
      dowRows = [0, 1, 2, 3, 4, 5, 6].filter((r) => LABEL_DOWS.includes((weekStart + r) % 7)).map((r) => ({ day: r, label: WEEKDAYS[L][(weekStart + r) % 7] }));
      if (hovered >= n) hovered = -1;
      if (pinned >= n) pinned = -1;
    };

    // อ่านโทเคนสีจาก CSS (สืบทอดถึง canvas — ตามโหมดมืด/สี CI/ฝั่งหลังบ้าน) แล้วผสมระดับแบบเดียวกับ heatLevelColor
    const retheme = () => {
      const cs = getComputedStyle(canvas);
      const v = (k: string, fb: RGB) => parseChannels(cs.getPropertyValue(k), fb);
      // --heat-lo/hi ประกาศเป็น var(--brand-…) → getPropertyValue ได้ค่าที่แทนแล้ว
      const lo = v('--heat-lo', [220, 230, 255]);
      const hi = v('--heat-hi', [30, 60, 160]);
      const ink = v('--ink', [20, 20, 30]);
      const surface = v('--surface', [255, 255, 255]);
      fg = ink;
      muted = v('--ink-mute', mixRGB(surface, ink, 0.55));
      font = `400 11px ${cs.fontFamily || 'sans-serif'}`;
      const all: RGB[] = [
        mixRGB(surface, ink, 0.07),
        ...[1, 2, 3, 4].map((l) => mixRGB(lo, hi, HEAT_MIX[l] / 100)),
        ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => v(`--chart-${k}`, hi)),
      ];
      for (let k = 0; k < TONES; k++) for (let ch = 0; ch < 3; ch++) colGoal[k * 3 + ch] = all[k][ch];
      if (!colReady || reduced) { col.set(colGoal); colReady = true; }
      ctx.font = font;
      const lw = Math.ceil(Math.max(16, ...dowRows.map((r) => ctx.measureText(r.label).width))) + 8;
      if (lw !== labelW) { labelW = lw; relayout(); }
      kick();
    };

    const extent = (cam: Cam, e: number, full: boolean) => {
      const w = lerp(0.78, 0.9, e);
      const off = (1 - w) / 2;
      let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
      const add = (x: number, y: number, z: number) => {
        const p = project(cam, x, y, z);
        if (p[0] < minx) minx = p[0];
        if (p[0] > maxx) maxx = p[0];
        if (p[1] < miny) miny = p[1];
        if (p[1] > maxy) maxy = p[1];
      };
      for (let i = 0; i < n; i++) {
        const x0 = wk[i] + off, y0 = dy[i] + off;
        const z = full ? hgt[i] * e : zs[i];
        add(x0, y0, z); add(x0 + w, y0, z); add(x0, y0 + w, z);
        add(x0 + w, y0 + w, 0); add(x0, y0 + w, 0); add(x0 + w, y0, 0);
      }
      add(0, 7 + 1.5 * e, 0); // ที่ว่างให้ป้ายเดือนตามขอบหน้าในโหมด 3 มิติ
      add(weeks, 7 + 1.5 * e, 0);
      return { minx, maxx, miny, maxy };
    };

    const relayout = () => {
      const w = Math.round(stage.clientWidth);
      if (!w || !n) return;
      W = w;
      gutter = W < 480 ? 0 : labelW; // จอแคบ: ยกที่ของป้ายวันให้ตาราง (แถวแคบเกินจะใส่ป้าย)
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const b2 = extent(camera(0), 0, true);
      H2 = 24 + ((b2.maxy - b2.miny) / (b2.maxx - b2.minx)) * (W - gutter - 4);
      const b3 = extent(camera(1), 1, true);
      const natural = ((b3.maxy - b3.miny) / (b3.maxx - b3.minx)) * (W - 40) + 40;
      H3 = Math.max(Math.min(natural, W * 0.72, 560), Math.min(natural, 220));
      Hmax = Math.ceil(Math.max(H2, H3));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(Hmax * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${Hmax}px`;
      lastH = -1;
      draw();
    };

    const quad = (p: Float32Array, o: number, r: number) => {
      if (r < 0.3) {
        ctx.moveTo(p[o], p[o + 1]); ctx.lineTo(p[o + 2], p[o + 3]); ctx.lineTo(p[o + 4], p[o + 5]); ctx.lineTo(p[o + 6], p[o + 7]);
        ctx.closePath();
        return;
      }
      ctx.moveTo((p[o + 6] + p[o]) / 2, (p[o + 7] + p[o + 1]) / 2);
      for (let k = 0; k < 4; k++) { const b = (k + 1) % 4; ctx.arcTo(p[o + k * 2], p[o + k * 2 + 1], p[o + b * 2], p[o + b * 2 + 1], r); }
      ctx.closePath();
    };

    const draw = () => {
      if (!W || !n) return;
      const e = easeInOutCubic(t);
      const cam = camera(e, yaw, elev);
      const Hc = lerp(H2, H3, e);
      if (Math.abs(Hc - lastH) > 0.2) { stage.style.height = `${Hc.toFixed(1)}px`; lastH = Hc; }
      for (let i = 0; i < n; i++) zs[i] = riseAt(t, wk[i], weeks, dy[i]) * hgt[i];
      const b = extent(cam, e, false);
      const pad = lerp(2, 18, e);
      const left = pad + gutter * (1 - e);
      const top = pad + 22 * (1 - e);
      const aw = W - left - pad, ah = Hc - top - pad;
      const bw = Math.max(1e-6, b.maxx - b.minx), bh = Math.max(1e-6, b.maxy - b.miny);
      const s = Math.min(aw / bw, ah / bh);
      const ox = left + (aw - bw * s) / 2 - b.minx * s;
      const oy = top + (ah - bh * s) / 2 - b.miny * s;
      const { cs, sn, se, ce } = cam;
      const px = (x: number, y: number) => ox + (x * cs - y * sn) * s;
      const py = (x: number, y: number, z: number) => oy + ((x * sn + y * cs) * se - z * ce) * s;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, Hmax);
      order.sort((a, c) => (wk[a] + 0.5) * sn + (dy[a] + 0.5) * cs - ((wk[c] + 0.5) * sn + (dy[c] + 0.5) * cs));

      const w = lerp(0.78, 0.9, e);
      const off = (1 - w) / 2;
      const radius = lerp(0.17, 0.03, e) * s;
      const lift = 0.7 * e;
      for (let k = 0; k < n; k++) {
        const i = order[k];
        const x0 = wk[i] + off, y0 = dy[i] + off, x1 = x0 + w, y1 = y0 + w;
        const z = zs[i] + hover[i] * lift;
        const o = i * 24;
        // บน
        polys[o] = px(x0, y0); polys[o + 1] = py(x0, y0, z);
        polys[o + 2] = px(x1, y0); polys[o + 3] = py(x1, y0, z);
        polys[o + 4] = px(x1, y1); polys[o + 5] = py(x1, y1, z);
        polys[o + 6] = px(x0, y1); polys[o + 7] = py(x0, y1, z);
        // ด้านซ้ายบนจอ (+y)
        polys[o + 8] = px(x0, y1); polys[o + 9] = py(x0, y1, 0);
        polys[o + 10] = px(x1, y1); polys[o + 11] = py(x1, y1, 0);
        polys[o + 12] = polys[o + 4]; polys[o + 13] = polys[o + 5];
        polys[o + 14] = polys[o + 6]; polys[o + 15] = polys[o + 7];
        // ด้านขวาบนจอ (+x)
        polys[o + 16] = px(x1, y0); polys[o + 17] = py(x1, y0, 0);
        polys[o + 18] = polys[o + 10]; polys[o + 19] = polys[o + 11];
        polys[o + 20] = polys[o + 4]; polys[o + 21] = polys[o + 5];
        polys[o + 22] = polys[o + 2]; polys[o + 23] = polys[o + 3];

        const tall = z * ce * s;
        let f = 0;
        if (tall > 0.35 && w * cs * s > 0.35) f |= 1;
        if (tall > 0.35 && w * sn * s > 0.35) f |= 2;
        faces[i] = f;

        const L = lv[i] * 3;
        let c: RGB = [col[L], col[L + 1], col[L + 2]];
        if (dim[i] > 0.002) c = mixRGB(c, [col[0], col[1], col[2]], 0.72 * dim[i]);
        if (hover[i] > 0.002) c = mixRGB(c, fg, 0.16 * hover[i]);
        if (f & 1) { ctx.beginPath(); quad(polys, o + 8, 0); ctx.fillStyle = rgb(c, 0.84); ctx.fill(); }
        if (f & 2) { ctx.beginPath(); quad(polys, o + 16, 0); ctx.fillStyle = rgb(c, 0.68); ctx.fill(); }
        ctx.beginPath();
        quad(polys, o, radius);
        ctx.fillStyle = rgb(c);
        ctx.fill();
        if (hover[i] > 0.02) { ctx.strokeStyle = rgba(fg, 0.85 * hover[i]); ctx.lineWidth = 1.5; ctx.stroke(); }
      }

      // ป้าย: แบน = บน/ซ้าย · 3 มิติ = ตามขอบหน้า · ค่อยๆ จาง ไม่โผล่ทันที
      ctx.font = font;
      const a2 = 1 - smoothstep(0, 0.4, e);
      const a3 = smoothstep(0.62, 1, e);
      if (a2 > 0.004) {
        ctx.fillStyle = rgba(muted, a2);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        let edge = -Infinity;
        for (const m of months) {
          const x = px(m.week + off, -0.3);
          const tw = ctx.measureText(m.label).width;
          if (x < edge || x + tw > W) continue;
          ctx.fillText(m.label, x, py(m.week + off, -0.3, 0) - 3);
          edge = x + tw + 6;
        }
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        if (gutter > 0) for (const r of dowRows) ctx.fillText(r.label, px(0, r.day + 0.5) - 6, py(0, r.day + 0.5, 0));
      }
      if (a3 > 0.004) {
        ctx.fillStyle = rgba(muted, a3);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        let edge = -Infinity;
        for (const m of months) {
          const x = px(m.week + 0.5, 7.3);
          const tw = ctx.measureText(m.label).width;
          if (x < edge || x + tw > W) continue;
          ctx.fillText(m.label, x, py(m.week + 0.5, 7.3, 0) + 2);
          edge = x + tw + 10;
        }
      }

      // tooltip ติดตามแท่งที่เลือก ทั้งระหว่างเปลี่ยนมุมมองและหมุน
      if (activeIdx >= 0 && activeIdx < n) {
        const i = activeIdx;
        const z = zs[i] + hover[i] * lift;
        const tx = px(wk[i] + 0.5, dy[i] + 0.5);
        const ty = Math.min(py(wk[i] + off, dy[i] + off, z), py(wk[i] + off + w, dy[i] + off, z), py(wk[i] + off, dy[i] + off + w, z));
        const half = tipW / 2;
        const cx = Math.min(W - half - 2, Math.max(half + 2, tx));
        tip.style.transform = `translate(${(cx - half).toFixed(1)}px, ${(ty - 8).toFixed(1)}px) translateY(-100%)`;
      }
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      let moving = false;
      if (t !== target) {
        const step = reduced ? 1 : (dt * 1000) / Math.max(1, cfg.current.duration);
        t = target > t ? Math.min(target, t + step) : Math.max(target, t - step);
        moving = true;
      }
      const ko = reduced ? 1 : 1 - Math.exp(-dt * 12);
      yaw += (yawGoal - yaw) * ko;
      elev += (elevGoal - elev) * ko;
      if (Math.abs(yawGoal - yaw) > 1e-4 || Math.abs(elevGoal - elev) > 1e-4) moving = true;
      else { yaw = yawGoal; elev = elevGoal; }
      const kc = reduced ? 1 : 1 - Math.exp(-dt * 7);
      for (let k = 0; k < TONES * 3; k++) {
        const d = colGoal[k] - col[k];
        if (Math.abs(d) > 0.4) { col[k] += d * kc; moving = true; } else col[k] = colGoal[k];
      }
      const kh = reduced ? 1 : 1 - Math.exp(-dt * 16);
      const kd = reduced ? 1 : 1 - Math.exp(-dt * 10);
      const leg = cfg.current.legend;
      for (let i = 0; i < n; i++) {
        const hg = i === activeIdx ? 1 : 0;
        const dg = leg >= 0 && lv[i] !== leg ? 1 : 0;
        if (hover[i] !== hg) { hover[i] = Math.abs(hg - hover[i]) < 0.003 ? hg : hover[i] + (hg - hover[i]) * kh; moving = true; }
        if (dim[i] !== dg) { dim[i] = Math.abs(dg - dim[i]) < 0.003 ? dg : dim[i] + (dg - dim[i]) * kd; moving = true; }
      }
      draw();
      if (moving) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    // วันที่แสดง tooltip = วันที่ชี้อยู่ ไม่งั้นวันที่ปักไว้ (แตะ/คลิก/คีย์บอร์ด)
    const refreshActive = () => {
      const next = hovered >= 0 ? hovered : pinned;
      if (next === activeIdx) return;
      activeIdx = next;
      cfg.current.setActive(next);
      kick();
    };
    const hit = (x: number, y: number) => {
      for (let k = n - 1; k >= 0; k--) {
        const i = order[k];
        const o = i * 24;
        if (pointInQuad(polys, o, x, y) || (faces[i] & 1 && pointInQuad(polys, o + 8, x, y)) || (faces[i] & 2 && pointInQuad(polys, o + 16, x, y))) return i;
      }
      return -1;
    };
    const local = (ev: PointerEvent | MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return [ev.clientX - r.left, ev.clientY - r.top] as const;
    };
    const canOrbit = () => cfg.current.orbit && target === 1;
    const click = (i: number) => {
      const c = cfg.current.model.cells[i];
      if (c) cfg.current.onDayClick?.({ date: c.date, value: c.value });
    };

    let drag: { id: number; x: number; y: number; yaw: number; elev: number; moved: boolean; orbit: boolean; mouse: boolean } | null = null;
    const onDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw: yawGoal, elev: elevGoal, moved: false, orbit: canOrbit(), mouse: ev.pointerType === 'mouse' };
      if (drag.orbit) try { canvas.setPointerCapture(ev.pointerId); } catch { /* ไม่มีก็ได้ */ }
    };
    const onMove = (ev: PointerEvent) => {
      if (drag?.orbit && ev.pointerId === drag.id) {
        const dx = ev.clientX - drag.x;
        const dyy = ev.clientY - drag.y;
        if (drag.moved || Math.hypot(dx, dyy) > 4) {
          drag.moved = true;
          yawGoal = Math.min(YAW_RANGE[1] - YAW_3D, Math.max(YAW_RANGE[0] - YAW_3D, drag.yaw + dx * 0.006));
          // นิ้วลากขึ้นลง = เลื่อนหน้า ไม่ปรับมุมก้ม
          if (drag.mouse) elevGoal = Math.min(ELEV_RANGE[1] - ELEV_3D, Math.max(ELEV_RANGE[0] - ELEV_3D, drag.elev + dyy * 0.004));
          canvas.style.cursor = 'grabbing';
          hovered = -1;
          refreshActive();
          kick();
          return;
        }
      }
      if (ev.pointerType !== 'mouse') return;
      const [x, y] = local(ev);
      const i = hit(x, y);
      if (i !== hovered) { hovered = i; refreshActive(); }
      canvas.style.cursor = canOrbit() ? 'grab' : i >= 0 ? 'pointer' : 'default';
    };
    const onUp = (ev: PointerEvent) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      if (canvas.hasPointerCapture(ev.pointerId)) canvas.releasePointerCapture(ev.pointerId);
      canvas.style.cursor = canOrbit() ? 'grab' : 'default';
      if (moved) return;
      const [x, y] = local(ev);
      const i = hit(x, y);
      pinned = i === pinned ? -1 : i;
      if (ev.pointerType !== 'mouse') hovered = -1;
      refreshActive();
      if (i >= 0) click(i);
    };
    const onCancel = () => { drag = null; };
    const onLeave = () => { if (!drag) { hovered = -1; refreshActive(); } };
    const onDbl = () => { yawGoal = 0; elevGoal = 0; kick(); };
    const onKey = (ev: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Escape', 'Enter', ' '].includes(ev.key) || !n) return;
      ev.preventDefault();
      if (ev.key === 'Escape') { pinned = -1; hovered = -1; refreshActive(); return; }
      let i = pinned >= 0 ? pinned : activeIdx >= 0 ? activeIdx : n - 1;
      if (ev.key === 'Enter' || ev.key === ' ') return click(i);
      // cells เรียงวันต่อวัน: ±1 = วันถัดไป/ก่อน · ±7 = สัปดาห์ถัดไป/ก่อน
      if (pinned >= 0 || activeIdx >= 0) {
        if (ev.key === 'ArrowLeft') i -= 7;
        if (ev.key === 'ArrowRight') i += 7;
        if (ev.key === 'ArrowUp') i -= 1;
        if (ev.key === 'ArrowDown') i += 1;
        if (ev.key === 'Home') i = 0;
        if (ev.key === 'End') i = n - 1;
      }
      pinned = Math.max(0, Math.min(n - 1, i));
      hovered = -1;
      refreshActive();
      cfg.current.setAnnounce(cfg.current.describe(pinned));
    };
    const onBlur = () => { pinned = -1; refreshActive(); };

    const setTarget = () => {
      const goal = cfg.current.target;
      if (!entered || goal === target) return;
      target = goal;
      if (goal === 0) { yawGoal = 0; elevGoal = 0; }
      canvas.style.cursor = canOrbit() ? 'grab' : 'default';
      kick();
    };

    load();
    retheme();
    relayout();

    // ครั้งแรกที่เลื่อนมาเห็น ค่อยยกจากแบนขึ้นเป็น 3 มิติ
    const enter = () => {
      if (entered) return;
      entered = true;
      if (reduced) t = cfg.current.target;
      setTarget();
      draw();
    };
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { enter(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(stage);
    const ro = new ResizeObserver(() => { if (Math.round(stage.clientWidth) !== W) relayout(); });
    ro.observe(stage);
    // ธีม/สี CI เปลี่ยน: data-theme บน <html> หรือ <style> ของ CI ใน <head>
    const mo = new MutationObserver(retheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    mo.observe(document.head, { childList: true, subtree: true, characterData: true });
    const onReduce = () => { reduced = reduceMq.matches; kick(); };
    reduceMq.addEventListener('change', onReduce);

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onCancel);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('dblclick', onDbl);
    canvas.addEventListener('keydown', onKey);
    canvas.addEventListener('blur', onBlur);

    engine.current = {
      kick: () => { setTarget(); kick(); },
      load: () => { load(); retheme(); relayout(); },
      tipWidth: (w) => { tipW = w; draw(); },
    };
    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      reduceMq.removeEventListener('change', onReduce);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onCancel);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('dblclick', onDbl);
      canvas.removeEventListener('keydown', onKey);
      canvas.removeEventListener('blur', onBlur);
      engine.current = null;
    };
    // ลูปอ่านค่าอื่นทั้งหมดผ่าน cfg — สร้างครั้งเดียวต่อ mount (weekStart เปลี่ยนป้ายวัน จึงสร้างใหม่)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStart]);

  React.useEffect(() => { engine.current?.kick(); }, [view, legend]);
  React.useEffect(() => { engine.current?.load(); }, [model, heightScale, lang]);
  // ความกว้าง tooltip ใช้กันไม่ให้ล้นกรอบ — วัดใหม่เมื่อข้อความเปลี่ยน
  React.useLayoutEffect(() => {
    if (tipRef.current && active >= 0) engine.current?.tipWidth(tipRef.current.offsetWidth);
  }, [active, model, lang]);

  const { stats } = model;
  const is3d = view === '3d';
  const range = (a: string | null, b: string | null) => (a && b ? (a === b ? fmtDate(a, lang) : `${fmtDate(a, lang)} – ${fmtDate(b, lang)}`) : '—');
  const statRows = [
    { label: t('chart.sky_total'), value: valueFormat(stats.total), unit: valueLabel, sub: range(model.from, model.to) },
    { label: t('chart.sky_busiest'), value: valueFormat(stats.busiest?.value ?? 0), unit: valueLabel, sub: fmtDate(stats.busiest?.date, lang) },
    { label: t('chart.sky_longest'), value: String(stats.longest.length), unit: t('chart.sky_days'), sub: range(stats.longest.start, stats.longest.end) },
    { label: t('chart.sky_current'), value: String(stats.current.length), unit: t('chart.sky_days'), sub: range(stats.current.start, stats.current.end) },
  ];
  const tipCell = active >= 0 ? model.cells[active] : undefined;
  if (!model.cells.length) return null;

  return (
    <div className={cn('relative', className)}>
      {showToggle && (
        <div className="mb-3 flex justify-end">
          <SegmentedControl<View>
            size="sm" label={t('chart.sky_view')} value={view} onChange={setView}
            options={[{ value: 'flat', label: t('chart.sky_flat'), icon: <LayoutGrid size={14} /> }, { value: '3d', label: t('chart.sky_3d'), icon: <Box size={14} /> }]}
          />
        </div>
      )}

      <div className="relative">
        <div ref={stageRef} className="relative w-full overflow-hidden rounded-lg has-focus-visible:ring-2 has-focus-visible:ring-brand-500/50" style={{ height: 150 }}>
          <canvas
            ref={canvasRef} tabIndex={0} role="img"
            aria-label={t('chart.sky_summary', { label: label ?? '', total: `${valueFormat(stats.total)}${unit}`, from: fmtDate(model.from, lang), to: fmtDate(model.to, lang) })}
            className="absolute left-0 top-0 block outline-hidden"
            style={{ touchAction: is3d && orbit ? 'pan-y' : 'auto' }}
          />
        </div>
        <div ref={tipRef} aria-hidden className={cn('pointer-events-none absolute left-0 top-0 z-10 transition-opacity duration-150 motion-reduce:transition-none', tipCell ? 'opacity-100' : 'opacity-0')}>
          {tipCell && (
            <TooltipCard
              title={fmtDate(tipCell.date, lang)} className="min-w-28 whitespace-nowrap"
              rows={[{ key: 'v', label: tipCell.category ?? valueLabel ?? '', value: valueFormat(tipCell.value), color: tipCell.tone >= 5 ? seriesColor(tipCell.tone - 5) : heatLevelColor(tipCell.level) }]}
            />
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-ink-mute">
        <span>{is3d && orbit ? t('chart.sky_hint_3d') : t('chart.sky_hint')}</span>
        {categories?.length ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1" onMouseLeave={() => setLegend(-1)}>
            {categories.map((c, i) => {
              const tone = 5 + categorySlot(categories, i);
              return (
                <button
                  key={c.key} type="button" aria-pressed={legend === tone}
                  onMouseEnter={() => setLegend(tone)} onFocus={() => setLegend(tone)} onBlur={() => setLegend(-1)} onClick={() => setLegend((x) => (x === tone ? -1 : tone))}
                  className="group flex items-center gap-1.5 rounded-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ink/60"
                >
                  <span aria-hidden className="size-3 rounded-[3px] transition-transform group-hover:scale-125 motion-reduce:transition-none" style={{ background: seriesColor(tone - 5) }} />
                  {c.label}
                </button>
              );
            })}
          </div>
        ) : (
        <div className="flex items-center gap-1.5" onMouseLeave={() => setLegend(-1)}>
          <span>{t('chart.less')}</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <button
              key={l} type="button" aria-label={t('chart.sky_level', { n: l })} aria-pressed={legend === l}
              onMouseEnter={() => setLegend(l)} onFocus={() => setLegend(l)} onBlur={() => setLegend(-1)} onClick={() => setLegend((x) => (x === l ? -1 : l))}
              className="size-3 rounded-[3px] outline-hidden transition-transform hover:scale-125 focus-visible:ring-2 focus-visible:ring-ink/60 motion-reduce:transition-none"
              style={{ background: heatLevelColor(l) }}
            />
          ))}
          <span>{t('chart.more')}</span>
        </div>
        )}
      </div>

      {showStats && (
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-ink/[0.07] pt-4 md:grid-cols-4">
          {statRows.map((s) => (
            <div key={s.label} className="min-w-0">
              <dt className="text-xs text-ink-mute">{s.label}</dt>
              <dd className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-semibold tabular-nums leading-none text-brand-link">{s.value}</span>
                {s.unit && <span className="text-sm text-ink-soft">{s.unit}</span>}
              </dd>
              <dd className="mt-0.5 truncate text-xs text-ink-mute">{s.sub}</dd>
            </div>
          ))}
        </dl>
      )}

      <p aria-live="polite" className="sr-only">{announce}</p>
    </div>
  );
}
