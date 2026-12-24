import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { toast } from '@/components/feedback';
import { addMonths, monthOf } from '@/domain/dates';
import type { ISODate, Month } from '@/domain/types';

/** สถานะหน้าต่าง: `key` เปลี่ยนทุกครั้งที่เปิด ฟอร์มจึงเริ่มใหม่เสมอ และยังเล่นอนิเมชันตอนปิดได้ */
export function useDialog<T = undefined>() {
  const [state, set] = useState<{ open: boolean; key: number; value: T | undefined }>({ open: false, key: 0, value: undefined });
  const show = useCallback((value?: T) => set((s) => ({ open: true, key: s.key + 1, value })), []);
  const close = useCallback(() => set((s) => ({ ...s, open: false })), []);
  return { ...state, show, close };
}

/** ตัวกรองใน URL: โหลดหน้าใหม่แล้วยังอยู่ */
export function useFilters() {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const get = (key: string, fallback = '') => params.get(key) ?? fallback;
  const set = useCallback(
    (patch: Record<string, string>) => {
      // ช่องค้นหาเรียกช้า 350 ms ถ้าผู้ใช้กดไปหน้าอื่นแล้วห้ามเขียน URL ทับ ไม่งั้นจะถูกดึงกลับหน้าเดิม
      if (window.location.pathname !== pathname) return;
      const next = new URLSearchParams(window.location.search);
      const before = next.toString();
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      if (next.toString() !== before) setParams(next, { replace: true });
    },
    [pathname, setParams],
  );
  const setQ = useCallback((q: string) => set({ q: q.trim() }), [set]);
  return { get, set, setQ };
}

/** เดือนที่เลือกจาก ?m= ไม่เกินเดือนนี้ */
export function useMonth(today: ISODate): { month: Month; setMonth: (m: Month) => void } {
  const { get, set } = useFilters();
  const current = monthOf(today);
  const raw = get('m');
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) && raw <= current && raw >= addMonths(current, -600) ? raw : current;
  return { month, setMonth: (m) => set({ m: m === current ? '' : m }) };
}

/** กันกดซ้ำ และแจ้งเมื่อบันทึกไม่ได้โดยไม่ล้างค่าที่กรอก */
export function useSave() {
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const run = useCallback(async (work: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    try {
      await work();
    } catch (e) {
      console.error(e);
      const full = e instanceof Error && /quota/i.test(`${e.name} ${e.message}`);
      toast.error('ยังไม่ได้บันทึก', { description: full ? 'พื้นที่ในเครื่องเต็ม ลบไฟล์อื่นแล้วลองอีกครั้ง' : 'ลองกดบันทึกอีกครั้ง ข้อมูลที่กรอกยังอยู่' });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }, []);
  return { saving, run };
}

export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const list = matchMedia(query);
    const sync = () => setMatch(list.matches);
    sync();
    list.addEventListener('change', sync);
    return () => list.removeEventListener('change', sync);
  }, [query]);
  return match;
}
