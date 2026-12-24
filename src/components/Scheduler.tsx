'use client';

import * as React from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLang, useT } from '@/lib/i18n/client';
import { Avatar } from '@/components/Avatar';
import { Popover } from '@/components/Popover';
import { MONTHS_SHORT, displayYear, todayYmd, toYmd } from '@/lib/calendar';
import {
  DAY_NAMES, blockedRanges, bookedMinutes, clamp, daySegments, durationLabel, freeRanges, joinDateTime, layoutLanes, overlap, parseDateTime, snap, tapRange,
  timeRangeLabel, weekDays, weekdayOf, ymdParts,
  type Blocked, type Resource, type SchedEvent, type Segment,
} from '@/lib/schedule';

export type { Blocked, Resource, SchedEvent };

/** ค่าที่ส่งออกเมื่อย้าย/ย่อขยาย/สร้าง event — เวลาเป็น `YYYY-MM-DDTHH:mm` */
export type EventChange = { start: string; end: string; resourceId?: string };

type CommonProps = {
  events: SchedEvent[];
  /** ชั่วโมงแรก/สุดท้ายที่แสดง (ค่าตั้งต้น 7–21) */
  startHour?: number;
  endHour?: number;
  /** ช่วงนาทีที่ลาก/ปรับได้ (ค่าตั้งต้น 15) */
  step?: number;
  /** เวลาทำการ [เริ่ม, จบ] — นอกช่วงเป็นพื้นลายจาง · false = ไม่แสดง */
  businessHours?: [number, number] | false;
  /** กดที่ event (หรือ Enter ตอนโฟกัส) */
  onEventClick?: (ev: SchedEvent) => void;
  /** มีค่า = ลากย้าย/ลากขอบปรับเวลา/คีย์บอร์ดได้ · ฝั่งที่ใช้ต้องอัปเดต events เอง (ไม่อัปเดต = เด้งกลับที่เดิม) */
  onEventChange?: (ev: SchedEvent, next: EventChange) => void;
  /** มีค่า = กด/ลากบนช่องว่างเพื่อสร้าง (กดเฉยๆ ได้ช่วง 1 ชั่วโมง) */
  onCreate?: (slot: EventChange) => void;
  /** วาดเนื้อหาในกล่อง event เอง */
  renderEvent?: (ev: SchedEvent, info: { start: number; end: number; compact: boolean }) => React.ReactNode;
  /**
   * ช่วงที่สร้างไม่ได้ (ห้องปิด วันหยุด ลา) — วาดเป็นพื้นลายทแยง (+ `label`) กดหรือลากทับแล้วไม่เรียก `onCreate`
   * ระวัง: ยังย้าย/ปรับ event เข้าช่วงนี้ได้ ตรวจใน `onEventChange` เอง
   */
  blocked?: Blocked[];
  /** ช่วงที่ผ่านไปแล้วเป็นช่วงปิด: true = ถึง "ตอนนี้" · 'slot' = ถึงต้นช่องปัจจุบัน (ช่องที่กำลังดำเนินอยู่ยังจองได้) */
  blockPast?: boolean | 'slot';
  /** true = event ที่จบไปแล้วจางลง */
  dimPast?: boolean;
  /** สีของเส้น/ป้าย "ตอนนี้" (สี CSS ใดก็ได้) · ค่าตั้งต้นสี danger */
  nowColor?: string;
  /** ResourceDay/ResourceTimeline: false = หัวคอลัมน์ไม่มี Avatar (ใช้แถบสีของทรัพยากรแทน) — เหมาะกับห้อง รถ เครื่องมือ */
  resourceAvatars?: boolean;
  /** เวลา "ตอนนี้" `YYYY-MM-DDTHH:mm` (เช่น เวลาจาก server / Asia/Bangkok) · ไม่ใส่ = นาฬิกาเครื่อง และเดินเองทุก 30 วินาที */
  now?: string;
  /** ความยาว (นาที) ของช่วงที่สร้างเมื่อกดเฉยๆ หรือกด Enter บนช่อง (ค่าตั้งต้น 60) */
  createDuration?: number;
  /** true = เขียน "ว่าง 11:00–14:00" ในช่วงว่างที่ยาวพอ (ไม่นับช่วงปิดและนอกเวลาทำการ) */
  freeLabels?: boolean;
  /** ช่วงว่างที่สั้นกว่านี้ (นาที) ไม่แสดงป้าย (ค่าตั้งต้น 60) */
  freeMin?: number;
  /** วาดเนื้อหาช่วงว่างเอง (ใช้แทนข้อความตั้งต้นของ `freeLabels`) */
  renderFree?: (r: { start: number; end: number; resourceId?: string; ymd: string }) => React.ReactNode;
  /** ปรับหัวคอลัมน์: รับหัวตั้งต้น (`node`) คืนอันที่จะวาง — ใช้ติดป้ายวันหยุด/ห้องปิด หรือเปลี่ยนทั้งหัว */
  renderHeader?: (info: { resourceId?: string; ymd: string; node: React.ReactNode }) => React.ReactNode;
  /** ความสูงของกรอบ (เลื่อนในกรอบ) · ค่าตั้งต้น 640 */
  height?: number | string;
  className?: string;
  /** ชื่อสำหรับ screen reader */
  label?: string;
};

type Group = { key: string; name: string; ymd: string; resourceId?: string; header: React.ReactNode; today?: boolean; weekend?: boolean; tone?: number };

