'use client';

import * as React from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * ScrollVideoHero: hero เต็มจอที่วิดีโอเล่นตามการเลื่อน (เลื่อนลง = เดินหน้า เลื่อนขึ้น = ถอยหลัง)
 * - ใช้การเลื่อนปกติของเบราว์เซอร์: section สูง `length` เท่าของจอ วิดีโอตรึงด้วย sticky — ไม่ล็อก body ไม่ดัก wheel/touch
 *   คีย์บอร์ด (Space/ลูกศร/Page Down) scrollbar และลิงก์ #anchor ใช้ได้ครบ เลื่อนสุดแล้วไหลต่อไปยัง section ถัดไปเอง
 * - ช่วงแรก: หัวข้อจางและเบลอออก · ช่วงท้าย: `description` + `actions` ชัดขึ้นมาตอนวิดีโอใกล้จบ
 * - ผู้ใช้ที่ตั้งลดการเคลื่อนไหว: สูงหนึ่งจอ แสดงเฟรมท้ายของวิดีโอนิ่งๆ พร้อมข้อความทั้งหมด
 * - วิดีโอควรเข้ารหัสให้ทุกเฟรมเป็น keyframe ไม่งั้นกรอแล้วกระตุก (ดู docs/guide/components/blocks.md)
 */