/** สีของ resource ที่ไม่ได้กำหนด tone: คำนวณจาก id (คงที่ทุกครั้ง) */
const hashTone = (id?: string) => (id ? [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 8 : 0);
const tone = (n: number | undefined) => `rgb(var(--chart-${((n ?? 0) % 8 + 8) % 8 + 1}))`;
const colorMix = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, rgb(var(--surface)))`;

/** เวลาปัจจุบัน (อัปเดตทุก 30 วินาที) — null ก่อน mount (กัน hydration ไม่ตรง) · `override` = เวลาที่ส่งมาเอง (ไม่เดินเอง) */
function useNow(override?: string) {
  const [now, setNow] = React.useState<{ ymd: string; min: number } | null>(null);
  React.useEffect(() => {
    const given = override ? parseDateTime(override) : null;
    if (given) { setNow(given); return; }
    const tick = () => { const d = new Date(); setNow({ ymd: toYmd(todayYmd(d)), min: d.getHours() * 60 + d.getMinutes() }); };
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [override]);
  return now;
}

type Drag =
  | { kind: 'move' | 'resize'; ev: SchedEvent; seg: Segment; gi: number; downT: number; x: number; y: number; moved: boolean }
  | { kind: 'create'; gi: number; downT: number; x: number; y: number; moved: boolean };

/* ─────────────────────────── แกนกลาง ─────────────────────────── */

function TimeGrid({
  axis, groups, events, startHour = 7, endHour = 21, step = 15, businessHours = [9, 18], onEventClick, onEventChange, onCreate, renderEvent,
  blocked, blockPast, dimPast, nowColor = 'rgb(var(--danger-500))', now: nowProp, createDuration = 60, freeLabels, freeMin = 60, renderFree,
  height = 640, className, label, unit, groupMin, allowGroupMove, resourceTone, resourceColor, sideWidth,
}: CommonProps & {
  axis: 'y' | 'x'; groups: Group[]; unit: number; groupMin: number; allowGroupMove: boolean; resourceTone?: (id?: string) => number | undefined;
  resourceColor?: (id?: string) => string | undefined; sideWidth?: string;
}) {
  const t = useT();
  const { lang } = useLang();
  const reduce = useReducedMotion();
  const uid = React.useId();
  const now = useNow(nowProp);
  const from = startHour * 60;
  const to = endHour * 60;
  const span = to - from;
  const px = (min: number) => (min / 60) * unit;
  const editable = !!onEventChange;

  const scroller = React.useRef<HTMLDivElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<Drag | null>(null);
  const [preview, setPreview] = React.useState<{ id: string; gi: number; start: number; end: number } | null>(null);
  const [creating, setCreating] = React.useState<{ gi: number; start: number; end: number } | null>(null);
  const [hover, setHover] = React.useState<{ gi: number; t: number } | null>(null);
  const [live, setLive] = React.useState('');
  /** เคอร์เซอร์ช่องว่างสำหรับคีย์บอร์ด (โผล่เมื่อโฟกัสกรอบด้วย Tab) */
  const [cursor, setCursor] = React.useState<{ gi: number; t: number } | null>(null);
  const focusAfter = React.useRef<string | null>(null);
  // ความกว้างจริงของคอลัมน์ → คำนวณว่าวางกล่องเคียงกันได้กี่ช่องก่อนต้องรวบเป็น "+N"
  const [colW, setColW] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = body.current;
    if (!el || axis !== 'y') return;
    const ro = new ResizeObserver(() => setColW(el.getBoundingClientRect().width / Math.max(1, groups.length)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [axis, groups.length]);
  // อย่างน้อย 2 ช่องเคียงกัน (ช่องละ ≥ 56px เมื่อคอลัมน์กว้างพอ) · เกินนั้นรวบเป็น "+N"
  // timeline: ความสูงกรอบ → ทรัพยากรน้อยแถวยืดเต็มจอ (ไม่เหลือที่ว่างด้านล่าง)
  const [viewH, setViewH] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || axis !== 'x') return;
    const ro = new ResizeObserver(() => setViewH(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [axis]);
  const MIN_LANE = 56;
  const maxLanes = axis === 'y' && colW ? Math.max(2, Math.floor((colW - 6) / MIN_LANE)) : Infinity;

  // event ที่กำลังลาก ใช้เวลาของตัวอย่างแทน → event อื่นจัดช่องใหม่ตามแบบสดๆ
  const effective = React.useMemo(() => {
    if (!preview) return events;
    const g = groups[preview.gi];
    return events.map((e) => (e.id === preview.id
      ? { ...e, start: joinDateTime(g.ymd, preview.start), end: joinDateTime(g.ymd, preview.end), resourceId: g.resourceId ?? e.resourceId }
      : e));
  }, [events, preview, groups]);

  const minDur = axis === 'y' ? (24 / unit) * 60 : (56 / unit) * 60;
  const laid = React.useMemo(() => groups.map((g) => {
    const list = g.resourceId ? effective.filter((e) => e.resourceId === g.resourceId) : effective;
    return layoutLanes(daySegments(list, g.ymd, from, to), minDur);
  }), [effective, groups, from, to, minDur]);

  const blockedBy = React.useMemo(
    () => groups.map((g) => blockedRanges(blocked, g.ymd, g.resourceId, from, to,
      blockPast && now ? (blockPast === 'slot' ? { ymd: now.ymd, min: snap(now.min, step, 'floor') } : now) : null)),
    [blocked, blockPast, now, groups, from, to, step],
  );
  /** สีของ event: `color` > `tone` > สีของ resource > สีคำนวณจาก id */
  const colorOf = (ev: SchedEvent) => ev.color
    ?? (ev.tone != null ? tone(ev.tone) : resourceColor?.(ev.resourceId) ?? tone(resourceTone?.(ev.resourceId) ?? (ev.resourceId ? hashTone(ev.resourceId) : 0)));

  // แถวของ timeline สูงตามจำนวนช่องที่ทับกัน
  const LANE = 46;
  const rowMin = viewH ? clamp(Math.floor((viewH - 46) / Math.max(1, groups.length)), 68, 140) : 68;
  const rowH = laid.map((l) => Math.max(rowMin, Math.max(1, ...l.map((x) => x.lanes)) * LANE + 14));
  /** ความสูงต่อชั้นของแถว (แถวยืดแล้วกล่องสูงตาม · ไม่เกิน 64px) */
  const laneH = (gi: number) => Math.min(64, (rowH[gi] - 14) / Math.max(1, ...laid[gi].map((x) => x.lanes)));
  /** ระยะบนให้ชั้นของ event อยู่กึ่งกลางแถว */
  const rowPad = (gi: number) => Math.max(7, (rowH[gi] - Math.max(1, ...laid[gi].map((x) => x.lanes)) * laneH(gi)) / 2 + 3);
  const rowTop = rowH.reduce<number[]>((acc, _h, i) => { acc.push(i ? acc[i - 1] + rowH[i - 1] : 0); return acc; }, []);

  // เปิดมาเลื่อนไปที่ "ตอนนี้" (ถ้าอยู่ในช่วง) ไม่งั้นต้นเวลาทำการ
  const scrolled = React.useRef(false);
  React.useEffect(() => {
    const s = scroller.current;
    if (!s || scrolled.current || !now) return;
    scrolled.current = true;
    const inView = groups.some((g) => g.ymd === now.ymd) && now.min >= from && now.min <= to;
    const target = inView ? now.min : businessHours ? businessHours[0] * 60 : from;
    const pos = px(target - from);
    if (axis === 'y') s.scrollTop = Math.max(0, pos - s.clientHeight / 3);
    else s.scrollLeft = Math.max(0, pos - s.clientWidth / 3);
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (!focusAfter.current) return;
    const el = body.current?.querySelector<HTMLElement>(`[data-ev="${CSS.escape(focusAfter.current)}"]`);
    if (el) { el.focus({ preventScroll: false }); focusAfter.current = null; }
  });

  /** ตำแหน่งเมาส์ → (กลุ่ม, นาทีของวัน) */
  function locate(e: { clientX: number; clientY: number }) {
    const r = body.current!.getBoundingClientRect();
    if (axis === 'y') {
      return { gi: clamp(Math.floor(((e.clientX - r.left) / r.width) * groups.length), 0, groups.length - 1), t: from + ((e.clientY - r.top) / unit) * 60 };
    }
    const y = e.clientY - r.top;
    let gi = rowTop.findIndex((top, i) => y >= top && y < top + rowH[i]);
    if (gi < 0) gi = y < 0 ? 0 : groups.length - 1;
    return { gi, t: from + ((e.clientX - r.left) / unit) * 60 };
  }

  function autoScroll(e: { clientX: number; clientY: number }) {
    const s = scroller.current;
    if (!s) return;
    const r = s.getBoundingClientRect();
    const edge = 44;
    if (e.clientY > r.bottom - edge) s.scrollTop += 14; else if (e.clientY < r.top + edge + (axis === 'y' ? 56 : 44)) s.scrollTop -= 14;
    if (e.clientX > r.right - edge) s.scrollLeft += 14; else if (e.clientX < r.left + edge + (axis === 'x' ? 180 : 56)) s.scrollLeft -= 14;
  }

  function startEventDrag(e: React.PointerEvent, kind: 'move' | 'resize', seg: Segment, gi: number) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const draggable = editable && !seg.event.locked && !seg.clippedStart && !seg.clippedEnd;
    drag.current = { kind: draggable ? kind : 'move', ev: seg.event, seg, gi, downT: locate(e).t, x: e.clientX, y: e.clientY, moved: false };
    if (!draggable) (drag.current as { locked?: boolean }).locked = true;
    body.current?.setPointerCapture(e.pointerId);
    setHover(null);
  }

  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0 || !onCreate) return;
    const { gi, t: tt } = locate(e);
    if (blockedBy[gi].some((b) => tt >= b.start && tt < b.end)) return; // จุดเริ่มอยู่ในช่วงปิด = ไม่สร้าง
    drag.current = { kind: 'create', gi, downT: tt, x: e.clientX, y: e.clientY, moved: false };
    body.current?.setPointerCapture(e.pointerId);
    setHover(null);
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) {
      // ช่องที่เมาส์ชี้ (บอกว่ากดตรงนี้แล้วจะสร้างเวลาอะไร) — เฉพาะเมาส์ และไม่ได้ชี้อยู่บน event
      if (onCreate && e.pointerType === 'mouse') {
        if ((e.target as HTMLElement).closest('[data-ev]')) setHover(null);
        else {
          const { gi, t: tt } = locate(e);
          const h = clamp(snap(tt, step, 'floor'), from, to - step);
          setHover(blockedBy[gi].some((b) => overlap(h, h + step, b.start, b.end)) ? null : { gi, t: h });
        }
      }
      return;
    }
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    d.moved = true;
    if ((d as { locked?: boolean }).locked) return;
    autoScroll(e);
    const { gi, t: tt } = locate(e);
    if (d.kind === 'create') {
      const lo = Math.min(d.downT, tt);
      const hi = Math.max(d.downT, tt);
      const st = clamp(snap(lo, step, 'floor'), from, to - step);
      setCreating({ gi: d.gi, start: st, end: clamp(snap(hi, step, 'ceil'), st + step, to) });
      return;
    }
    const dur = d.seg.end - d.seg.start;
    if (d.kind === 'move') {
      const st = clamp(d.seg.start + snap(tt - d.downT, step), from, to - dur);
      setPreview({ id: d.ev.id, gi: allowGroupMove ? gi : d.gi, start: st, end: st + dur });
    } else {
      setPreview({ id: d.ev.id, gi: d.gi, start: d.seg.start, end: clamp(snap(tt, step), d.seg.start + step, to) });
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.kind === 'create') {
      const g = groups[d.gi];
      if (!d.moved) {
        const r = tapRange(d.downT, { step, from, to, duration: createDuration, blocked: blockedBy[d.gi] });
        if (r) onCreate?.({ start: joinDateTime(g.ymd, r.start), end: joinDateTime(g.ymd, r.end), resourceId: g.resourceId });
      } else if (creating) {
        if (!blockedBy[d.gi].some((b) => overlap(creating.start, creating.end, b.start, b.end))) onCreate?.({ start: joinDateTime(g.ymd, creating.start), end: joinDateTime(g.ymd, creating.end), resourceId: g.resourceId });
      }
      setCreating(null);
      return;
    }
    if (!d.moved) { setPreview(null); onEventClick?.(d.ev); return; }
    const p = preview;
    if (p && (p.start !== d.seg.start || p.end !== d.seg.end || p.gi !== d.gi)) {
      const g = groups[p.gi];
      onEventChange?.(d.ev, { start: joinDateTime(g.ymd, p.start), end: joinDateTime(g.ymd, p.end), resourceId: g.resourceId ?? d.ev.resourceId });
      setLive(t('sched.moved', { when: timeRangeLabel(p.start, p.end) }));
    }
    setPreview(null);
    void e;
  }

  /** คีย์บอร์ดบนช่องว่าง: Tab เข้ากรอบ → ลูกศรเลือกช่อง/คอลัมน์ · Enter หรือ Space สร้าง (ช่วงปิดสร้างไม่ได้ และประกาศว่าจองไม่ได้) */
  function announceSlot(gi: number, tt: number) {
    const isBlocked = blockedBy[gi].some((b) => overlap(tt, tt + step, b.start, b.end));
    setLive(`${t('sched.slotAt', { name: groups[gi].name, when: timeRangeLabel(tt, tt + step) })}${isBlocked ? `, ${t('sched.blocked')}` : ''}`);
  }
  function reveal(gi: number, tt: number) {
    const s = scroller.current;
    if (!s) return;
    if (axis === 'y') {
      const y = px(tt - from) + 56;
      if (y - s.scrollTop > s.clientHeight - 24) s.scrollTop = y - s.clientHeight + 24; else if (y - 56 < s.scrollTop + 8) s.scrollTop = Math.max(0, y - 80);
    } else {
      const x = px(tt - from);
      if (x - s.scrollLeft > s.clientWidth - 24) s.scrollLeft = x - s.clientWidth + 24; else if (x < s.scrollLeft + 8) s.scrollLeft = Math.max(0, x - 80);
    }
    void gi;
  }
  /** เคอร์เซอร์เริ่มต้น: ช่วง "ตอนนี้" ถ้าอยู่ในตาราง ไม่งั้นต้นเวลาทำการของคอลัมน์แรก */
  function initCursor() {
    const startAt = now && groups.some((g) => g.ymd === now.ymd) && now.min >= from && now.min < to ? now.min : businessHours ? businessHours[0] * 60 : from;
    const c = { gi: Math.max(0, groups.findIndex((g) => g.ymd === now?.ymd)), t: clamp(snap(startAt, step, 'floor'), from, to - step) };
    setCursor(c);
    announceSlot(c.gi, c.t);
    return c;
  }
  function onBodyFocus(e: React.FocusEvent) {
    if (e.target !== e.currentTarget || !onCreate) return;
    let focusVisible = true;
    try { focusVisible = e.currentTarget.matches(':focus-visible'); } catch { /* เบราว์เซอร์เก่า */ }
    if (focusVisible) initCursor(); // โฟกัสด้วยเมาส์ไม่โชว์เคอร์เซอร์ · กดลูกศรเมื่อไรค่อยโผล่
  }
  function onBodyKey(e: React.KeyboardEvent) {
    if (e.target !== e.currentTarget || !onCreate) return;
    if (!cursor) {
      if (e.key.startsWith('Arrow') || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); initCursor(); }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const r = tapRange(cursor.t, { step, from, to, duration: createDuration, blocked: blockedBy[cursor.gi] });
      if (!r) { setLive(t('sched.blocked')); return; }
      const g = groups[cursor.gi];
      onCreate({ start: joinDateTime(g.ymd, r.start), end: joinDateTime(g.ymd, r.end), resourceId: g.resourceId });
      return;
    }
    const along = axis === 'y' ? { back: 'ArrowUp', fwd: 'ArrowDown' } : { back: 'ArrowLeft', fwd: 'ArrowRight' };
    const across = axis === 'y' ? { back: 'ArrowLeft', fwd: 'ArrowRight' } : { back: 'ArrowUp', fwd: 'ArrowDown' };
    let { gi, t: tt } = cursor;
    if (e.key === along.back) tt = clamp(tt - step, from, to - step);
    else if (e.key === along.fwd) tt = clamp(tt + step, from, to - step);
    else if (e.key === across.back) gi = clamp(gi - 1, 0, groups.length - 1);
    else if (e.key === across.fwd) gi = clamp(gi + 1, 0, groups.length - 1);
    else if (e.key === 'Home') tt = from;
    else if (e.key === 'End') tt = to - step;
    else return;
    e.preventDefault();
    setCursor({ gi, t: tt });
    reveal(gi, tt);
    announceSlot(gi, tt);
  }

  /** คีย์บอร์ด: ลูกศรตามแกนเวลา = เลื่อนเวลา · Shift = ปรับความยาว · ลูกศรขวาง = ย้ายวัน/ทรัพยากร · Enter = เปิด */
  function onEventKey(e: React.KeyboardEvent, seg: Segment, gi: number) {
    if (!editable || seg.event.locked || seg.clippedStart || seg.clippedEnd) return;
    const along = axis === 'y' ? { back: 'ArrowUp', fwd: 'ArrowDown' } : { back: 'ArrowLeft', fwd: 'ArrowRight' };
    const across = axis === 'y' ? { back: 'ArrowLeft', fwd: 'ArrowRight' } : { back: 'ArrowUp', fwd: 'ArrowDown' };
    let s = seg.start, en = seg.end, g = gi;
    if (e.key === along.back || e.key === along.fwd) {
      const dir = e.key === along.fwd ? 1 : -1;
      if (e.shiftKey) en = clamp(en + dir * step, s + step, to);
      else { const dur = en - s; s = clamp(s + dir * step, from, to - dur); en = s + dur; }
    } else if ((e.key === across.back || e.key === across.fwd) && allowGroupMove) {
      g = clamp(gi + (e.key === across.fwd ? 1 : -1), 0, groups.length - 1);
    } else return;
    e.preventDefault();
    if (s === seg.start && en === seg.end && g === gi) return;
    const grp = groups[g];
    focusAfter.current = seg.event.id;
    onEventChange!(seg.event, { start: joinDateTime(grp.ymd, s), end: joinDateTime(grp.ymd, en), resourceId: grp.resourceId ?? seg.event.resourceId });
    setLive(t('sched.moved', { when: `${timeRangeLabel(s, en)}` }));
  }

  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const nowIn = now && now.min >= from && now.min <= to ? now : null;
  const hintId = `${uid}-hint`;

  /* ── พื้นของแต่ละกลุ่ม: เส้นชั่วโมง/ครึ่งชั่วโมง · นอกเวลาทำการ · วันนี้ · เสาร์อาทิตย์ ── */
  const lines = axis === 'y'
    ? { backgroundImage: 'linear-gradient(to bottom, rgb(var(--ink) / .075) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--ink) / .035) 1px, transparent 1px)', backgroundSize: `100% ${unit}px, 100% ${unit / 2}px` }
    : { backgroundImage: 'linear-gradient(to right, rgb(var(--ink) / .075) 1px, transparent 1px), linear-gradient(to right, rgb(var(--ink) / .035) 1px, transparent 1px)', backgroundSize: `${unit}px 100%, ${unit / 2}px 100%` };
  const offHours = businessHours ? [[from, Math.max(from, businessHours[0] * 60)], [Math.min(to, businessHours[1] * 60), to]].filter(([a, b]) => b > a) : [];
  const hatch = 'repeating-linear-gradient(135deg, rgb(var(--ink) / .028) 0 6px, transparent 6px 12px)';
  const hatchStrong = 'repeating-linear-gradient(135deg, rgb(var(--ink) / .07) 0 6px, transparent 6px 12px)';

  const renderGroupBg = (g: Group, gi: number) => (
    <>
      {g.today && <div className="absolute inset-0 bg-brand-50/60" />}
      {g.weekend && !g.today && <div className="absolute inset-0" style={{ backgroundImage: hatch }} />}
      {offHours.map(([a, b]) => (
        <div key={a} className="absolute bg-ink/2.5" style={axis === 'y' ? { left: 0, right: 0, top: px(a - from), height: px(b - a) } : { top: 0, bottom: 0, left: px(a - from), width: px(b - a) }} />
      ))}
      {blockedBy[gi].map((b, i) => (
        <div key={`blocked-${i}`} aria-hidden data-blocked className="pointer-events-none absolute overflow-hidden bg-ink/4"
          style={{ ...(axis === 'y' ? { left: 0, right: 0, top: px(b.start - from), height: px(b.end - b.start) } : { top: 0, bottom: 0, left: px(b.start - from), width: px(b.end - b.start) }), backgroundImage: hatchStrong }}>
          {b.label && <span className="block truncate px-1.5 pt-0.5 text-[11px] font-medium text-ink-mute">{b.label}</span>}
        </div>
      ))}
      {(freeLabels || renderFree) && freeRanges(
        [...laid[gi].map((x) => ({ start: x.start, end: x.end })), ...blockedBy[gi], ...offHours.map(([a, b]) => ({ start: a, end: b }))], from, to, freeMin,
      ).map((r) => (
        <div key={`free-${r.start}`} data-free className="pointer-events-none absolute overflow-hidden"
          style={axis === 'y' ? { left: 0, right: 0, top: px(r.start - from), height: px(r.end - r.start) } : { top: 0, bottom: 0, left: px(r.start - from), width: px(r.end - r.start) }}>
          {renderFree
            ? renderFree({ start: r.start, end: r.end, resourceId: g.resourceId, ymd: g.ymd })
            : <span className="block truncate px-1.5 pt-1 text-[11px] tabular-nums text-ink-mute">{t('sched.free', { when: timeRangeLabel(r.start, r.end) })}</span>}
        </div>
      ))}
      {cursor && cursor.gi === gi && (
        <div aria-hidden data-slot-cursor className="pointer-events-none absolute z-2 flex items-start rounded-lg border-2 border-brand-500 bg-brand-50/70 px-1.5 text-[11px] font-semibold text-brand-link"
          style={axis === 'y' ? { left: 3, right: 3, top: px(cursor.t - from), height: px(step) } : { top: 4, bottom: 4, left: px(cursor.t - from), width: Math.max(px(step), 44) }}>
          + {timeRangeLabel(cursor.t, cursor.t + step).split('–')[0]}
        </div>
      )}
      {hover && hover.gi === gi && !creating && !preview && (
        <div className="pointer-events-none absolute z-1 flex items-start rounded-lg border border-dashed border-brand-500/50 bg-brand-50/70 px-1.5 text-[11px] font-semibold text-brand-link"
          style={axis === 'y' ? { left: 3, right: 3, top: px(hover.t - from), height: px(step) } : { top: 4, bottom: 4, left: px(hover.t - from), width: Math.max(px(step), 44) }}>
          + {timeRangeLabel(hover.t, hover.t + step).split('–')[0]}
        </div>
      )}
      {creating && creating.gi === gi && (
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
          className="pointer-events-none absolute z-20 overflow-hidden rounded-xl border-2 border-dashed border-brand-500 bg-linear-to-br from-brand-100/90 to-brand-50/90 px-2 py-1 shadow-glow"
          style={axis === 'y' ? { left: 3, right: 3, top: px(creating.start - from), height: px(creating.end - creating.start) } : { top: 6, bottom: 6, left: px(creating.start - from), width: px(creating.end - creating.start) }}
        >
          <p className="text-[12px] font-bold text-brand-link">{t('sched.new')}</p>
          <p className="text-[11px] tabular-nums text-ink-soft">{timeRangeLabel(creating.start, creating.end)} · {durationLabel(creating.end - creating.start, lang)}</p>
        </motion.div>
      )}
    </>
  );

  /**
   * กลุ่มที่ทับกันเกินจำนวนช่องที่คอลัมน์รับได้: แสดง (maxLanes − 1) ช่องแรก
   * ช่องสุดท้ายเป็นปุ่ม "+N" (กดแล้วเห็นรายการที่เหลือ) — ไม่บีบจนอ่านไม่ออกและไม่วางซ้อนทับกัน
   */
  function visible(gi: number) {
    const shown: (Segment & { lane: number; lanes: number; span: number })[] = [];
    const hidden: Segment[] = [];
    for (const seg of laid[gi]) {
      const isDrag = preview?.id === seg.event.id;
      if (seg.lanes <= maxLanes) { shown.push(seg); continue; }
      const keep = maxLanes - 1;
      if (seg.lane < keep || isDrag) shown.push({ ...seg, lane: Math.min(seg.lane, keep), lanes: maxLanes, span: Math.max(1, Math.min(seg.span, keep - Math.min(seg.lane, keep))) });
      else hidden.push(seg);
    }
    // รวมช่วงที่ซ่อนซึ่งทับกันเป็นปุ่มเดียว
    const more: { start: number; end: number; items: Segment[]; lanes: number }[] = [];
    for (const h of [...hidden].sort((x, y) => x.start - y.start)) {
      const last = more[more.length - 1];
      // ปุ่มสูงขั้นต่ำ 26px → ช่วงที่ห่างกันน้อยกว่านั้นบนจอรวมเป็นปุ่มเดียว (ไม่ซ้อนกัน)
      if (last && px(h.start - Math.max(last.end, last.start + (26 / unit) * 60)) < 2) { last.end = Math.max(last.end, h.end); last.items.push(h); } else more.push({ start: h.start, end: h.end, items: [h], lanes: maxLanes });
    }
    return { shown, more };
  }

  const renderMore = (gi: number, more: ReturnType<typeof visible>['more']) => more.map((m) => (
    <div key={`more-${m.start}`} className="absolute z-15" style={{ top: px(m.start - from) + 1, height: Math.max(26, px(m.end - m.start) - 2), left: `calc(${((m.lanes - 1) / m.lanes) * 100}% + 2px)`, width: `calc(${100 / m.lanes}% - 5px)` }}
      onPointerDown={(e) => e.stopPropagation()}>
      <Popover
        side="right" align="start" label={t('sched.events', { n: m.items.length })}
        trigger={
          <button type="button" className="flex size-full flex-col items-center justify-start gap-0.5 rounded-xl border border-dashed border-ink/20 bg-surface/80 pt-1.5 text-[12px] font-bold text-ink-soft backdrop-blur-sm transition hover:border-brand-500/60 hover:bg-brand-50 hover:text-brand-link">
            +{m.items.length}
            <span className="flex gap-0.5">{m.items.slice(0, 3).map((it) => <span key={it.event.id} className="size-1.5 rounded-full" style={{ background: colorOf(it.event) }} />)}</span>
          </button>
        }
      >
        {(close) => (
          <ul className="w-60 space-y-1 p-1.5">
            {m.items.map((it) => {
              const tc = colorOf(it.event);
              return (
                <li key={it.event.id}>
                  <button type="button" onClick={() => { close(); onEventClick?.(it.event); }} className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-ink/5">
                    <span className="mt-1 h-8 w-1 shrink-0 rounded-full" style={{ background: tc }} />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold">{it.event.title}</span>
                      <span className="block text-[11px] tabular-nums text-ink-mute">{timeRangeLabel(it.start, it.end)}{it.event.description ? ` · ${it.event.description}` : ''}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Popover>
    </div>
  ));

  /* ── กล่อง event ── */
  const renderEvents = (gi: number) => visible(gi).shown.map((seg, i) => {
    const ev = seg.event;
    const tc = colorOf(ev);
    const dragging = preview?.id === ev.id;
    const draggable = editable && !ev.locked && !seg.clippedStart && !seg.clippedEnd;
    const len = seg.end - seg.start;
    const pos = axis === 'y'
      ? { top: px(seg.start - from) + 1, height: Math.max(22, px(len) - 2), left: `calc(${(seg.lane / seg.lanes) * 100}% + 2px)`, width: `calc(${(seg.span / seg.lanes) * 100}% - 5px)`, zIndex: dragging ? 30 : 10 }
      : { left: px(seg.start - from) + 1, width: Math.max(56, px(len) - 3), top: rowPad(gi) + seg.lane * laneH(gi), height: seg.span * laneH(gi) - 6, zIndex: dragging ? 30 : 10 };
    const compact = axis === 'y' ? (pos.height as number) < 40 : false;
    // กล่องแคบ (< 96px): บรรทัดเดียวแสดงแค่ชื่อ (เวลาเต็มอยู่ใน aria-label และตอนกดดู)
    const narrow = axis === 'y' && colW > 0 && (colW * seg.span) / seg.lanes < 96;
    const timeTxt = timeRangeLabel(seg.start, seg.end);
    const past = dimPast && now && (seg.ymd < now.ymd || (seg.ymd === now.ymd && seg.end <= now.min));
    return (
      <motion.div
        key={ev.id}
        layoutId={`${uid}-${ev.id}`}
        initial={reduce ? false : { opacity: 0, scale: 0.9, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={reduce ? { duration: 0 } : { layout: { type: 'spring', stiffness: 520, damping: 38 }, default: { type: 'spring', stiffness: 380, damping: 28, delay: Math.min(i * 0.03, 0.3) } }}
        className={cn('absolute', past && 'opacity-55 saturate-[.6]')}
        style={pos}
        data-past={past || undefined}
      >
        <button
          type="button" data-ev={ev.id}
          aria-label={`${ev.title}, ${timeTxt}${ev.description ? `, ${ev.description}` : ''}${ev.locked ? `, ${t('sched.locked')}` : ''}`}
          aria-describedby={draggable ? hintId : undefined}
          onPointerDown={(e) => startEventDrag(e, 'move', seg, gi)}
          onClick={(e) => { if (e.detail === 0) onEventClick?.(ev); }}
          onKeyDown={(e) => onEventKey(e, seg, gi)}
          className={cn(
            'group/ev relative flex size-full flex-col overflow-hidden rounded-xl text-left text-ink outline-hidden transition-[box-shadow,transform] duration-200',
            axis === 'y' ? 'border-l-[3px] px-2 py-1' : 'border-l-[3px] px-2.5 py-1.5',
            seg.clippedStart && (axis === 'y' ? 'rounded-t-sm border-t-2 border-dashed' : 'rounded-l-sm'),
            seg.clippedEnd && (axis === 'y' ? 'rounded-b-sm' : 'rounded-r-sm'),
            draggable ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-pointer',
            draggable && 'touch-none', // ลากย้ายด้วยนิ้วได้เฉพาะ event ที่แก้ไขได้ · event อ่านอย่างเดียวและช่องว่างปล่อยให้เลื่อนหน้าจอ
            dragging ? 'scale-[1.02] shadow-[0_18px_40px_-14px_rgb(0_0_0/.45)]' : 'shadow-[0_1px_2px_rgb(0_0_0/.06)] hover:-translate-y-px hover:shadow-[0_10px_24px_-12px_rgb(0_0_0/.35)]',
            'focus-visible:[outline:2px_solid_var(--ev-c)] focus-visible:outline-offset-1',
          )}
          style={{ background: colorMix(tc, dragging ? 26 : 17), borderColor: tc, ['--ev-c' as string]: tc }}
        >
          {/* ประกายมันวาวด้านบน */}
          <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/35 to-transparent dark:from-white/5" />
          {renderEvent ? renderEvent(ev, { start: seg.start, end: seg.end, compact }) : compact ? (
            <span className="relative flex min-w-0 items-center gap-1.5 text-[11.5px] leading-tight">
              {!narrow && <span className="shrink-0 tabular-nums text-ink-soft">{timeTxt.split('–')[0]}</span>}
              <span className="truncate font-semibold">{ev.title}</span>
            </span>
          ) : (
            <span className="relative min-w-0">
              <span className="flex items-center gap-1 truncate text-[12.5px] font-semibold leading-snug">
                {ev.locked && <Lock size={11} className="shrink-0 opacity-60" />}<span className="truncate">{ev.title}</span>
              </span>
              <span className="block truncate text-[11px] tabular-nums leading-snug text-ink-soft">{timeTxt}</span>
              {ev.description && (axis === 'x' || (pos.height as number) > 62) && <span className="mt-0.5 block truncate text-[11px] leading-snug text-ink-mute">{ev.description}</span>}
            </span>
          )}
          {/* ที่จับปรับความยาว */}
          {draggable && (
            <span
              aria-hidden onPointerDown={(e) => startEventDrag(e, 'resize', seg, gi)}
              className={cn('absolute flex items-center justify-center opacity-0 transition-opacity group-hover/ev:opacity-100', axis === 'y' ? 'inset-x-0 bottom-0 h-2.5 cursor-ns-resize' : 'inset-y-0 right-0 w-2.5 cursor-ew-resize')}
            >
              <span className={cn('rounded-full bg-ink/30', axis === 'y' ? 'h-1 w-6' : 'h-6 w-1')} />
            </span>
          )}
        </button>
        {/* ป้ายเวลาตอนลาก */}
        <AnimatePresence>
          {dragging && (
            <motion.span
              initial={{ opacity: 0, y: 4, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
              className={cn('pointer-events-none absolute z-40 whitespace-nowrap rounded-pill bg-ink px-2.5 py-1 text-[11px] font-semibold tabular-nums text-paper shadow-lift', axis === 'y' ? '-top-8 left-1' : '-top-8 left-0')}
            >
              {timeTxt} · {durationLabel(len, lang)}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    );
  });

  const nowLine = (gi: number | 'all') => {
    if (!nowIn) return null;
    const isToday = gi === 'all' ? groups.some((g) => g.ymd === nowIn.ymd) : groups[gi].ymd === nowIn.ymd;
    if (!isToday) return null;
    const p = px(nowIn.min - from);
    return (
      <div aria-hidden className="pointer-events-none absolute z-20" style={axis === 'y' ? { left: 0, right: 0, top: p } : { top: 0, bottom: 0, left: p }}>
        <div className={cn('absolute', axis === 'y' ? 'inset-x-0 h-[2px] -translate-y-1/2' : 'inset-y-0 w-[2px] -translate-x-1/2')} style={{ background: nowColor, boxShadow: `0 0 10px color-mix(in srgb, ${nowColor} 60%, transparent)` }} />
        <span className={cn('absolute size-3 rounded-full ring-[3px] ring-surface', axis === 'y' ? '-left-1.5 -translate-y-1/2' : '-top-1.5 -translate-x-1/2')} style={{ background: nowColor }}>
          <span className="absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden" style={{ background: nowColor }} />
        </span>
      </div>
    );
  };

  /** กรอบรับโฟกัสได้เมื่อสร้างได้ (คีย์บอร์ดเลือกช่องว่าง) */
  const slotProps = onCreate
    ? { tabIndex: 0, role: 'group' as const, 'aria-label': `${label ?? ''} ${t('sched.slot')}`.trim(), onFocus: onBodyFocus, onBlur: (e: React.FocusEvent) => { if (e.target === e.currentTarget) setCursor(null); }, onKeyDown: onBodyKey }
    : {};
  const bodyHandlers = { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: () => { drag.current = null; setPreview(null); setCreating(null); }, onPointerLeave: () => setHover(null) };

  return (
    <LayoutGroup id={uid}>
      <section aria-label={label} className={cn('relative overflow-hidden rounded-card bg-surface shadow-card', className)}>
        <p id={hintId} className="sr-only">{t('sched.hint')}</p>
        <p aria-live="polite" className="sr-only">{live}</p>
        <div ref={scroller} className="relative overflow-auto overscroll-contain scrollbar-thin" style={{ height }}>
          {axis === 'y' ? (
            <div className="relative" style={{ minWidth: 64 + groups.length * groupMin }}>
              {/* หัวคอลัมน์ */}
              <div className="sticky top-0 z-30 flex border-b border-ink/[0.07] bg-surface/90 backdrop-blur-sm">
                <div className="sticky left-0 z-10 w-16 shrink-0 bg-surface/90" />
                <div className="grid flex-1" style={{ gridTemplateColumns: `repeat(${groups.length}, minmax(${groupMin}px, 1fr))` }}>
                  {groups.map((g) => <div key={g.key} className="min-w-0 border-l border-ink/6">{g.header}</div>)}
                </div>
              </div>
              <div className="flex">
                {/* เวลา */}
                <div className="sticky left-0 z-20 w-16 shrink-0 bg-surface" style={{ height: px(span) }}>
                  {hours.map((h) => {
                    // ป้ายชั่วโมงที่ถูกป้าย "ตอนนี้" ทับ (ห่างไม่ถึง 12 นาที) ซ่อนไว้ · ชั่วโมงแรกชิดบน ไม่โดนตัด
                    const covered = nowIn && groups.some((g) => g.ymd === nowIn.ymd) && Math.abs(nowIn.min - h * 60) < 12;
                    return (
                      <span key={h} className={cn('absolute right-2 text-[11px] tabular-nums text-ink-mute', h === startHour ? 'translate-y-0.5' : '-translate-y-1/2', covered && 'invisible')} style={{ top: px((h - startHour) * 60) }}>
                        {`${String(h).padStart(2, '0')}:00`}
                      </span>
                    );
                  })}
                  {nowIn && groups.some((g) => g.ymd === nowIn.ymd) && (
                    <span className="absolute right-1 z-10 -translate-y-1/2 rounded-pill px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white" style={{ top: px(nowIn.min - from), background: nowColor }}>
                      {timeRangeLabel(nowIn.min, nowIn.min).split('–')[0]}
                    </span>
                  )}
                </div>
                <div ref={body} {...bodyHandlers} {...slotProps} className={cn('relative grid flex-1 select-none outline-hidden', onCreate && 'cursor-cell')}
                  style={{ height: px(span), gridTemplateColumns: `repeat(${groups.length}, minmax(${groupMin}px, 1fr))` }}>
                  {groups.map((g, gi) => (
                    <div key={g.key} className="relative border-l border-ink/6" style={lines}>
                      {renderGroupBg(g, gi)}
                      {renderEvents(gi)}
                      {renderMore(gi, visible(gi).more)}
                      {nowLine(gi)}
                    </div>
                  ))}
                  {/* เส้น "ตอนนี้" จางๆ พาดทุกคอลัมน์ */}
                  {nowIn && groups.some((g) => g.ymd === nowIn.ymd) && groups.length > 1 && groups.every((g) => g.ymd !== nowIn.ymd || !g.resourceId) && (
                    <div aria-hidden className="pointer-events-none absolute inset-x-0 z-5 h-px opacity-30" style={{ top: px(nowIn.min - from), background: nowColor }} />
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="relative" style={{ width: `calc(${sideWidth} + ${px(span)}px)` }}>
              {/* หัวชั่วโมง */}
              <div className="sticky top-0 z-30 flex h-11 border-b border-ink/[0.07] bg-surface/90 backdrop-blur-sm">
                <div className="sticky left-0 z-10 shrink-0 border-r border-ink/[0.07] bg-surface/90" style={{ width: sideWidth }} />
                <div className="relative" style={{ width: px(span) }}>
                  {hours.map((h) => (
                    <span key={h} className="absolute bottom-2 pl-2 text-[11px] font-medium tabular-nums text-ink-mute" style={{ left: px((h - startHour) * 60) }}>
                      {String(h).padStart(2, '0')}:00
                    </span>
                  ))}
                  {nowIn && groups.some((g) => g.ymd === nowIn.ymd) && (
                    <span className="absolute bottom-1.5 z-10 -translate-x-1/2 rounded-pill px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white" style={{ left: px(nowIn.min - from), background: nowColor }}>
                      {timeRangeLabel(nowIn.min, nowIn.min).split('–')[0]}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex">
                {/* ทรัพยากร */}
                <div className="sticky left-0 z-20 shrink-0 border-r border-ink/[0.07] bg-surface" style={{ width: sideWidth }}>
                  {groups.map((g, gi) => <div key={g.key} className="border-b border-ink/6" style={{ height: rowH[gi] }}>{g.header}</div>)}
                </div>
                <div ref={body} {...bodyHandlers} {...slotProps} className={cn('relative select-none outline-hidden', onCreate && 'cursor-cell')} style={{ width: px(span), height: rowTop[groups.length - 1] + rowH[groups.length - 1] }}>
                  {groups.map((g, gi) => (
                    <motion.div key={g.key} layout={!reduce} transition={{ type: 'spring', stiffness: 420, damping: 40 }} className="absolute inset-x-0 border-b border-ink/6" style={{ top: rowTop[gi], height: rowH[gi], ...lines }}>
                      {renderGroupBg(g, gi)}
                      {renderEvents(gi)}
                    </motion.div>
                  ))}
                  {nowLine('all')}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </LayoutGroup>
  );
}

/* ─────────────────────────── หัวคอลัมน์/แถว ─────────────────────────── */

function DayHeader({ ymd, today, colors, lang }: { ymd: string; today: boolean; colors: string[]; lang: 'th' | 'en' }) {
  const v = ymdParts(ymd);
  return (
    <div className="flex flex-col items-center gap-1 px-1 py-2.5">
      <span className={cn('text-[11px] font-semibold uppercase tracking-wide', today ? 'text-brand-link' : 'text-ink-mute')}>{DAY_NAMES[lang][weekdayOf(ymd)]}</span>
      <span className={cn(
        'grid size-9 place-items-center rounded-full text-[15px] font-bold tabular-nums transition',
        today ? 'bg-ctl-sel text-ctl-sel-on shadow-[0_8px_20px_-8px_rgb(var(--ctl-sel-edge)/.8)]' : 'text-ink',
      )}>{v.d}</span>
      <span className="flex h-1.5 gap-0.5">
        {colors.slice(0, 4).map((c, i) => <span key={i} className="size-1.5 rounded-full opacity-70" style={{ background: c }} />)}
      </span>
    </div>
  );
}

function ResourceHeader({ r, count, booked, layout, lang, avatar = true }: { r: Resource; count: number; booked: number; layout: 'column' | 'row'; lang: 'th' | 'en'; avatar?: boolean }) {
  const t = useT();
  const pct = Math.round(booked * 100);
  void lang;
  if (layout === 'column') {
    return (
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        {avatar ? <Avatar name={r.name} seed={r.seed ?? 1} size={34} /> : <span aria-hidden className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: r.color ?? tone(r.tone) }} />}
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold">{r.name}</p>
          <p className="truncate text-[11px] text-ink-mute">{r.subtitle ?? t('sched.events', { n: count })}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-full items-center gap-3 px-3">
      {avatar ? <Avatar name={r.name} seed={r.seed ?? 1} size={36} className="max-sm:hidden" /> : <span aria-hidden className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: r.color ?? tone(r.tone) }} />}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold">{r.name}</p>
        {r.subtitle && <p className="truncate text-[11px] text-ink-mute">{r.subtitle}</p>}
        {/* แถบการใช้งานของวันนั้น */}
        <div className="mt-1.5 flex items-center gap-2">
          <span className="h-1.5 flex-1 overflow-hidden rounded-pill bg-ink/[0.07]">
            <motion.span className="block h-full rounded-pill" style={{ background: r.color ?? tone(r.tone) }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
          </span>
          <span className="shrink-0 text-[10px] font-semibold tabular-nums text-ink-mute">{t('sched.booked', { p: pct })}</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── มุมมองที่ export ─────────────────────────── */

/**
 * CalendarWeek: ปฏิทินรายสัปดาห์ (7 วัน × ชั่วโมง)
 * - event ที่เวลาทับกันแบ่งช่องเอง (ตัวที่ข้างขวาว่างขยายกว้าง) · event ข้ามวันถูกตัดเป็นชิ้นต่อวัน
 * - ลากย้าย (ข้ามวันได้) · ลากขอบล่างปรับเวลาจบ · ลากบนช่องว่างเพื่อสร้าง · ระหว่างลาก event อื่นหลบให้แบบสด + ป้ายเวลา
 * - เส้น "ตอนนี้" มีจุดเต้น · เปิดมาเลื่อนไปที่เวลาปัจจุบัน · วันนี้/เสาร์อาทิตย์/นอกเวลาทำการมีพื้นต่างกัน
 * - คีย์บอร์ด: Tab ไปที่ event · ↑↓ เลื่อนเวลา · Shift+↑↓ ปรับความยาว · ←→ ย้ายวัน · Enter เปิด
 * - จอแคบเลื่อนแนวนอนได้ (คอลัมน์ไม่แคบกว่า `minColumnWidth`) · หัววันและคอลัมน์เวลาติดขอบ
 */
export function CalendarWeek({ date, weekStartsOn = 1, hiddenWeekdays, hourHeight = 56, minColumnWidth = 116, resources, ...rest }: CommonProps & {
  /** วันใดก็ได้ในสัปดาห์ที่จะแสดง `YYYY-MM-DD` */
  date: string;
  /** ใส่เพื่อให้ event ใช้สีของ resource ที่จอง (ไม่ใส่ = สีคำนวณจาก resourceId) */
  resources?: Resource[];
  weekStartsOn?: 0 | 1;
  /** วันในสัปดาห์ที่ซ่อน (0 = อาทิตย์ … 6 = เสาร์) เช่น `[0, 6]` แสดงจันทร์–ศุกร์ */
  hiddenWeekdays?: number[];
  /** ความสูงต่อชั่วโมง (px) */
  hourHeight?: number;
  minColumnWidth?: number;
}) {
  const { lang } = useLang();
  const [today, setToday] = React.useState<string | null>(null);
  // "วันนี้" ตาม `now` ถ้าส่งมา (ให้ตรงกับเส้น "ตอนนี้") ไม่งั้นนาฬิกาเครื่อง · ตั้งหลัง mount กัน hydration ไม่ตรง
  React.useEffect(() => setToday(rest.now ? parseDateTime(rest.now)?.ymd ?? null : toYmd(todayYmd())), [rest.now]);
  const evColor = (e: SchedEvent) => {
    const r = resources?.find((x) => x.id === e.resourceId);
    return e.color ?? (e.tone != null ? tone(e.tone) : r?.color ?? tone(r?.tone ?? (e.resourceId ? hashTone(e.resourceId) : 0)));
  };
  const groups: Group[] = weekDays(date, weekStartsOn).filter((ymd) => !hiddenWeekdays?.includes(weekdayOf(ymd))).map((ymd) => {
    const colors = daySegments(rest.events, ymd).map((sg) => evColor(sg.event));
    const wd = weekdayOf(ymd);
    const node = <DayHeader ymd={ymd} today={ymd === today} colors={colors} lang={lang} />;
    return { key: ymd, name: dayTitle(ymd, lang), ymd, today: ymd === today, weekend: wd === 0 || wd === 6, header: rest.renderHeader ? rest.renderHeader({ ymd, node }) : node };
  });
  const toneOf = (id?: string) => resources?.find((r) => r.id === id)?.tone;
  const colorOfRes = (id?: string) => resources?.find((r) => r.id === id)?.color;
  return <TimeGrid axis="y" groups={groups} unit={hourHeight} groupMin={minColumnWidth} allowGroupMove resourceTone={toneOf} resourceColor={colorOfRes} {...rest} />;
}

/**
 * ResourceDay: วันเดียว คอลัมน์ละทรัพยากร (ห้อง · หมอ · ช่าง · รถ) — เห็นว่าใครว่างช่วงไหน
 * พฤติกรรมเหมือน CalendarWeek: ลากย้าย (ข้ามทรัพยากรได้) · ปรับเวลา · ลากสร้าง · คีย์บอร์ด ←→ ย้ายทรัพยากร
 * สีของ event = `event.tone` หรือ `resource.tone`
 */
export function ResourceDay({ date, resources, hourHeight = 56, minColumnWidth = 168, ...rest }: CommonProps & {
  date: string;
  resources: Resource[];
  hourHeight?: number;
  minColumnWidth?: number;
}) {
  const { lang } = useLang();
  const [today, setToday] = React.useState<string | null>(null);
  React.useEffect(() => setToday(toYmd(todayYmd())), []);
  const from = (rest.startHour ?? 7) * 60;
  const to = (rest.endHour ?? 21) * 60;
  const groups: Group[] = resources.map((r) => {
    const segs = daySegments(rest.events.filter((e) => e.resourceId === r.id), date, from, to);
    // วันเดียวทั้งตาราง → ไม่ทาพื้น "วันนี้" (ทาทุกคอลัมน์ไม่ช่วยอะไร) · เส้น "ตอนนี้" ยังแสดง
    const node = <ResourceHeader r={r} count={segs.length} booked={bookedMinutes(segs) / (to - from)} layout="column" lang={lang} avatar={rest.resourceAvatars !== false} />;
    return { key: r.id, name: r.name, ymd: date, resourceId: r.id, tone: r.tone, header: rest.renderHeader ? rest.renderHeader({ resourceId: r.id, ymd: date, node }) : node };
  });
  const toneOf = (id?: string) => resources.find((r) => r.id === id)?.tone;
  const colorOfRes = (id?: string) => resources.find((r) => r.id === id)?.color;
  return <TimeGrid axis="y" groups={groups} unit={hourHeight} groupMin={minColumnWidth} allowGroupMove resourceTone={toneOf} resourceColor={colorOfRes} {...rest} />;
}

/**
 * ResourceTimeline: แถวละทรัพยากร เวลาไหลแนวนอน — เหมาะกับทรัพยากรเยอะ/ช่วงเวลายาว (ห้องประชุมทั้งตึก · ตารางงานช่าง)
 * - คอลัมน์ทรัพยากรติดซ้าย มีแถบ "ใช้งาน x%" ของวันนั้น · หัวชั่วโมงติดบน · เส้น "ตอนนี้" แนวตั้ง
 * - แถวสูงขึ้นเองเมื่อ event ทับกัน (แบ่งเป็นชั้น) และขยับนุ่มๆ ตอนจำนวนชั้นเปลี่ยน
 * - ลากย้าย (ข้ามแถวได้) · ลากขอบขวาปรับเวลาจบ · ลากสร้าง · คีย์บอร์ด ←→ เวลา · Shift ปรับความยาว · ↑↓ ย้ายแถว
 */
export function ResourceTimeline({ date, resources, hourWidth = 132, resourceWidth = 'clamp(124px, 24vw, 240px)', height = 'auto', ...rest }: CommonProps & {
  date: string;
  resources: Resource[];
  /** ความกว้างต่อชั่วโมง (px) */
  hourWidth?: number;
  /** ความกว้างคอลัมน์ทรัพยากร (CSS) */
  resourceWidth?: string;
}) {
  const { lang } = useLang();
  const [today, setToday] = React.useState<string | null>(null);
  React.useEffect(() => setToday(toYmd(todayYmd())), []);
  const from = (rest.startHour ?? 7) * 60;
  const to = (rest.endHour ?? 21) * 60;
  const groups: Group[] = resources.map((r) => {
    const segs = daySegments(rest.events.filter((e) => e.resourceId === r.id), date, from, to);
    const node = <ResourceHeader r={r} count={segs.length} booked={bookedMinutes(segs) / (to - from)} layout="row" lang={lang} avatar={rest.resourceAvatars !== false} />;
    return { key: r.id, name: r.name, ymd: date, resourceId: r.id, today: false, tone: r.tone, header: rest.renderHeader ? rest.renderHeader({ resourceId: r.id, ymd: date, node }) : node };
  });
  void today;
  const toneOf = (id?: string) => resources.find((r) => r.id === id)?.tone;
  const colorOfRes = (id?: string) => resources.find((r) => r.id === id)?.color;
  return <TimeGrid axis="x" groups={groups} unit={hourWidth} groupMin={0} allowGroupMove resourceTone={toneOf} resourceColor={colorOfRes} sideWidth={resourceWidth} height={height} {...rest} />;
}

/* ─────────────────────────── แถบหัวปฏิทิน ─────────────────────────── */

/** ชื่อช่วงสัปดาห์ เช่น "26 ต.ค. – 1 พ.ย. 2569" */
export function weekTitle(date: string, lang: 'th' | 'en', weekStartsOn: 0 | 1 = 1): string {
  const d = weekDays(date, weekStartsOn);
  const a = ymdParts(d[0]);
  const b = ymdParts(d[6]);
  const m = MONTHS_SHORT[lang];
  const yr = displayYear(b.y, lang);
  return a.m === b.m ? `${a.d} – ${b.d} ${m[b.m - 1]} ${yr}` : `${a.d} ${m[a.m - 1]} – ${b.d} ${m[b.m - 1]} ${yr}`;
}

/** ชื่อวัน เช่น "พฤ. 29 ต.ค. 2569" */
export function dayTitle(date: string, lang: 'th' | 'en'): string {
  const v = ymdParts(date);
  return `${DAY_NAMES[lang][weekdayOf(date)]} ${v.d} ${MONTHS_SHORT[lang][v.m - 1]} ${displayYear(v.y, lang)}`;
}

/**
 * แถบหัวของปฏิทิน: ชื่อช่วง (เปลี่ยนแล้วเลื่อนเข้าตามทิศ) · ปุ่ม ‹ วันนี้ › · ช่องขวาสำหรับตัวสลับมุมมอง
 * `direction` = ทิศล่าสุดที่กด (-1 ก่อนหน้า · 1 ถัดไป) ให้ชื่อเลื่อนเข้าถูกทาง
 */
export function CalendarHeader({ title, subtitle, onPrev, onNext, onToday, direction = 1, children, className }: {
  title: string; subtitle?: React.ReactNode; onPrev: () => void; onNext: () => void; onToday?: () => void; direction?: -1 | 1; children?: React.ReactNode; className?: string;
}) {
  const t = useT();
  const reduce = useReducedMotion();
  const btn = 'grid size-9 place-items-center rounded-full text-ink-soft transition hover:bg-ink/6 hover:text-ink focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500/50 active:scale-95';
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      <div className="flex items-center gap-1 rounded-pill bg-surface p-1 shadow-card">
        <button type="button" aria-label={t('sched.prev')} onClick={onPrev} className={btn}><ChevronLeft size={18} /></button>
        {onToday && <button type="button" onClick={onToday} className="h-9 rounded-pill px-3 text-sm font-semibold text-ink transition hover:bg-ink/6 active:scale-95">{t('sched.today')}</button>}
        <button type="button" aria-label={t('sched.next')} onClick={onNext} className={btn}><ChevronRight size={18} /></button>
      </div>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.h2
            key={title} custom={direction} aria-live="polite"
            initial={reduce ? false : { opacity: 0, x: direction * 24, filter: 'blur(4px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: direction * -24, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="truncate font-display text-xl font-semibold"
          >
            {title}
          </motion.h2>
        </AnimatePresence>
        {subtitle && <p className="truncate text-xs text-ink-mute">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