export function ScrollVideoHero({
  src, poster, eyebrow, title, highlight, description, actions, scrollHint = 'เลื่อนลง', credit, length = 3, className,
}: {
  /** ไฟล์วิดีโอ (mp4/webm) — ควรวางใน public/ ของโปรเจกต์เอง */
  src: string;
  /** ภาพก่อนวิดีโอโหลดเสร็จ (เฟรมแรกของวิดีโอ) */
  poster?: string;
  eyebrow?: string;
  /** อาร์เรย์บรรทัด (ภาษาไทยตัดบรรทัดเอง) */
  title: string[];
  /** ข้อความในบรรทัดที่เป็นสีเน้น (สีรองของ CI) */
  highlight?: string;
  /** ข้อความที่โผล่ตอนวิดีโอใกล้จบ */
  description?: React.ReactNode;
  /** ปุ่มที่โผล่พร้อม description */
  actions?: React.ReactNode;
  scrollHint?: string;
  /** เครดิตวิดีโอ มุมขวาล่าง */
  credit?: React.ReactNode;
  /** ความยาวการเลื่อนทั้งหมด หน่วยเป็นจำนวนจอ (ค่าตั้งต้น 3 = เลื่อน 2 จอจึงจบวิดีโอ) */
  length?: number;
  className?: string;
}) {
  // ค่าลดการเคลื่อนไหวรู้ได้แค่ฝั่ง client — เรนเดอร์แรกเหมือน server ก่อน แล้วค่อยสลับ (กัน hydration mismatch)
  const prefersReduced = useReducedMotion();
  const [reduce, setReduce] = React.useState(false);
  React.useEffect(() => setReduce(!!prefersReduced), [prefersReduced]);
  const sectionRef = React.useRef<HTMLElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [ready, setReady] = React.useState(false);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 160, damping: 32, mass: 0.4 });

  // seek ทีละครั้ง: ระหว่างที่ยัง seek ไม่เสร็จ เก็บเวลาล่าสุดไว้ แล้วไปต่อเมื่อ 'seeked'
  const seek = React.useRef({ busy: false, pending: null as number | null });
  const seekTo = React.useCallback((t: number) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    if (seek.current.busy) { seek.current.pending = t; return; }
    seek.current.busy = true;
    v.currentTime = t;
  }, []);

  React.useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onSeeked = () => {
      seek.current.busy = false;
      const t = seek.current.pending;
      if (t != null) { seek.current.pending = null; seekTo(t); }
    };
    const onLoaded = () => {
      setReady(true);
      seekTo(reduce ? v.duration * 0.95 : Math.min(1, scrollYProgress.get() / 0.85) * v.duration);
    };
    v.addEventListener('seeked', onSeeked);
    v.addEventListener('loadeddata', onLoaded);
    if (v.readyState >= 2) onLoaded();
    // iOS Safari ไม่โหลดข้อมูลวิดีโอจนกว่าจะเริ่มเล่น — สั่งเล่นแล้วหยุดทันทีเพื่อให้เริ่มโหลด
    v.play()?.then(() => v.pause()).catch(() => {});
    return () => { v.removeEventListener('seeked', onSeeked); v.removeEventListener('loadeddata', onLoaded); };
  }, [reduce, scrollYProgress, seekTo]);

  // วิดีโอจบที่ 85% ของการเลื่อน ช่วงที่เหลือให้ข้อความท้ายอยู่กับเฟรมสุดท้าย
  useMotionValueEvent(p, 'change', (v) => {
    const d = videoRef.current?.duration;
    if (!reduce && d) seekTo(Math.min(1, Math.max(0, v / 0.85)) * d);
  });

  const videoScale = useTransform(p, [0, 1], [1, 1.08]);
  const titleOpacity = useTransform(p, [0, 0.28], [1, 0]);
  const titleY = useTransform(p, [0, 0.28], [0, -32]);
  const titleBlur = useTransform(p, [0, 0.28], ['blur(0px)', 'blur(10px)']);
  const endOpacity = useTransform(p, [0.62, 0.84], [0, 1]);
  const endY = useTransform(p, [0.62, 0.84], [28, 0]);
  const endBlur = useTransform(p, [0.62, 0.84], ['blur(8px)', 'blur(0px)']);
  const endPointer = useTransform(p, (v) => (v > 0.7 ? 'auto' : 'none'));
  const hintOpacity = useTransform(p, [0, 0.04], [1, 0]);

  // แท็บเข้าปุ่มท้ายขณะที่ยังมองไม่เห็น → เลื่อนไปจุดที่ปุ่มโผล่ (ไม่งั้นโฟกัสอยู่บนของที่มองไม่เห็น)
  function revealEnd() {
    const el = sectionRef.current;
    if (!el || reduce) return;
    const end = el.offsetTop + el.offsetHeight - window.innerHeight;
    // รอให้เบราว์เซอร์ scrollIntoView ของโฟกัสเสร็จก่อน ไม่งั้นมันยกเลิกการเลื่อนของเรา
    if (window.scrollY < end - 4) requestAnimationFrame(() => window.scrollTo({ top: end, behavior: 'smooth' }));
  }

  const heading = (
    <>
      {eyebrow && <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-white/75 sm:text-sm">{eyebrow}</p>}
      <h1 className="text-balance font-display text-[clamp(2.1rem,8vw,5.5rem)] font-semibold leading-[1.05] tracking-tight text-white [text-shadow:0_4px_30px_rgb(0_0_0/0.45)]">
        {title.map((line, i) => {
          const parts = highlight && line.includes(highlight) ? line.split(highlight) : null;
          return (
            <span key={i} className="block">
              {parts ? <>{parts[0]}<span className="text-[rgb(var(--accent-500))]">{highlight}</span>{parts[1]}</> : line}
            </span>
          );
        })}
      </h1>
    </>
  );
  const ending = (
    <>
      {description && <div className="mx-auto max-w-2xl text-pretty text-lg font-medium leading-relaxed text-white [text-shadow:0_2px_20px_rgb(0_0_0/0.5)] sm:text-2xl">{description}</div>}
      {actions && <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>}
    </>
  );

  return (
    <section
      ref={sectionRef}
      className={cn('relative bg-[#05070d]', className)}
      style={{ height: reduce ? '100dvh' : `${length * 100}vh` }}
    >
      <div className="sticky top-0 h-dvh overflow-hidden">
        <motion.video
          ref={videoRef} src={src} poster={poster} muted playsInline preload="auto" aria-hidden tabIndex={-1}
          style={{ scale: reduce ? 1 : videoScale }}
          className={cn('pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-700', ready || poster ? 'opacity-100' : 'opacity-0')}
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(5_7_13/0.55),rgb(5_7_13/0.1)_35%,rgb(5_7_13/0.2)_65%,rgb(5_7_13/0.7))]" />

        {reduce ? (
          <div className="relative flex h-full flex-col items-center justify-center bg-[rgb(5_7_13/0.4)] px-6 text-center">
            {heading}
            <div className="mt-8">{ending}</div>
          </div>
        ) : (
          <>
            <motion.div style={{ opacity: titleOpacity, y: titleY, filter: titleBlur }} className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              {heading}
            </motion.div>
            {/* หรี่วิดีโอลงตอนข้อความท้ายโผล่ ให้อ่านออกแม้เฟรมท้ายสว่าง */}
            <motion.div aria-hidden style={{ opacity: endOpacity }} className="pointer-events-none absolute inset-0 bg-[rgb(5_7_13/0.45)]" />
            <motion.div
              style={{ opacity: endOpacity, y: endY, filter: endBlur, pointerEvents: endPointer }} onFocusCapture={revealEnd}
              className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
            >
              {ending}
            </motion.div>
            <motion.div aria-hidden style={{ opacity: hintOpacity }} className="pointer-events-none absolute inset-x-0 bottom-[clamp(20px,6vh,48px)] flex flex-col items-center gap-1 text-xs font-semibold tracking-[0.25em] text-white/75">
              {scrollHint}
              <ChevronDown size={18} className="animate-bounce" />
            </motion.div>
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-white/15">
              <motion.div style={{ scaleX: p }} className="h-full origin-left bg-[rgb(var(--accent-500))]" />
            </div>
          </>
        )}

        {credit && <p className="absolute bottom-3 right-4 z-10 text-[11px] text-white/60">{credit}</p>}
      </div>
    </section>
  );
}
