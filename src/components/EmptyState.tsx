'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';
import { useT } from '@/lib/i18n/client';

/**
 * ภาพประกอบ "ไม่มีข้อมูล" (โฟลเดอร์เปล่า + แว่นขยาย + ใบไม้) วาดเป็น SVG เอง ใช้โทเคนสีของระบบ
 * - สี brand ตามฝั่ง (แดงฝั่งผู้เรียน · Cerulean หลังบ้าน) และเปลี่ยนตามธีมสว่าง/มืดเอง
 * - โฟลเดอร์/ใบไม้ใช้เหลืองอำพันจากพาเลตเดียวกับ blob ของหน้า login
 */
// สีรอง (ค่าเริ่มต้นอำพัน #F5A623) — ต้นทางฝัง hex ไว้ ที่นี่อ้างโทเคนให้เปลี่ยนตามสี CI
const AMBER = 'rgb(var(--accent-500))';
const folder = `color-mix(in srgb, ${AMBER} 62%, rgb(var(--surface)))`;
const folderDark = `color-mix(in srgb, ${AMBER} 82%, rgb(var(--surface)))`;
const folderBack = `color-mix(in srgb, ${AMBER} 92%, rgb(var(--surface)))`;
const amberSoft = `color-mix(in srgb, ${AMBER} 45%, rgb(var(--surface)))`;
const WARN = 'rgb(var(--danger-500))';

function Q({ x, y, s = 1, stroke, w = 11 }: { x: number; y: number; s?: number; stroke: string; w?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-13 -13C-13 -28 13 -28 13 -11C13 2 0 5 0 19" />
      <circle cx="0" cy="36" r="1" fill={stroke} strokeWidth={w * 1.05} />
    </g>
  );
}

export function NoDataArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 400" role="img" aria-hidden className={cn('select-none', className)}>
      {/* เงาพื้น */}
      <ellipse cx="240" cy="372" rx="196" ry="17" className="fill-brand-100" />

      {/* หน้าต่างด้านหลัง */}
      <g>
        <rect x="262" y="92" width="176" height="128" rx="6" className="fill-brand-50" />
        <rect x="262" y="92" width="176" height="15" rx="6" className="fill-brand-100" />
        {[274, 286, 298].map((cx) => <circle key={cx} cx={cx} cy="99.5" r="3" className="fill-surface" />)}
        <path d="M332 128l44 44M376 128l-44 44" className="stroke-brand-100" strokeWidth="11" strokeLinecap="round" />
        <rect x="38" y="160" width="164" height="136" rx="6" className="fill-brand-50" />
        <rect x="38" y="160" width="164" height="15" rx="6" className="fill-brand-100" />
        {[50, 62, 74].map((cx) => <circle key={cx} cx={cx} cy="167.5" r="3" className="fill-surface" />)}
      </g>

      {/* ใบไม้ซ้าย */}
      <path d="M64 268c-10-34 14-62 46-66 4 36-10 62-46 66z" fill={amberSoft} />
      <path d="M64 268c14-20 28-42 46-66" fill="none" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />
      <path d="M44 322c-6-28 12-52 54-50 6 26-14 48-54 50z" className="fill-brand-500" />
      <path d="M44 322c20-16 38-30 54-50" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />

      {/* ใบไม้ขวา */}
      <path d="M396 332c-28-30-34-66-4-124 26 50 26 90 4 124z" className="fill-brand-500" />
      <path d="M396 332c-2-44 0-86 -4-124" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      <path d="M356 312c16-30 50-40 80-26-14 30-44 42-80 26z" fill={amberSoft} />
      <path d="M356 312c26-10 50-18 80-26" fill="none" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />

      {/* โฟลเดอร์ด้านหลัง + เอกสาร */}
      <rect x="116" y="164" width="236" height="150" rx="9" fill={folderBack} />
      <path d="M156 130h112l32 32v134H156z" className="fill-brand-200" />
      <path d="M268 130l32 32h-32z" className="fill-brand-400" />
      <path d="M190 196l66 66M256 196l-66 66" className="stroke-brand-300" strokeWidth="13" strokeLinecap="round" />

      {/* โฟลเดอร์ด้านหน้า */}
      <path d="M104 222c0-8 6-14 14-14h54c7 0 12 3 16 8l10 12h132c8 0 14 6 14 14v70c0 18-14 32-32 32H134c-18 0-30-12-30-30z" fill={folder} />
      <path d="M170 332h138c18 0 32-14 32-32v-4c-30 22-110 30-170 36z" fill={folderDark} opacity=".55" />
      <path d="M126 240v82" stroke="#fff" strokeOpacity=".45" strokeWidth="5" strokeLinecap="round" />

      {/* ? บนโฟลเดอร์ */}
      <Q x={198} y={282} s={1.25} stroke="#fff" w={12} />

      {/* แว่นขยาย */}
      <path d="M312 312l34 34" className="stroke-brand-600" strokeWidth="9" strokeLinecap="round" />
      <circle cx="294" cy="294" r="34" fill={amberSoft} fillOpacity=".7" />
      <circle cx="294" cy="294" r="34" fill="none" stroke={WARN} strokeWidth="8" opacity=".9" />
      <path d="M274 282c4-9 12-14 22-14" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />

      {/* บับเบิลหน้าเศร้า */}
      <path d="M40 112a8 8 0 0 1 8-8h64a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H98l-18 14v-14H48a8 8 0 0 1-8-8z" fill={AMBER} />
      <circle cx="68" cy="128" r="3.5" fill="#fff" /><circle cx="92" cy="128" r="3.5" fill="#fff" />
      <path d="M70 148c6-7 16-7 22 0" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />

      {/* บับเบิลเตือน */}
      <path d="M412 142a30 30 0 1 1-28 40l-12 14 4-20a30 30 0 0 1 36-34z" fill={WARN} />
      <rect x="409" y="152" width="6" height="22" rx="3" fill="#fff" /><circle cx="412" cy="184" r="3.6" fill="#fff" />

      {/* ? และเครื่องหมายลอย */}
      <Q x={186} y={64} s={0.75} stroke="currentColor" w={10} />
      <Q x={258} y={56} s={1.05} stroke="currentColor" w={10} />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round">
        <path d="M106 66v14M99 73h14" /><path d="M368 70v18M359 79h18" /><path d="M396 268v12M390 274h12" /><path d="M126 106v10M121 111h10" />
      </g>
      <g className="fill-brand-200"><circle cx="70" cy="86" r="3.5" /><circle cx="330" cy="62" r="3" /><circle cx="440" cy="248" r="3" /><circle cx="150" cy="236" r="2.5" /></g>
    </svg>
  );
}

/* ── ภาพของสถานะอื่นๆ: ลายเดียวกับ NoDataArt (เงาพื้น · เครื่องหมายลอย) แต่ละแบบมีของประกอบข้างๆ ตามเรื่องของตัวเอง ── */
const OK = 'rgb(var(--ok-500))';
const SURFACE = 'rgb(var(--surface))';
const B = (n: number) => `rgb(var(--brand-${n}))`;
const B300 = B(300);

/** ฉากร่วม: เงาพื้น + เครื่องหมายลอย — วัตถุหลักและของประกอบข้างๆ ของแต่ละแบบใส่เป็น children (ไม่ซ้ำกัน) */
function Scene({ children, className, marks = true }: { children: React.ReactNode; className?: string; marks?: boolean }) {
  return (
    <svg viewBox="0 0 480 400" role="img" aria-hidden className={cn('select-none', className)}>
      <ellipse cx="240" cy="372" rx="196" ry="17" className="fill-brand-100" />
      {children}
      {marks && (
        <>
          <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round">
            <path d="M86 86v14M79 93h14" /><path d="M392 74v18M383 83h18" />
          </g>
          <g className="fill-brand-200"><circle cx="54" cy="170" r="3.5" /><circle cx="438" cy="176" r="3" /><circle cx="350" cy="48" r="3" /></g>
        </>
      )}
    </svg>
  );
}

/** เฟือง (ใช้ใน ErrorArt) */
function Gear({ cx, cy, r, fill }: { cx: number; cy: number; r: number; fill: string }) {
  const tw = r * 0.5, th = r * 0.42;
  return (
    <g fill={fill}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={cx - tw / 2} y={cy - r - th + 2} width={tw} height={th + 2} rx="2" transform={`rotate(${i * 45} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r} />
      <circle cx={cx} cy={cy} r={r * 0.38} fill={SURFACE} />
    </g>
  );
}

/** ใช้ครั้งแรก: การ์ดเปล่าซ้อนกัน + ปุ่มบวก */
function FirstArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="168" y="96" width="176" height="208" rx="16" className="fill-brand-50" transform="rotate(6 256 200)" />
      <rect x="142" y="112" width="184" height="216" rx="16" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <rect x="168" y="146" width="96" height="14" rx="7" className="fill-brand-200" />
      {[180, 208, 236].map((y, i) => <rect key={y} x="168" y={y} width={[132, 110, 124][i]} height="10" rx="5" className="fill-brand-100" />)}
      <rect x="168" y="268" width="70" height="26" rx="13" fill={amberSoft} />
      <circle cx="330" cy="300" r="44" fill={AMBER} />
      <path d="M330 278v44M308 300h44" stroke="#fff" strokeWidth="11" strokeLinecap="round" />
      <path d="M372 236l10-6M384 262h12M362 216l4-11" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      {/* ข้าง: แก้วใส่ดินสอ · เครื่องบินกระดาษ */}
      <rect x="68" y="240" width="10" height="64" rx="2" fill={AMBER} transform="rotate(-9 73 300)" />
      <path d="M68 240l5-14 5 14z" fill={amberSoft} transform="rotate(-9 73 300)" />
      <rect x="90" y="252" width="10" height="52" rx="2" className="fill-brand-500" transform="rotate(11 95 300)" />
      <path d="M90 252l5-14 5 14z" fill={amberSoft} transform="rotate(11 95 300)" />
      <rect x="81" y="232" width="6" height="70" rx="3" fill={folderDark} />
      <path d="M62 302h48l-5 46a8 8 0 0 1-8 7H75a8 8 0 0 1-8-7z" className="fill-brand-200" />
      <rect x="58" y="296" width="56" height="10" rx="5" className="fill-brand-300" />
      <path d="M72 316v26" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
      <path d="M368 150c-18 6-34 2-46-10" fill="none" className="stroke-brand-300" strokeWidth="3.5" strokeDasharray="1 8" strokeLinecap="round" />
      <path d="M372 142l66-28-20 54-14-16z" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" strokeLinejoin="round" />
      <path d="M404 152l34-38" className="stroke-brand-300" strokeWidth="2.5" strokeLinecap="round" />
    </Scene>
  );
}

/** ค้นหาไม่เจอ: รายการจางๆ + แว่นขยายใหญ่ที่มี ? */
function SearchArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <rect x="112" y="104" width="196" height="224" rx="16" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      {[140, 190, 240, 290].map((y) => (
        <g key={y}><circle cx="140" cy={y} r="11" className="fill-brand-100" /><rect x="162" y={y - 6} width="112" height="12" rx="6" className="fill-brand-50" /></g>
      ))}
      <path d="M334 286l48 48" className="stroke-brand-600" strokeWidth="16" strokeLinecap="round" />
      <circle cx="292" cy="234" r="72" fill={amberSoft} fillOpacity=".55" />
      <circle cx="292" cy="234" r="72" fill="none" className="stroke-brand-600" strokeWidth="12" />
      <path d="M252 206c8-18 24-28 44-28" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="6" strokeLinecap="round" />
      <Q x={292} y={222} s={1.15} stroke="currentColor" w={11} />
      {/* ข้าง: กรวยตัวกรอง · ป้ายตัวกรองที่เลือกไว้ */}
      <path d="M44 290h68l-26 32v24l-16 9v-33z" fill={AMBER} strokeLinejoin="round" />
      <path d="M54 296h22" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
      <g>
        <rect x="332" y="70" width="84" height="28" rx="14" className="fill-brand-100" />
        <rect x="346" y="81" width="38" height="6" rx="3" className="fill-brand-300" />
        <path d="M396 79l10 10M406 79l-10 10" className="stroke-brand-400" strokeWidth="3" strokeLinecap="round" />
        <rect x="358" y="108" width="70" height="26" rx="13" fill={amberSoft} />
        <rect x="370" y="118" width="28" height="6" rx="3" fill={folderDark} />
        <path d="M408 116l8 8M416 116l-8 8" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M76 96v14M69 103h14" /></g>
      <circle cx="56" cy="180" r="3.5" className="fill-brand-200" />
    </Scene>
  );
}

/** โหลดไม่สำเร็จ: หน้าต่างเบราว์เซอร์ + สามเหลี่ยมเตือน + รอยร้าว */
function ErrorArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="96" y="96" width="288" height="216" rx="16" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <path d="M96 112a16 16 0 0 1 16-16h256a16 16 0 0 1 16 16v20H96z" className="fill-brand-100" />
      {[118, 134, 150].map((cx) => <circle key={cx} cx={cx} cy="114" r="4" fill={SURFACE} />)}
      <path d="M318 132l-14 34 20 10-16 38" fill="none" className="stroke-brand-200" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M240 166l64 110H176z" fill={WARN} stroke={WARN} strokeWidth="18" strokeLinejoin="round" />
      <rect x="233" y="196" width="14" height="44" rx="7" fill="#fff" />
      <circle cx="240" cy="258" r="8" fill="#fff" />
      <rect x="132" y="290" width="70" height="10" rx="5" className="fill-brand-50" />
      <rect x="280" y="290" width="70" height="10" rx="5" className="fill-brand-50" />
      {/* ข้าง: เฟือง · กรวยจราจร (กำลังซ่อม) */}
      <Gear cx={58} cy={318} r={24} fill={B300} />
      <Gear cx={100} cy={346} r={14} fill={amberSoft} />
      <rect x="380" y="342" width="60" height="10" rx="3" fill={folderDark} />
      <path d="M392 344l14-62h8l14 62z" fill={AMBER} />
      <path d="M402 300h16l2 9h-20z" fill="#fff" opacity=".85" />
      <path d="M397.4 320h25.2l2.2 10h-29.6z" fill="#fff" opacity=".85" />
    </Scene>
  );
}

/** ออฟไลน์: สัญญาณ Wi-Fi ถูกขีดฆ่า + เมฆ */
function OfflineArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <path d="M150 168a34 34 0 0 1 8-66 46 46 0 0 1 86-8 34 34 0 0 1 16 66z" className="fill-brand-50" />
      <g fill="none" strokeLinecap="round">
        <path d="M128 250a160 160 0 0 1 224 0" className="stroke-brand-200" strokeWidth="18" />
        <path d="M168 286a104 104 0 0 1 144 0" className="stroke-brand-300" strokeWidth="18" />
        <path d="M206 320a50 50 0 0 1 68 0" stroke={folderDark} strokeWidth="18" />
      </g>
      <circle cx="240" cy="346" r="12" fill={AMBER} />
      <path d="M150 196l180 150" stroke={WARN} strokeWidth="16" strokeLinecap="round" />
      <path d="M150 196l180 150" stroke={SURFACE} strokeWidth="5" strokeLinecap="round" strokeOpacity=".35" />
      {/* ข้าง: ปลั๊กหลุด · เราเตอร์ไฟแดง */}
      <path d="M28 354c30 0 40-22 64-20" fill="none" className="stroke-brand-300" strokeWidth="6" strokeLinecap="round" />
      <rect x="88" y="322" width="30" height="24" rx="6" fill={amberSoft} />
      <path d="M118 328h10M118 340h10" stroke={folderDark} strokeWidth="4" strokeLinecap="round" />
      <path d="M134 318l6-6M138 334h8" className="stroke-brand-300" strokeWidth="3" strokeLinecap="round" />
      <path d="M386 318l-8-30M428 318l8-30" className="stroke-brand-300" strokeWidth="5" strokeLinecap="round" />
      <rect x="368" y="316" width="78" height="32" rx="9" className="fill-brand-200" />
      <circle cx="386" cy="332" r="4.5" fill={WARN} /><circle cx="401" cy="332" r="4" fill={SURFACE} opacity=".7" /><circle cx="415" cy="332" r="4" fill={SURFACE} opacity=".7" />
    </Scene>
  );
}

/** ไม่มีสิทธิ์: แม่กุญแจ + โล่ด้านหลัง */
function LockedArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <path d="M240 84l104 38v74c0 72-46 118-104 140-58-22-104-68-104-140v-74z" className="fill-brand-50" />
      <path d="M196 214v-38a44 44 0 0 1 88 0v38" fill="none" className="stroke-brand-400" strokeWidth="20" strokeLinecap="round" />
      <rect x="166" y="206" width="148" height="122" rx="22" fill={AMBER} />
      <path d="M166 290h148v16a22 22 0 0 1-22 22H188a22 22 0 0 1-22-22z" fill={folderDark} opacity=".5" />
      <circle cx="240" cy="254" r="15" fill="#fff" />
      <rect x="233" y="258" width="14" height="36" rx="7" fill="#fff" />
      {/* ข้าง: กุญแจตกพื้น · ป้ายห้ามเข้า */}
      <circle cx="62" cy="336" r="13" fill="none" stroke={AMBER} strokeWidth="7" />
      <path d="M75 336h50M110 336v11M120 336v8" stroke={AMBER} strokeWidth="7" strokeLinecap="round" />
      <path d="M410 354v-70" className="stroke-brand-300" strokeWidth="6" strokeLinecap="round" />
      <circle cx="410" cy="272" r="27" fill={WARN} />
      <rect x="395" y="268" width="30" height="8" rx="4" fill="#fff" />
    </Scene>
  );
}

/**
 * ดาวเสาร์ (ใช้ใน NotFoundArt · UfoArt): วงแหวนแบ่งครึ่ง — ครึ่งหลังวาดก่อนดาว (ถูกบัง) ครึ่งหน้าวาดทับ
 * ตัวดาวมีแถบพาดขนานวงแหวน เงาล่างขวา แสงบนซ้าย
 */
function Saturn({ cx, cy, r, tilt = -14 }: { cx: number; cy: number; r: number; tilt?: number }) {
  const id = useId();
  const rx = r * 1.8, ry = r * 0.42;
  const ring = (half: 'back' | 'front') => (
    <g clipPath={`url(#${id}-${half})`}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" className="stroke-brand-500" strokeWidth={r * 0.17} />
      <ellipse cx={cx} cy={cy} rx={rx * 0.83} ry={ry * 0.74} fill="none" className="stroke-brand-300" strokeWidth={r * 0.09} />
    </g>
  );
  const bands: [number, number, string, number][] = [[-0.62, 0.14, folderDark, 0.22], [-0.3, 0.2, amberSoft, 0.7], [0.08, 0.1, folderDark, 0.18], [0.42, 0.22, amberSoft, 0.55]];
  return (
    <g transform={`rotate(${tilt} ${cx} ${cy})`}>
      <clipPath id={`${id}-back`}><rect x={cx - rx * 1.3} y={cy - ry * 2.5} width={rx * 2.6} height={ry * 2.5} /></clipPath>
      <clipPath id={`${id}-front`}><rect x={cx - rx * 1.3} y={cy} width={rx * 2.6} height={ry * 2.5} /></clipPath>
      <clipPath id={`${id}-p`}><circle cx={cx} cy={cy} r={r} /></clipPath>
      {ring('back')}
      <circle cx={cx} cy={cy} r={r} fill={AMBER} />
      <g clipPath={`url(#${id}-p)`}>
        {bands.map(([o, h, c, op]) => <rect key={o} x={cx - r} y={cy + o * r} width={r * 2} height={h * r} fill={c} opacity={op} />)}
        <circle cx={cx + r * 0.6} cy={cy + r * 0.45} r={r * 0.95} fill={folderDark} opacity=".22" />
        <ellipse cx={cx} cy={cy + ry * 0.35} rx={rx * 0.9} ry={ry * 0.55} fill={folderDark} opacity=".18" />
      </g>
      <path d={`M${cx - r * 0.72} ${cy - r * 0.2}a${r * 0.75} ${r * 0.75} 0 0 1 ${r * 0.5} ${-r * 0.5}`} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth={r * 0.1} strokeLinecap="round" />
      {ring('front')}
    </g>
  );
}

/** ดาวเทียม (ใช้ใน NotFoundArt · SatelliteArt): ตัวหุ้มฟอยล์ทอง แผงโซลาร์แบ่งช่อง จานรับสัญญาณ เสาอากาศมีไฟ */
function Satellite({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) {
  const panel = (px: number) => (
    <g>
      <rect x={px} y="-13" width="50" height="26" rx="3" className="fill-brand-300" />
      <g stroke={SURFACE} strokeOpacity=".75" strokeWidth="1.6">
        {[1, 2, 3].map((i) => <path key={i} d={`M${px + i * 12.5} -13v26`} />)}
        <path d={`M${px} 0h50`} />
      </g>
      <path d={`M${px + 6} 13l14-26h8l-14 26z`} fill="#fff" opacity=".25" />
      <rect x={px} y="-13" width="50" height="26" rx="3" fill="none" className="stroke-brand-400" strokeWidth="2" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M-30 0h-6M30 0h6" className="stroke-brand-400" strokeWidth="4" strokeLinecap="round" />
      {panel(-86)}
      {panel(36)}
      {/* เสาอากาศล่าง */}
      <path d="M0 20v12" className="stroke-brand-400" strokeWidth="3" strokeLinecap="round" />
      <circle cx="0" cy="34" r="3" className="fill-brand-400" />
      {/* ตัว */}
      <rect x="-20" y="-22" width="40" height="44" rx="7" fill={AMBER} />
      <path d="M4 -22h9a7 7 0 0 1 7 7v30a7 7 0 0 1-7 7H4z" fill={folderDark} opacity=".45" />
      <rect x="-20" y="-4" width="40" height="8" fill={folderBack} />
      <circle cx="-8" cy="-12" r="4" className="fill-brand-500" /><circle cx="-9" cy="-13" r="1.4" fill="#fff" opacity=".8" />
      <path d="M-15 10v6" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />
      {/* จาน + เสาอากาศมีไฟ */}
      <path d="M0 -22v-8" className="stroke-brand-400" strokeWidth="3" />
      <path d="M-17 -32a17 8 0 0 0 34 0z" fill={SURFACE} className="stroke-brand-300" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M0 -34v-12" className="stroke-brand-400" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="0" cy="-48" r="7" fill={WARN} opacity=".25" />
      <circle cx="0" cy="-48" r="3.5" fill={WARN} />
      <path d="M-8 -58a12 12 0 0 1 16 0M-14 -65a21 21 0 0 1 28 0" fill="none" className="stroke-brand-300" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

/** ไม่พบหน้า: 4 · ดาวมีวงแหวน · 4 */
function NotFoundArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      {/* ข้าง: จันทร์เสี้ยว · ดาวเทียม · ดาว · หินบนพื้น */}
      <path d="M96 64a30 30 0 1 0 30 42 24 24 0 1 1-30-42z" fill={amberSoft} />
      <Satellite x={390} y={102} rot={-20} s={0.78} />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round">
        <path d="M188 84v14M181 91h14" /><path d="M306 70v10M301 75h10" /><path d="M442 210v12M436 216h12" /><path d="M36 214v12M30 220h12" />
      </g>
      <g className="fill-brand-200"><circle cx="150" cy="130" r="3" /><circle cx="330" cy="136" r="3" /><circle cx="250" cy="60" r="2.5" /></g>
      <path d="M58 358c4-16 32-16 36 0z" className="fill-brand-200" /><path d="M96 360c2-9 16-9 18 0z" className="fill-brand-300" />
      <path d="M378 358c4-18 36-18 40 0z" className="fill-brand-200" /><path d="M418 360c2-9 15-9 17 0z" className="fill-brand-300" />
      <text x="118" y="270" textAnchor="middle" fontSize="140" fontWeight="700" className="fill-brand-200 font-display">4</text>
      <text x="362" y="270" textAnchor="middle" fontSize="140" fontWeight="700" className="fill-brand-200 font-display">4</text>
      <Saturn cx={240} cy={236} r={50} tilt={-14} />
    </Scene>
  );
}

/** ทำครบแล้ว: คลิปบอร์ดที่ติ๊กครบ + วงกลมถูก + กระดาษโปรย */
function DoneArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="144" y="104" width="180" height="224" rx="16" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <rect x="196" y="90" width="76" height="30" rx="10" className="fill-brand-300" />
      {[156, 206, 256].map((y) => (
        <g key={y}>
          <rect x="168" y={y} width="26" height="26" rx="7" fill={OK} fillOpacity=".18" />
          <path d={`M174 ${y + 13}l6 6 10-12`} fill="none" stroke={OK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="206" y={y + 8} width="92" height="10" rx="5" className="fill-brand-100" />
        </g>
      ))}
      <circle cx="326" cy="300" r="44" fill={OK} />
      <path d="M306 300l14 14 26-28" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <g>
        <rect x="372" y="206" width="12" height="6" rx="2" fill={AMBER} transform="rotate(30 378 209)" />
        <rect x="110" y="120" width="12" height="6" rx="2" fill={OK} transform="rotate(-25 116 123)" />
        <rect x="356" y="128" width="10" height="5" rx="2" className="fill-brand-400" transform="rotate(60 361 130)" />
        <circle cx="128" cy="260" r="4" fill={AMBER} />
      </g>
      {/* ข้าง: ถ้วยรางวัล · พลุกระดาษ */}
      <path d="M58 272h8a10 10 0 0 0 0 20M106 272h-8a10 10 0 0 1 0 20" fill="none" stroke={AMBER} strokeWidth="5" />
      <path d="M62 264h40v22a20 20 0 0 1-40 0z" fill={AMBER} />
      <path d="M72 272v14" stroke="#fff" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
      <rect x="78" y="304" width="8" height="18" fill={folderDark} />
      <rect x="66" y="320" width="32" height="10" rx="3" fill={folderDark} />
      <rect x="58" y="330" width="48" height="16" rx="4" className="fill-brand-200" />
      <path d="M446 268L404 232l17-19z" className="fill-brand-500" />
      <path d="M432 256l-14-12M440 246l-10-9" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
      <path d="M406 222c-12-12 2-22-8-36" fill="none" stroke={AMBER} strokeWidth="4" strokeLinecap="round" />
      <path d="M416 214c0-16 14-18 12-34" fill="none" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      <circle cx="392" cy="196" r="4" fill={OK} /><circle cx="440" cy="190" r="3.5" fill={AMBER} />
    </Scene>
  );
}

/** ไม่มีการแจ้งเตือน: กระดิ่งหลับ z z z */
function QuietArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <circle cx="240" cy="226" r="112" className="fill-brand-50" />
      <circle cx="240" cy="128" r="12" fill={folderDark} />
      <path d="M176 290h128l-16-24v-58a48 48 0 0 0-96 0v58z" fill={AMBER} stroke={AMBER} strokeWidth="10" strokeLinejoin="round" />
      <path d="M192 274h96" stroke={folderDark} strokeWidth="6" strokeLinecap="round" opacity=".5" />
      <circle cx="240" cy="306" r="15" fill={folderDark} />
      <path d="M212 206c2-14 10-22 22-26" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="6" strokeLinecap="round" />
      <g className="fill-brand-300 font-display" fontWeight="700">
        <text x="318" y="168" fontSize="34">z</text><text x="346" y="138" fontSize="26">z</text><text x="368" y="114" fontSize="20">z</text>
      </g>
      {/* ข้าง: แก้วกาแฟมีไอ · มือถือโหมดห้ามรบกวน */}
      <path d="M68 292c-6-8 6-12 0-22M84 292c-6-8 6-12 0-22" fill="none" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      <path d="M100 314h6a10 10 0 0 1 0 20h-6" fill="none" className="stroke-brand-200" strokeWidth="6" />
      <path d="M54 304h46v36a12 12 0 0 1-12 12H66a12 12 0 0 1-12-12z" className="fill-brand-200" />
      <rect x="52" y="300" width="50" height="8" rx="4" className="fill-brand-300" />
      <g transform="rotate(-10 408 330)">
        <rect x="378" y="312" width="60" height="38" rx="9" className="fill-brand-300" />
        <rect x="384" y="318" width="48" height="26" rx="5" fill={SURFACE} opacity=".9" />
        <path d="M406 322a9 9 0 1 0 9 13 7 7 0 1 1-9-13z" fill={AMBER} />
      </g>
    </Scene>
  );
}

/* ── ภาพทางเลือก (ไม่ผูกกับ kind) — ส่วนใหญ่ใช้กับ "เริ่มต้น/ยังไม่มีรายการ" เลือกผ่าน prop `art` ── */
const Plus = ({ x, y, r = 12, w = 8, color = '#fff' }: { x: number; y: number; r?: number; w?: number; color?: string }) => (
  <path d={`M${x} ${y - r}v${r * 2}M${x - r} ${y}h${r * 2}`} stroke={color} strokeWidth={w} strokeLinecap="round" />
);

/** art="slot" — บอร์ดว่างมีช่องรอ การ์ดใบแรกกำลังลอยลงช่อง + ปุ่มบวกที่มีเคอร์เซอร์กด */
function SlotArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="112" y="84" width="256" height="252" rx="22" className="fill-brand-50" />
      <path d="M112 106a22 22 0 0 1 22-22h212a22 22 0 0 1 22 22v18H112z" className="fill-brand-100" />
      {[136, 150, 164].map((cx) => <circle key={cx} cx={cx} cy="104" r="4.5" fill={SURFACE} />)}
      <rect x="262" y="97" width="86" height="14" rx="7" fill={SURFACE} opacity=".8" />
      {/* ช่องว่างรอรายการแรก */}
      <rect x="136" y="148" width="208" height="70" rx="14" fill={SURFACE} fillOpacity=".55" className="stroke-brand-300" strokeWidth="3" strokeDasharray="10 8" />
      <circle cx="240" cy="183" r="15" className="fill-brand-100" />
      <Plus x={240} y={183} r={7} w={3.5} color={B(400)} />
      <rect x="136" y="234" width="208" height="38" rx="12" className="fill-brand-100" opacity=".6" />
      <rect x="136" y="284" width="208" height="38" rx="12" className="fill-brand-100" opacity=".3" />
      {/* เส้นทางที่การ์ดลอยมา */}
      <path d="M200 70c-38 6-56 34-48 66" fill="none" className="stroke-brand-300" strokeWidth="4" strokeDasharray="1 10" strokeLinecap="round" />
      <path d="M144 128l8 10 10-7" fill="none" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* การ์ดใบแรก */}
      <g transform="translate(296 62) rotate(-9)">
        <rect x="-82" y="-26" width="176" height="64" rx="14" className="fill-brand-200" opacity=".55" />
        <rect x="-88" y="-32" width="176" height="64" rx="14" fill={SURFACE} className="stroke-brand-100" strokeWidth="3" />
        <circle cx="-58" cy="0" r="16" fill={AMBER} />
        <path d="M-64 0l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="-32" y="-14" width="84" height="10" rx="5" className="fill-brand-200" />
        <rect x="-32" y="4" width="52" height="8" rx="4" className="fill-brand-100" />
        <rect x="30" y="2" width="38" height="12" rx="6" fill={amberSoft} />
      </g>
      <path d="M398 40l14-6M402 60h16M394 80l12 6" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      {/* ปุ่มบวก + เคอร์เซอร์ */}
      <circle cx="352" cy="316" r="36" fill={AMBER} stroke={SURFACE} strokeWidth="6" />
      <Plus x={352} y={316} r={15} w={9} />
      <path d="M306 266l8 8M296 290h11M330 256l-2 11" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      <path d="M372 330v34l9-8 7 15 8-4-7-14h12z" className="fill-brand-600" stroke={SURFACE} strokeWidth="3" strokeLinejoin="round" />
      {/* ข้าง: กองการ์ดดัชนี + คลิปหนีบ */}
      <rect x="40" y="316" width="64" height="38" rx="6" className="fill-brand-100" transform="rotate(-8 72 335)" />
      <g transform="rotate(6 76 326)">
        <rect x="44" y="306" width="64" height="38" rx="6" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
        <rect x="54" y="318" width="34" height="6" rx="3" className="fill-brand-200" /><rect x="54" y="330" width="22" height="5" rx="2.5" className="fill-brand-100" />
        <path d="M96 298v20a5 5 0 0 1-10 0v-14" fill="none" className="stroke-brand-400" strokeWidth="3" strokeLinecap="round" />
      </g>
    </Scene>
  );
}

/** art="seedling" — ต้นกล้าในกระถาง + บัวรดน้ำ + ป้ายบวก (เริ่มปลูกสิ่งใหม่) */
function SeedlingArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <circle cx="240" cy="214" r="124" className="fill-brand-50" />
      {/* บัวรดน้ำ */}
      <g transform="rotate(24 130 112)">
        <path d="M100 82c0-28 50-28 50 0" fill="none" stroke={folderDark} strokeWidth="9" strokeLinecap="round" />
        <path d="M156 100l46-16" stroke={AMBER} strokeWidth="11" strokeLinecap="round" />
        <rect x="196" y="72" width="20" height="20" rx="5" fill={folderDark} transform="rotate(-20 206 82)" />
        <path d="M92 86h70v46a12 12 0 0 1-12 12h-46a12 12 0 0 1-12-12z" fill={AMBER} />
        <rect x="102" y="96" width="12" height="36" rx="6" fill="#fff" opacity=".35" />
      </g>
      <g className="fill-brand-300">
        {[[214, 140], [226, 160], [206, 166]].map(([x, y]) => <path key={x} d={`M${x} ${y - 8}c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z`} />)}
      </g>
      {/* ต้น */}
      <path d="M240 258c0-34-6-60 2-104" fill="none" className="stroke-brand-500" strokeWidth="7" strokeLinecap="round" />
      <path d="M238 218c-34 2-60-18-66-50 36-4 62 14 66 50z" className="fill-brand-500" />
      <path d="M238 218c-18-14-36-30-66-50" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      <path d="M241 188c4-34 30-56 64-56-2 34-28 56-64 56z" fill={amberSoft} />
      <path d="M241 188c18-20 38-40 64-56" fill="none" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />
      <path d="M243 158c-12-12-12-28 0-40 12 12 12 28 0 40z" className="fill-brand-400" />
      <path d="M268 112l8-8M214 106l-8-8M282 134h10" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      {/* ป้ายปักดิน */}
      <path d="M284 262v-36" stroke={folderDark} strokeWidth="4" strokeLinecap="round" />
      <rect x="264" y="204" width="40" height="26" rx="6" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
      <Plus x={284} y={217} r={6} w={3.5} color={AMBER} />
      {/* กระถาง */}
      <path d="M194 258c12-10 80-10 92 0z" className="fill-brand-400" />
      <path d="M188 274h104l-10 64a14 14 0 0 1-14 12h-56a14 14 0 0 1-14-12z" fill={AMBER} />
      <path d="M248 274h44l-10 64a14 14 0 0 1-14 12h-20z" fill={folderDark} opacity=".4" />
      <rect x="178" y="256" width="124" height="26" rx="10" fill={folderDark} />
      <path d="M196 265h44" stroke="#fff" strokeOpacity=".45" strokeWidth="5" strokeLinecap="round" />
      <path d="M204 292v36" stroke="#fff" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" />
      {/* ข้าง: ซองเมล็ด · เกรียงปักดิน */}
      <g transform="rotate(-10 76 312)">
        <rect x="50" y="276" width="54" height="72" rx="6" fill={amberSoft} />
        <rect x="50" y="276" width="54" height="11" rx="4" fill={folderDark} opacity=".6" />
        <ellipse cx="77" cy="318" rx="10" ry="14" className="fill-brand-500" />
        <path d="M77 306v24" className="stroke-brand-200" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <ellipse cx="116" cy="352" rx="4" ry="6" className="fill-brand-400" transform="rotate(40 116 352)" />
      <ellipse cx="128" cy="346" rx="3.5" ry="5" className="fill-brand-400" transform="rotate(-30 128 346)" />
      <g transform="rotate(18 412 320)">
        <path d="M398 304c0 26 8 40 14 52 6-12 14-26 14-52z" className="fill-brand-200" />
        <rect x="409" y="286" width="6" height="20" className="fill-brand-300" />
        <rect x="404" y="244" width="16" height="44" rx="8" fill={AMBER} />
      </g>
    </Scene>
  );
}

/** art="rocket" — จรวดออกตัว + ควัน + เส้นความเร็ว (เริ่มต้นใช้งาน) */
function RocketArt({ className }: { className?: string }) {
  const clip = useId();
  const body = 'M240 86c38 30 50 92 38 178h-76c-12-86 0-148 38-178z';
  return (
    <Scene className={className}>
      <circle cx="240" cy="210" r="124" className="fill-brand-50" />
      <g className="fill-brand-100">
        <circle cx="150" cy="316" r="30" /><circle cx="190" cy="336" r="22" /><circle cx="118" cy="342" r="20" /><circle cx="204" cy="304" r="16" />
      </g>
      <g className="fill-brand-200" opacity=".7"><circle cx="134" cy="300" r="12" /><circle cx="172" cy="326" r="9" /></g>
      <path d="M176 196l-22 28M196 166l-16 20M330 256l-22 28M312 292l-14 18" className="stroke-brand-300" strokeWidth="5" strokeLinecap="round" />
      <g transform="rotate(38 240 200)">
        <path d="M220 266c0 34 10 52 20 70 10-18 20-36 20-70z" fill={AMBER} />
        <path d="M231 266c0 22 4 34 9 46 5-12 9-24 9-46z" fill="#fff" opacity=".7" />
        <path d="M207 206c-24 10-34 34-32 62l34-18z" className="fill-brand-500" />
        <path d="M273 206c24 10 34 34 32 62l-34-18z" className="fill-brand-500" />
        <clipPath id={clip}><path d={body} /></clipPath>
        <path d={body} fill={SURFACE} />
        <g clipPath={`url(#${clip})`}>
          <rect x="190" y="80" width="100" height="56" className="fill-brand-500" />
          <rect x="190" y="226" width="100" height="12" className="fill-brand-100" />
          <rect x="250" y="80" width="40" height="190" className="fill-brand-200" opacity=".35" />
        </g>
        <path d={body} fill="none" className="stroke-brand-200" strokeWidth="4" />
        <circle cx="240" cy="176" r="21" className="fill-brand-300" stroke={AMBER} strokeWidth="7" />
        <path d="M229 172a13 13 0 0 1 11-10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85" />
        <rect x="235" y="232" width="10" height="44" rx="5" className="fill-brand-500" />
        <path d="M214 264h52l-6 12h-40z" className="fill-brand-400" />
      </g>
      <path d="M360 132l6 6M348 104h10" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      {/* ข้าง: ดาวเสาร์ */}
      <Saturn cx={404} cy={300} r={22} tilt={-18} />
    </Scene>
  );
}

/** art="box" — กล่องเพิ่งเปิด การ์ดเด้งออกมา + วงบวก */
function BoxArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      {/* ฝาหลัง + ด้านในกล่อง */}
      <path d="M174 212l16-44h100l16 44z" fill={folderBack} />
      <path d="M150 238l24-26h132l24 26z" fill={folderDark} />
      {/* การ์ดเด้งออก */}
      <g transform="translate(204 176) rotate(-16)">
        <rect x="-44" y="-58" width="88" height="140" rx="10" fill={SURFACE} className="stroke-brand-100" strokeWidth="3" />
        <circle cx="0" cy="-28" r="13" fill={amberSoft} />
        <rect x="-26" y="-6" width="52" height="8" rx="4" className="fill-brand-200" />
        <rect x="-20" y="8" width="40" height="7" rx="3.5" className="fill-brand-100" />
      </g>
      <g transform="translate(278 166) rotate(13)">
        <rect x="-44" y="-58" width="88" height="140" rx="10" fill={SURFACE} className="stroke-brand-100" strokeWidth="3" />
        {[-36, -16, 4].map((y) => (
          <g key={y}><rect x="-30" y={y} width="12" height="12" rx="3" className="fill-brand-100" /><rect x="-12" y={y + 2} width="40" height="8" rx="4" className="fill-brand-50" /></g>
        ))}
      </g>
      {/* ปีกกล่อง */}
      <path d="M150 238l24-26-50-12-26 28z" fill={amberSoft} />
      <path d="M330 238l-24-26 50-12 26 28z" fill={amberSoft} />
      {/* ด้านหน้ากล่อง */}
      <path d="M150 238h180v90a12 12 0 0 1-12 12H162a12 12 0 0 1-12-12z" fill={AMBER} />
      <path d="M262 238h68v90a12 12 0 0 1-12 12h-56z" fill={folderDark} opacity=".35" />
      <rect x="226" y="238" width="28" height="44" fill="#fff" opacity=".25" />
      <rect x="170" y="292" width="54" height="30" rx="5" fill={SURFACE} opacity=".9" />
      <rect x="178" y="300" width="30" height="5" rx="2.5" className="fill-brand-200" /><rect x="178" y="310" width="20" height="5" rx="2.5" className="fill-brand-100" />
      {/* วงบวก + ประกาย */}
      <circle cx="240" cy="84" r="28" className="fill-brand-500" stroke={SURFACE} strokeWidth="5" />
      <Plus x={240} y={84} r={11} w={7} />
      <path d="M196 70l-10-6M194 96l-12 4M284 70l10-6M286 96l12 4" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      <rect x="140" y="136" width="12" height="6" rx="2" fill={AMBER} transform="rotate(-30 146 139)" />
      <rect x="338" y="130" width="12" height="6" rx="2" className="fill-brand-400" transform="rotate(40 344 133)" />
      <circle cx="354" cy="178" r="4" fill={AMBER} /><circle cx="126" cy="176" r="3.5" className="fill-brand-300" />
      {/* ข้าง: ม้วนเทป · กล่องเล็กที่ยังไม่เปิด */}
      <path d="M96 336h26l-4 7h-22z" fill={amberSoft} />
      <circle cx="74" cy="334" r="24" fill={AMBER} />
      <circle cx="74" cy="334" r="11" fill={SURFACE} />
      <path d="M58 322a20 20 0 0 1 10-8" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M370 314l12-12h58l-12 12z" fill={amberSoft} />
      <path d="M428 314l12-12v40l-12 12z" fill={folderDark} />
      <rect x="370" y="314" width="58" height="40" rx="3" fill={folderBack} />
      <rect x="393" y="314" width="12" height="40" fill="#fff" opacity=".3" />
    </Scene>
  );
}

/** art="paper" — กระดาษเปล่ากำลังเขียนบรรทัดแรก + ดินสอ + โน้ตแปะ */
function PaperArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="172" y="92" width="180" height="236" rx="14" className="fill-brand-100" transform="rotate(7 262 210)" />
      <path d="M136 100a14 14 0 0 1 14-14h122l40 40v198a14 14 0 0 1-14 14H150a14 14 0 0 1-14-14z" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <path d="M272 86v26a14 14 0 0 0 14 14h26z" className="fill-brand-100" />
      <rect x="160" y="122" width="70" height="14" rx="7" fill={AMBER} />
      <path d="M240 129h32" className="stroke-brand-200" strokeWidth="4" strokeDasharray="1 9" strokeLinecap="round" />
      {[166, 206, 246, 286].map((y, i) => (
        <g key={y}>
          <rect x="160" y={y} width="20" height="20" rx="6" fill="none" className={i ? 'stroke-brand-100' : 'stroke-brand-300'} strokeWidth="3" />
          {i === 0
            ? <path d={`M192 ${y + 10}h54`} className="stroke-brand-300" strokeWidth="5" strokeLinecap="round" />
            : <path d={`M192 ${y + 10}h${[96, 80, 90][i - 1]}`} className="stroke-brand-100" strokeWidth="4" strokeDasharray="1 9" strokeLinecap="round" />}
        </g>
      ))}
      {/* โน้ตแปะ */}
      <g transform="rotate(-10 120 132)">
        <rect x="90" y="102" width="60" height="60" rx="6" fill={amberSoft} />
        <path d="M90 108a6 6 0 0 1 6-6h48a6 6 0 0 1 6 6v8H90z" fill={folderDark} opacity=".5" />
        <Plus x={120} y={136} r={9} w={5} color={B(600)} />
      </g>
      {/* ดินสอ ปลายแตะท้ายบรรทัดแรก */}
      <g transform="translate(250 178) rotate(-40)">
        <path d="M0 0L36 -13v26z" fill={amberSoft} />
        <path d="M0 0l11-4v8z" className="fill-brand-600" />
        <rect x="36" y="-13" width="118" height="26" fill={AMBER} />
        <rect x="36" y="-13" width="118" height="8" fill="#fff" opacity=".3" />
        <rect x="36" y="5" width="118" height="8" fill={folderDark} opacity=".5" />
        <rect x="154" y="-13" width="16" height="26" className="fill-brand-200" />
        <path d="M170 -13h16a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8h-16z" fill={WARN} opacity=".7" />
      </g>
      {/* ข้าง: ยางลบ + เศษ · ไม้บรรทัด */}
      <g transform="rotate(-14 80 334)">
        <rect x="52" y="322" width="58" height="26" rx="6" fill={WARN} opacity=".55" />
        <rect x="52" y="322" width="22" height="26" rx="6" className="fill-brand-200" />
      </g>
      <path d="M118 346c4-6 10-2 8 3M130 340c5-4 9 1 5 5" fill="none" stroke={folderDark} strokeWidth="2.5" strokeLinecap="round" />
      <g transform="rotate(-6 404 338)">
        <rect x="356" y="328" width="96" height="20" rx="3" fill={amberSoft} />
        <path d={Array.from({ length: 10 }, (_, i) => `M${364 + i * 9} 328v${i % 2 ? 5 : 9}`).join('')} stroke={folderDark} strokeWidth="2" />
      </g>
    </Scene>
  );
}

/** art="blocks" — บล็อกตัวต่อ ช่องบนสุดยังว่าง (เส้นประ) บล็อกใหม่กำลังลอยมาวาง */
function Cube({ x, y, s = 56, top, left, right }: { x: number; y: number; s?: number; top: string; left: string; right: string }) {
  const w = s * 0.866, h = s / 2;
  return (
    <g>
      <path d={`M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}z`} fill={top} />
      <path d={`M${x - w} ${y}L${x} ${y + h}V${y + h + s}L${x - w} ${y + s}z`} fill={left} />
      <path d={`M${x + w} ${y}L${x} ${y + h}V${y + h + s}L${x + w} ${y + s}z`} fill={right} />
    </g>
  );
}
function GhostCube({ x, y, s = 56 }: { x: number; y: number; s?: number }) {
  const w = s * 0.866, h = s / 2;
  return (
    <g fill="none" className="stroke-brand-300" strokeWidth="3" strokeDasharray="8 7" strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${x} ${y - h}L${x + w} ${y}V${y + s}L${x} ${y + h + s}L${x - w} ${y + s}V${y}z`} className="fill-brand-50 stroke-brand-300" fillOpacity=".7" />
      <path d={`M${x - w} ${y}L${x} ${y + h}L${x + w} ${y}M${x} ${y + h}V${y + h + s}`} />
    </g>
  );
}
function BlocksArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <circle cx="240" cy="226" r="118" className="fill-brand-50" />
      <Cube x={192} y={214} top={B(100)} left={B(200)} right={B(300)} />
      <Cube x={240.5} y={242} top={B(300)} left={B(500)} right={B(600)} />
      <Cube x={289} y={270} top={B(100)} left={B(200)} right={B(300)} />
      <GhostCube x={240.5} y={186} />
      <Plus x={240.5} y={186} r={8} w={4} color={B(400)} />
      <path d="M326 130c-24 4-40 16-50 34" fill="none" className="stroke-brand-300" strokeWidth="4" strokeDasharray="1 10" strokeLinecap="round" />
      <g transform="rotate(14 352 118)">
        <Cube x={352} y={96} s={52} top={amberSoft} left={AMBER} right={folderDark} />
        <Plus x={352} y={96} r={8} w={4.5} />
      </g>
      <path d="M408 92l18-8M414 118h20M406 142l16 6" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      {/* ข้าง: ลูกบอล · ตัวต่อสามเหลี่ยม */}
      <circle cx="80" cy="328" r="26" className="fill-brand-500" />
      <path d="M56 320c16 9 32 9 48 0" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="6" />
      <path d="M66 312a18 18 0 0 1 10-8" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" />
      <path d="M388 354l28-52 28 52z" fill={AMBER} />
      <path d="M416 302l28 52h-28z" fill={folderDark} opacity=".55" />
    </Scene>
  );
}

/* ── ภาพทางเลือกของ "ค้นไม่เจอ" (ใช้กับ kind="search") ── */

/** art="binoculars" — กล้องส่องทางไกลตัวใหญ่ ด้านหลังเป็นวิวว่างเปล่า (เมฆมี ?) · ป้ายบอกทาง · เข็มทิศ */
function BinocularsArt({ className }: { className?: string }) {
  const clip = useId();
  const barrel = (x: number) => (
    <g>
      <rect x={x + 12} y="186" width="46" height="26" rx="9" className="fill-brand-600" />
      <path d={`M${x + 18} 192h34`} stroke="#fff" strokeOpacity=".25" strokeWidth="3" strokeLinecap="round" />
      <rect x={x} y="206" width="70" height="122" rx="24" className="fill-brand-500" />
      <path d={`M${x + 46} 210h2a22 22 0 0 1 22 22v72a24 24 0 0 1-24 24h0z`} className="fill-brand-600" opacity=".45" />
      <path d={`M${x + 14} 228v40`} stroke="#fff" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" />
      <circle cx={x + 35} cy="300" r="32" className="fill-brand-600" />
      <circle cx={x + 35} cy="300" r="25" className="fill-brand-200" />
      <path d={`M${x + 12} 300a23 23 0 0 0 46 0c-10 8-34 8-46 0z`} fill={amberSoft} />
      <path d={`M${x + 22} 288a15 15 0 0 1 12-9`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <circle cx={x + 46} cy="292" r="3" fill="#fff" opacity=".8" />
    </g>
  );
  return (
    <Scene className={className}>
      {/* วิวที่ส่องเห็น: ฟ้า ภูเขา นก เมฆ ? */}
      <clipPath id={clip}><circle cx="240" cy="168" r="122" /></clipPath>
      <circle cx="240" cy="168" r="122" className="fill-brand-50" />
      <g clipPath={`url(#${clip})`}>
        <circle cx="330" cy="104" r="20" fill={amberSoft} />
        <path d="M110 214l52-52 40 34 48-58 70 76z" className="fill-brand-100" />
        <path d="M232 152l18-14 14 18z" fill={SURFACE} opacity=".8" />
        <path d="M100 236c50-26 110-26 160-6 50-20 110-22 140-6v90H100z" className="fill-brand-200" opacity=".55" />
        <path d="M176 112l7 5 7-5M196 100l5 4 5-4" fill="none" className="stroke-brand-300" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M150 104c-2-14 12-22 24-14 6-14 30-14 34 2 12-2 18 12 10 20h-62c-8 0-8-8-6-8z" fill={SURFACE} />
      <Q x={188} y={92} s={0.42} stroke={B(300)} w={12} />
      {/* สายคล้อง */}
      <path d="M156 210c-30 30-40 80-10 110M324 210c30 30 40 80 10 110" fill="none" className="stroke-brand-300" strokeWidth="5" strokeLinecap="round" />
      {/* กล้อง */}
      {barrel(152)}
      {barrel(258)}
      <rect x="218" y="226" width="44" height="40" rx="10" className="fill-brand-400" />
      <rect x="226" y="212" width="28" height="18" rx="6" fill={AMBER} />
      <path d="M232 214v14M239 214v14M246 214v14" stroke={folderDark} strokeWidth="2" />
      {/* ข้าง: ป้ายบอกทาง · เข็มทิศ */}
      <path d="M72 358v-104" stroke={folderDark} strokeWidth="7" strokeLinecap="round" />
      <path d="M38 258h54l14 13-14 13H38z" fill={AMBER} />
      <path d="M106 296H52l-14 13 14 13h54z" className="fill-brand-200" />
      <path d="M48 271h34M58 309h36" stroke="#fff" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" />
      <circle cx="408" cy="330" r="28" className="fill-brand-300" />
      <circle cx="408" cy="330" r="21" fill={SURFACE} />
      <path d="M408 312l7 18h-14z" fill={WARN} /><path d="M401 330h14l-7 18z" className="fill-brand-300" />
      <circle cx="408" cy="330" r="3" fill={SURFACE} />
      <rect x="402" y="296" width="12" height="8" rx="3" className="fill-brand-300" />
    </Scene>
  );
}

/** art="searchbar" — ช่องค้นหาที่พิมพ์แล้ว แต่รายการผลลัพธ์ว่าง + ป้าย 0 · ปุ่มคีย์บอร์ด · กระดาษขยำ */
function SearchBarArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="104" y="92" width="272" height="224" rx="18" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <rect x="126" y="114" width="228" height="42" rx="21" className="fill-brand-50 stroke-brand-300" strokeWidth="3" />
      <circle cx="150" cy="133" r="8" fill="none" className="stroke-brand-400" strokeWidth="3" />
      <path d="M156 139l6 6" className="stroke-brand-400" strokeWidth="3" strokeLinecap="round" />
      <rect x="172" y="130" width="90" height="8" rx="4" className="fill-brand-300" />
      <path d="M270 124v20" className="stroke-brand-600" strokeWidth="3" strokeLinecap="round" />
      <path d="M330 129l8 8M338 129l-8 8" className="stroke-brand-300" strokeWidth="3" strokeLinecap="round" />
      <rect x="126" y="168" width="228" height="126" rx="14" className="fill-brand-50" />
      <circle cx="240" cy="214" r="24" fill={amberSoft} />
      <circle cx="232" cy="210" r="3" fill={folderDark} /><circle cx="248" cy="210" r="3" fill={folderDark} />
      <path d="M231 226c5-6 13-6 18 0" fill="none" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />
      <rect x="194" y="252" width="92" height="9" rx="4.5" className="fill-brand-200" />
      <rect x="212" y="268" width="56" height="7" rx="3.5" className="fill-brand-100" />
      <circle cx="372" cy="100" r="24" fill={WARN} stroke={SURFACE} strokeWidth="5" />
      <text x="372" y="109" textAnchor="middle" fontSize="26" fontWeight="700" fill="#fff" className="font-display">0</text>
      {/* ข้าง: ปุ่มคีย์บอร์ด · กระดาษขยำ */}
      {[[44, 326], [76, 326], [60, 296]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y + 4} width="28" height="26" rx="7" className="fill-brand-200" />
          <rect x={x} y={y} width="28" height="26" rx="7" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
          <rect x={x + 9} y={y + 10} width="10" height="5" rx="2.5" className="fill-brand-300" />
        </g>
      ))}
      <circle cx="400" cy="336" r="19" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
      <path d="M388 330l10 6 8-10M394 346l8-6 8 4" fill="none" className="stroke-brand-200" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="432" cy="348" r="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
    </Scene>
  );
}

/** art="fishing" — ตกปลาแล้วไม่ได้อะไร ทุ่นนิ่ง ใต้น้ำมีแต่ฟอง · หญ้าริมน้ำ · ถังเปล่า */
function FishingArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <path d="M104 252c20-10 40 10 60 0s40 10 60 0 40 10 60 0 40 10 60 0 40 10 60 0v80a16 16 0 0 1-16 16H120a16 16 0 0 1-16-16z" className="fill-brand-100" />
      <path d="M136 282c10-5 20 5 30 0M262 300c10-5 20 5 30 0M190 324c10-5 20 5 30 0" fill="none" className="stroke-brand-200" strokeWidth="3.5" strokeLinecap="round" />
      {/* คันเบ็ด + สาย */}
      <path d="M98 244L318 84" stroke={folderDark} strokeWidth="7" strokeLinecap="round" />
      <path d="M98 244l34-25" stroke={AMBER} strokeWidth="11" strokeLinecap="round" />
      <circle cx="140" cy="226" r="11" className="fill-brand-400" /><circle cx="140" cy="226" r="4" fill={SURFACE} />
      <path d="M318 84v168" className="stroke-brand-300" strokeWidth="2" />
      <ellipse cx="318" cy="258" rx="26" ry="5" fill="none" className="stroke-brand-200" strokeWidth="2.5" />
      <ellipse cx="318" cy="258" rx="42" ry="8" fill="none" className="stroke-brand-200" strokeWidth="2" opacity=".6" />
      <path d="M306 252a12 12 0 0 1 24 0z" fill={WARN} /><path d="M306 252a12 12 0 0 0 24 0z" fill={SURFACE} />
      <path d="M318 264v36" className="stroke-brand-300" strokeWidth="2" opacity=".6" />
      <path d="M318 300v12a8 8 0 0 1-16 0" fill="none" className="stroke-brand-600" strokeWidth="3" strokeLinecap="round" />
      <Q x={226} y={290} s={0.6} stroke="currentColor" w={9} />
      <g fill="none" className="stroke-brand-200" strokeWidth="2.5"><circle cx="262" cy="280" r="6" /><circle cx="274" cy="266" r="4" /><circle cx="160" cy="306" r="5" /></g>
      {/* ข้าง: หญ้าริมน้ำ · ถังเปล่า */}
      <path d="M58 354c-4-30 2-48 10-62M72 354c0-24 6-42 18-54M86 356c4-18 12-30 22-34" fill="none" className="stroke-brand-400" strokeWidth="4" strokeLinecap="round" />
      <path d="M384 308a26 26 0 0 1 52 0" fill="none" className="stroke-brand-300" strokeWidth="4" />
      <path d="M380 308h60l-7 46h-46z" className="fill-brand-200" />
      <ellipse cx="410" cy="308" rx="30" ry="6" className="fill-brand-300" />
      <path d="M392 320l-3 26" stroke="#fff" strokeOpacity=".4" strokeWidth="4" strokeLinecap="round" />
    </Scene>
  );
}

/** art="funnel" — รายการติดค้างในกรวยกรอง ถาดผลลัพธ์ว่าง (กรองแคบไป) · แถบเลื่อน · ชิปตัวกรองเต็ม */
function FunnelArt({ className }: { className?: string }) {
  const cards: [number, number, number, string][] = [
    [184, 124, -20, AMBER], [218, 110, 8, B(400)], [256, 116, -8, B(500)], [292, 126, 18, AMBER], [236, 138, 2, B(300)],
  ];
  return (
    <Scene className={className}>
      <ellipse cx="240" cy="154" rx="92" ry="16" fill={folderDark} />
      {cards.map(([x, y, r, c]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
          <rect x="-24" y="-16" width="48" height="32" rx="6" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
          <circle cx="-12" cy="0" r="6" fill={c} />
          <rect x="-2" y="-6" width="18" height="5" rx="2.5" className="fill-brand-200" />
          <rect x="-2" y="3" width="12" height="4" rx="2" className="fill-brand-100" />
        </g>
      ))}
      <path d="M148 156c0 9 41 16 92 16s92-7 92-16l-64 82v66c0 6-28 18-28 18s-28-12-28-18v-66z" fill={AMBER} />
      <path d="M240 172c51 0 92-7 92-16l-64 82v66c0 6-28 18-28 18z" fill={folderDark} opacity=".45" />
      <path d="M148 154a92 16 0 0 0 184 0" fill="none" stroke={folderBack} strokeWidth="8" strokeLinecap="round" />
      <path d="M180 186l36 44" stroke="#fff" strokeOpacity=".5" strokeWidth="7" strokeLinecap="round" />
      <path d="M226 248v46" stroke="#fff" strokeOpacity=".35" strokeWidth="5" strokeLinecap="round" />
      {/* ถาดผลลัพธ์ว่าง + ป้าย 0 */}
      <rect x="186" y="330" width="108" height="30" rx="8" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" strokeDasharray="8 7" />
      <circle cx="296" cy="330" r="15" fill={WARN} stroke={SURFACE} strokeWidth="4" />
      <text x="296" y="336" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" className="font-display">0</text>
      {/* ข้าง: แถบเลื่อนตัวกรอง · ชิปตัวกรอง */}
      {[[232, 102], [262, 66], [292, 88]].map(([y, k]) => (
        <g key={y}>
          <path d={`M36 ${y}h92`} className="stroke-brand-100" strokeWidth="6" strokeLinecap="round" />
          <path d={`M36 ${y}h${k - 36}`} className="stroke-brand-400" strokeWidth="6" strokeLinecap="round" />
          <circle cx={k} cy={y} r="9" fill={SURFACE} className="stroke-brand-400" strokeWidth="4" />
        </g>
      ))}
      {[[212, 72], [244, 58], [276, 66], [308, 50]].map(([y, w], i) => (
        <g key={y}>
          <rect x="362" y={y} width={w} height="24" rx="12" className={i % 2 ? undefined : 'fill-brand-100'} fill={i % 2 ? amberSoft : undefined} />
          <rect x="374" y={y + 9} width={w - 34} height="6" rx="3" className={i % 2 ? undefined : 'fill-brand-300'} fill={i % 2 ? folderDark : undefined} />
          <path d={`M${362 + w - 16} ${y + 8}l8 8M${362 + w - 8} ${y + 8}l-8 8`} className={i % 2 ? undefined : 'stroke-brand-400'} stroke={i % 2 ? folderDark : undefined} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
    </Scene>
  );
}

/** art="map" — แผนที่พับ เส้นทางไปจบที่หมุด ? · ธงปัก · แผนที่ม้วน */
function MapArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <path d="M118 120l80-22v224l-80 22z" className="fill-brand-100" />
      <path d="M198 98l84 22v224l-84-22z" className="fill-brand-50" />
      <path d="M282 120l80-22v224l-80 22z" className="fill-brand-100" />
      <path d="M128 200c20-10 40 4 60-6M210 150c24 8 48-6 66 4M292 260c20-8 36 4 60-6M214 290c20 8 40-2 60 6" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      <path d="M296 150c16 10 34 6 54-2" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      <path d="M146 304c26-40 8-82 56-102s60 40 98 8 22-50 30-60" fill="none" stroke={AMBER} strokeWidth="5" strokeDasharray="2 11" strokeLinecap="round" />
      <circle cx="146" cy="304" r="8" className="fill-brand-500" />
      <ellipse cx="330" cy="190" rx="14" ry="4" className="fill-brand-200" />
      <path d="M330 188c-22-24-32-38-32-56a32 32 0 0 1 64 0c0 18-10 32-32 56z" fill={WARN} />
      <Q x={330} y={126} s={0.48} stroke="#fff" w={11} />
      {/* ข้าง: ธงปัก · แผนที่ม้วน */}
      <path d="M72 356v-86" stroke={folderDark} strokeWidth="5" strokeLinecap="round" />
      <path d="M74 272h40l-10 14 10 14H74z" fill={AMBER} />
      <rect x="372" y="330" width="70" height="22" rx="11" fill={amberSoft} />
      <ellipse cx="442" cy="341" rx="6" ry="11" fill={folderDark} />
      <path d="M384 336h40" stroke={folderDark} strokeWidth="2.5" strokeLinecap="round" opacity=".5" />
    </Scene>
  );
}

/** art="tumbleweed" — ทะเลทรายว่างเปล่าในวงกลม หญ้าแห้งกลิ้งกระเด้งผ่าน · ป้าย ? · กระบองเพชรมีดอก */
function TumbleweedArt({ className }: { className?: string }) {
  const clip = useId();
  return (
    <Scene className={className} marks={false}>
      <clipPath id={clip}><circle cx="240" cy="200" r="130" /></clipPath>
      <circle cx="240" cy="200" r="130" className="fill-brand-50" />
      <g clipPath={`url(#${clip})`}>
        <circle cx="300" cy="138" r="46" fill={amberSoft} opacity=".35" />
        <circle cx="300" cy="138" r="32" fill={amberSoft} />
        <path d="M120 112c4-12 22-14 28-4 10-4 20 6 14 16h-46c-6-4-4-10 4-12z" fill={SURFACE} />
        <path d="M110 250v-40h24l6-14h40l6 14h20v40zM300 250v-26h16l4-10h30l4 10h24v26z" className="fill-brand-100" />
        <path d="M100 262c50-30 110-30 160-10 50-22 110-26 160-6v80H100z" fill={amberSoft} opacity=".55" />
        <path d="M100 300c60-28 140-30 200-12 40-12 80-10 120 0v60H100z" fill={amberSoft} opacity=".8" />
        <path d="M150 292c10-4 20-4 30 0M300 302c12-4 22-4 32 0" fill="none" stroke={folderDark} strokeWidth="2.5" strokeLinecap="round" opacity=".4" />
      </g>
      {/* เส้นทางที่กระเด้งมา + ฝุ่น */}
      <path d="M70 300c16-40 44-40 60 0 10-26 30-26 40 0" fill="none" className="stroke-brand-300" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />
      <g className="fill-brand-100"><circle cx="186" cy="344" r="10" /><circle cx="168" cy="348" r="7" /><circle cx="262" cy="346" r="6" /></g>
      {/* หญ้าแห้ง */}
      <g transform="rotate(-12 224 302)">
        <circle cx="224" cy="302" r="44" fill={amberSoft} opacity=".35" />
        <g fill="none" stroke={folderDark} strokeWidth="3" strokeLinecap="round">
          <circle cx="224" cy="302" r="42" />
          <ellipse cx="224" cy="302" rx="42" ry="22" transform="rotate(35 224 302)" />
          <ellipse cx="224" cy="302" rx="42" ry="18" transform="rotate(-40 224 302)" />
          <ellipse cx="224" cy="302" rx="16" ry="42" transform="rotate(10 224 302)" />
          <path d="M194 280c16 14 40 18 62 8M190 316c18-10 44-8 64 6M214 262c-8 22-6 50 10 78M244 266c4 24-2 50-18 72" />
        </g>
        <path d="M262 288l12-4M258 312l14 4M206 264l-6-10" stroke={folderDark} strokeWidth="2.5" strokeLinecap="round" />
      </g>
      {/* ข้าง: ป้าย ? (เอียง) · กระบองเพชร */}
      <g transform="rotate(-8 74 300)">
        <path d="M74 360v-84" stroke={folderDark} strokeWidth="6" strokeLinecap="round" />
        <rect x="40" y="236" width="68" height="50" rx="8" fill={AMBER} />
        <rect x="46" y="242" width="56" height="38" rx="5" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2.5" />
        <Q x={74} y={256} s={0.5} stroke="#fff" w={12} />
      </g>
      <path d="M376 296h-16a14 14 0 0 1-14-14v-26M408 272h16a14 14 0 0 0 14-14v-24" fill="none" className="stroke-brand-500" strokeWidth="16" strokeLinecap="round" />
      <rect x="376" y="214" width="32" height="146" rx="16" className="fill-brand-500" />
      <path d="M398 222v130" className="stroke-brand-600" strokeWidth="10" strokeLinecap="round" opacity=".35" />
      <path d="M386 230v118" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
      <g className="stroke-brand-200" strokeWidth="3" strokeLinecap="round"><path d="M378 244l-7-3M406 266l7-3M378 290l-7-3M406 316l7-3M350 266l-6 2M436 242l6 2" /></g>
      <circle cx="392" cy="210" r="9" fill={WARN} /><circle cx="392" cy="210" r="3.5" fill={AMBER} />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M112 70v14M105 77h14" /><path d="M420 150v12M414 156h12" /></g>
    </Scene>
  );
}

/* ── ภาพทางเลือกของ "โหลดไม่สำเร็จ" (ใช้กับ kind="error") ── */

/** art="retry" — (ทางการ) หน้าต่างรายการโหลดไม่ขึ้น กล่องแจ้งผิดพลาด + ปุ่มลองอีกครั้ง · toast แจ้งเตือน · ป้าย 500 */
function RetryArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <rect x="104" y="84" width="272" height="240" rx="18" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <path d="M104 102a18 18 0 0 1 18-18h236a18 18 0 0 1 18 18v10H104z" className="fill-brand-100" />
      {[124, 138, 152].map((cx) => <circle key={cx} cx={cx} cy="98" r="4" fill={SURFACE} />)}
      {[128, 296].map((y) => (
        <g key={y} opacity=".7"><circle cx="134" cy={y + 8} r="9" className="fill-brand-50" /><rect x="152" y={y + 3} width="120" height="10" rx="5" className="fill-brand-50" /></g>
      ))}
      {/* กล่องแจ้งผิดพลาด */}
      <rect x="144" y="150" width="192" height="132" rx="14" fill={WARN} fillOpacity=".06" stroke={WARN} strokeOpacity=".45" strokeWidth="2.5" />
      <circle cx="240" cy="184" r="19" fill={WARN} />
      <rect x="237" y="173" width="6" height="14" rx="3" fill="#fff" /><circle cx="240" cy="193" r="3.2" fill="#fff" />
      <rect x="192" y="214" width="96" height="8" rx="4" className="fill-brand-200" />
      <rect x="208" y="228" width="64" height="6" rx="3" className="fill-brand-100" />
      <rect x="196" y="244" width="88" height="26" rx="13" fill={AMBER} />
      <path d="M220 257a7 7 0 1 1-2.2-5.1" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M219 248l-1 4.6 4.6.6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="234" y="254" width="38" height="6" rx="3" fill="#fff" opacity=".85" />
      <path d="M276 262v30l8-7 6 13 6-3-6-13h10z" className="fill-brand-600" stroke={SURFACE} strokeWidth="2.5" strokeLinejoin="round" />
      {/* ข้าง: toast แจ้งผิดพลาด · ป้าย 500 */}
      <g>
        <rect x="34" y="282" width="104" height="44" rx="10" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="34" y="282" width="104" height="44" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <rect x="34" y="282" width="7" height="44" rx="3.5" fill={WARN} />
        <circle cx="58" cy="304" r="8" fill={WARN} opacity=".85" />
        <path d="M55 301l6 6M61 301l-6 6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <rect x="72" y="296" width="54" height="6" rx="3" className="fill-brand-200" /><rect x="72" y="308" width="36" height="5" rx="2.5" className="fill-brand-100" />
      </g>
      <rect x="338" y="64" width="70" height="32" rx="16" fill={WARN} stroke={SURFACE} strokeWidth="4" />
      <text x="373" y="86" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff" className="font-display">500</text>
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M70 120v14M63 127h14" /><path d="M420 220v12M414 226h12" /></g>
      <g className="fill-brand-200"><circle cx="52" cy="200" r="3.5" /><circle cx="436" cy="150" r="3" /></g>
    </Scene>
  );
}
/** art="robot" — หุ่นยนต์ตา ✕ ควันขึ้นหัว จอที่อกขึ้นเตือน · น็อต · ประแจ */
function RobotArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <g className="fill-brand-100"><circle cx="306" cy="104" r="13" /><circle cx="322" cy="86" r="10" /><circle cx="334" cy="70" r="7" /></g>
      <path d="M240 112V88" className="stroke-brand-400" strokeWidth="4" strokeLinecap="round" />
      <circle cx="240" cy="82" r="9" fill={WARN} />
      <path d="M222 70l-8-6M258 70l8-6M240 62v-10" stroke={AMBER} strokeWidth="4" strokeLinecap="round" />
      {/* แขน */}
      <path d="M184 240c-22 10-32 36-28 62" fill="none" className="stroke-brand-300" strokeWidth="14" strokeLinecap="round" />
      <circle cx="156" cy="306" r="11" className="fill-brand-400" />
      <path d="M296 240c24-6 36-26 36-48" fill="none" className="stroke-brand-300" strokeWidth="14" strokeLinecap="round" />
      <circle cx="332" cy="188" r="11" className="fill-brand-400" />
      {/* ขา + ตัว */}
      <rect x="200" y="314" width="28" height="36" rx="9" className="fill-brand-400" />
      <rect x="252" y="314" width="28" height="36" rx="9" className="fill-brand-400" />
      <rect x="180" y="200" width="120" height="124" rx="24" className="fill-brand-200" />
      <path d="M262 204h14a22 22 0 0 1 22 22v76a22 22 0 0 1-22 22h-14z" className="fill-brand-300" opacity=".5" />
      <rect x="204" y="226" width="72" height="54" rx="10" fill={SURFACE} />
      <path d="M240 236l18 32h-36z" fill={WARN} stroke={WARN} strokeWidth="5" strokeLinejoin="round" />
      <rect x="237.5" y="245" width="5" height="12" rx="2.5" fill="#fff" /><circle cx="240" cy="262" r="2.6" fill="#fff" />
      <circle cx="214" cy="300" r="5" fill={AMBER} /><circle cx="230" cy="300" r="5" className="fill-brand-400" />
      {/* หัว */}
      <rect x="226" y="186" width="28" height="18" className="fill-brand-400" />
      <rect x="184" y="110" width="112" height="82" rx="24" className="fill-brand-300" />
      <rect x="200" y="124" width="80" height="54" rx="16" fill={SURFACE} />
      <path d="M214 140l12 12M226 140l-12 12M254 140l12 12M266 140l-12 12" className="stroke-brand-600" strokeWidth="4" strokeLinecap="round" />
      <path d="M226 166c4-4 8 4 12 0s8 4 12 0 8 4 12 0" fill="none" className="stroke-brand-600" strokeWidth="3" strokeLinecap="round" />
      <path d="M290 132c6 6 6 12 0 16" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      {/* ข้าง: น็อตตกพื้น · ประแจ */}
      <path d="M68 330l12-7 12 7v14l-12 7-12-7z" className="fill-brand-300" /><circle cx="80" cy="337" r="5" fill={SURFACE} />
      <g transform="rotate(-20 112 346)"><rect x="100" y="342" width="24" height="7" rx="2" className="fill-brand-400" /><rect x="96" y="339" width="8" height="13" rx="2" className="fill-brand-500" /></g>
      <g transform="rotate(-24 410 334)">
        <rect x="372" y="328" width="70" height="13" rx="6.5" className="fill-brand-300" />
        <path d="M442 320a16 16 0 1 1 0 29v-9h8v-11h-8z" className="fill-brand-300" />
        <circle cx="384" cy="334.5" r="3" fill={SURFACE} />
      </g>
    </Scene>
  );
}

/** art="server" — ตู้เซิร์ฟเวอร์ไฟแดงกะพริบ ควันลอย · สายไฟหลุด · ถังดับเพลิง */
function ServerArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <g className="fill-brand-100"><circle cx="214" cy="80" r="14" /><circle cx="236" cy="66" r="11" /><circle cx="256" cy="80" r="9" /></g>
      <rect x="170" y="96" width="140" height="246" rx="16" className="fill-brand-500" />
      <path d="M276 100h18a16 16 0 0 1 16 16v210a16 16 0 0 1-16 16h-18z" className="fill-brand-600" opacity=".4" />
      {[112, 168, 224, 280].map((y, i) => (
        <g key={y}>
          <rect x="184" y={y} width="112" height="46" rx="9" className="fill-brand-400" />
          {[0, 1, 2].map((k) => <rect key={k} x="198" y={y + 12 + k * 9} width="46" height="4" rx="2" className="fill-brand-600" opacity=".5" />)}
          <circle cx="266" cy={y + 23} r="6" fill={i === 2 ? WARN : OK} />
          {i === 2 && <circle cx="266" cy={y + 23} r="12" fill={WARN} opacity=".3" />}
          <circle cx="282" cy={y + 23} r="4" fill={SURFACE} opacity=".6" />
        </g>
      ))}
      <path d="M196 342v8M284 342v8" className="stroke-brand-600" strokeWidth="8" strokeLinecap="round" />
      <circle cx="320" cy="106" r="26" fill={WARN} stroke={SURFACE} strokeWidth="5" />
      <rect x="316.5" y="92" width="7" height="18" rx="3.5" fill="#fff" /><circle cx="320" cy="118" r="4" fill="#fff" />
      {/* ข้าง: สายไฟหลุด · ถังดับเพลิง */}
      <path d="M170 300c-40 0-60 20-80 40-10 10-24 14-40 12" fill="none" className="stroke-brand-300" strokeWidth="5" strokeLinecap="round" />
      <rect x="34" y="342" width="20" height="14" rx="3" fill={amberSoft} />
      <path d="M30 346h-6M30 352h-6" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />
      <path d="M404 262h18v-10h-18zM408 252c0-10-8-14-20-12" fill="none" className="stroke-brand-600" strokeWidth="4" strokeLinecap="round" />
      <rect x="396" y="262" width="36" height="92" rx="14" fill={WARN} />
      <rect x="402" y="290" width="24" height="26" rx="4" fill="#fff" opacity=".8" />
      <path d="M402 270v70" stroke="#fff" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
    </Scene>
  );
}

/** art="bug" — แมลงตัวโตเกาะมุมหน้าต่างโค้ดที่มีบรรทัดผิด · การ์ดรายงานบั๊ก · แมลงตัวเล็กไต่ลงพื้น */
function BugArt({ className }: { className?: string }) {
  const lines: [number, number, number, string][] = [
    [140, 128, 56, B(300)], [204, 128, 46, amberSoft], [158, 152, 96, B(200)], [158, 176, 70, B(200)], [236, 176, 50, amberSoft],
    [158, 224, 84, B(200)], [140, 248, 40, B(300)], [158, 272, 64, B(200)],
  ];
  return (
    <Scene className={className}>
      <rect x="104" y="90" width="236" height="212" rx="16" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <path d="M104 106a16 16 0 0 1 16-16h204a16 16 0 0 1 16 16v6H104z" className="fill-brand-100" />
      {[122, 136, 150].map((cx) => <circle key={cx} cx={cx} cy="101" r="4" fill={SURFACE} />)}
      {[128, 152, 176, 200, 224, 248, 272].map((y, i) => <rect key={y} x="118" y={y} width="12" height="8" rx="3" className="fill-brand-50" opacity={i === 3 ? 0 : 1} />)}
      <rect x="112" y="194" width="220" height="20" rx="4" fill={WARN} opacity=".12" />
      <circle cx="124" cy="204" r="6" fill={WARN} />
      {lines.map(([x, y, w, c]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height="8" rx="4" fill={c} />)}
      <rect x="140" y="200" width="104" height="8" rx="4" className="fill-brand-300" />
      <path d="M140 214c5-3 9 3 14 0s9 3 14 0 9 3 14 0 9 3 14 0 9 3 14 0 9 3 14 0 9 3 14 0" fill="none" stroke={WARN} strokeWidth="2.5" strokeLinecap="round" />
      {/* แมลงตัวโต (สมมาตร หันหน้าขึ้น) */}
      <g className="stroke-brand-600" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M312 244l-24-12-6-12M308 266h-28l-8 8M312 288l-22 12-4 12M368 244l24-12 6-12M372 266h28l8 8M368 288l22 12 4 12" />
        <path d="M330 206c-4-14-12-20-22-18M350 206c4-14 12-20 22-18" />
      </g>
      <circle cx="307" cy="188" r="4.5" className="fill-brand-600" /><circle cx="373" cy="188" r="4.5" className="fill-brand-600" />
      <path d="M322 216a18 18 0 0 1 36 0z" className="fill-brand-600" />
      <circle cx="333" cy="208" r="3.5" fill="#fff" /><circle cx="347" cy="208" r="3.5" fill="#fff" />
      <ellipse cx="340" cy="262" rx="38" ry="46" fill={WARN} />
      <path d="M340 218v90" className="stroke-brand-600" strokeWidth="3.5" />
      <g fill={SURFACE} opacity=".85"><circle cx="322" cy="248" r="7" /><circle cx="358" cy="248" r="7" /><circle cx="320" cy="280" r="6" /><circle cx="360" cy="280" r="6" /></g>
      <path d="M314 236a30 30 0 0 1 12-14" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
      {/* ข้าง: การ์ดรายงานบั๊ก · แมลงตัวเล็ก */}
      <g transform="rotate(-6 80 322)">
        <rect x="40" y="294" width="84" height="56" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
        <circle cx="58" cy="312" r="7" fill={WARN} />
        <rect x="72" y="308" width="40" height="7" rx="3.5" className="fill-brand-200" />
        <rect x="52" y="326" width="58" height="6" rx="3" className="fill-brand-100" /><rect x="52" y="337" width="40" height="5" rx="2.5" className="fill-brand-100" />
      </g>
      <path d="M392 314c10 10 14 20 18 30" fill="none" className="stroke-brand-300" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />
      <g>
        <path d="M410 340l-8-5M410 348h-9M426 340l8-5M426 348h9" className="stroke-brand-600" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="418" cy="332" r="5" className="fill-brand-600" />
        <ellipse cx="418" cy="346" rx="10" ry="12" fill={AMBER} />
        <path d="M418 335v23" className="stroke-brand-600" strokeWidth="2" />
      </g>
    </Scene>
  );
}

/** art="link" — การเชื่อมต่อขาด: ห่วงโซ่ขาดมีประกาย ระหว่างคลาวด์ (API) กับฐานข้อมูล */
function LinkArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <circle cx="240" cy="210" r="112" className="fill-brand-50" />
      {/* เส้นเชื่อมจากคลาวด์ → โซ่ → ฐานข้อมูล */}
      <path d="M118 150c20 20 40 34 58 40M300 240c30 14 56 32 82 62" fill="none" className="stroke-brand-300" strokeWidth="3.5" strokeDasharray="2 9" strokeLinecap="round" />
      {/* ห่วงซ้าย */}
      <g transform="rotate(-35 194 204)">
        <rect x="142" y="180" width="104" height="48" rx="24" fill="none" className="stroke-brand-500" strokeWidth="16" />
        <path d="M160 190h40" stroke="#fff" strokeOpacity=".45" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* ห่วงขวา */}
      <g transform="rotate(-35 290 228)">
        <rect x="238" y="204" width="104" height="48" rx="24" fill="none" stroke={AMBER} strokeWidth="16" />
        <path d="M256 214h40" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* ประกายตรงรอยขาด */}
      <g stroke={WARN} strokeWidth="4" strokeLinecap="round">
        <path d="M236 196l-6-14M250 200l8-12M256 214l14-2M226 222l-14 4M234 234l-4 12M248 232l8 10" />
      </g>
      <path d="M238 212l6-4 2 6z" className="fill-brand-400" /><path d="M228 206l4-2 1 4z" fill={AMBER} />
      {/* ข้าง: คลาวด์ (API) · ฐานข้อมูล */}
      <path d="M58 150a20 20 0 0 1 4-40 28 28 0 0 1 52-6 20 20 0 0 1 8 40z" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
      <path d="M78 122h28M78 132h18" className="stroke-brand-200" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="408" cy="300" rx="32" ry="11" className="fill-brand-300" />
      <path d="M376 300v42c0 6 14 11 32 11s32-5 32-11v-42c0 6-14 11-32 11s-32-5-32-11z" className="fill-brand-200" />
      <path d="M376 320c0 6 14 11 32 11s32-5 32-11" fill="none" className="stroke-brand-300" strokeWidth="3" />
      <circle cx="430" cy="290" r="11" fill={WARN} stroke={SURFACE} strokeWidth="3" />
      <rect x="428.5" y="283" width="3" height="8" rx="1.5" fill="#fff" /><circle cx="430" cy="295" r="1.8" fill="#fff" />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M392 92v16M384 100h16" /><path d="M72 240v12M66 246h12" /></g>
      <g className="fill-brand-200"><circle cx="350" cy="56" r="3" /><circle cx="436" cy="190" r="3" /></g>
    </Scene>
  );
}

/** art="bandage" — กระดาษฉีกเป็นสองท่อน แปะพลาสเตอร์ไว้ · กล่องปฐมพยาบาล · ยาแคปซูล */
function BandageArt({ className }: { className?: string }) {
  const tear: [number, number][] = [[240, 96], [228, 126], [242, 154], [226, 184], [238, 218], [224, 248], [234, 282], [226, 310], [232, 336]];
  const tp = tear.map((p) => p.join(',')).join(' ');
  const plaster = (cx: number, cy: number, r: number) => (
    <g transform={`rotate(${r} ${cx} ${cy})`}>
      <rect x={cx - 46} y={cy - 15} width="92" height="30" rx="15" fill={amberSoft} />
      <rect x={cx - 15} y={cy - 15} width="30" height="30" fill={folderBack} />
      <g fill={folderDark} opacity=".45">{[-32, -24, 24, 32].map((dx) => <circle key={dx} cx={cx + dx} cy={cy} r="2" />)}</g>
    </g>
  );
  return (
    <Scene className={className}>
      <polygon points={`140,96 ${tp} 140,336`} fill={SURFACE} className="stroke-brand-100" strokeWidth="4" strokeLinejoin="round" />
      <g>{[[160, 124, 50], [160, 148, 40], [160, 196, 54], [160, 220, 44], [160, 268, 50]].map(([x, y, w]) => <rect key={y} x={x} y={y} width={w} height="9" rx="4.5" className="fill-brand-100" />)}</g>
      <rect x="160" y="124" width="50" height="9" rx="4.5" fill={AMBER} />
      <g transform="translate(16 6) rotate(4 290 216)">
        <polygon points={`${tp} 340,336 340,96`} fill={SURFACE} className="stroke-brand-100" strokeWidth="4" strokeLinejoin="round" />
        {[[254, 124, 60], [252, 148, 70], [256, 196, 56], [250, 220, 66], [246, 268, 70]].map(([x, y, w]) => <rect key={y} x={x} y={y} width={w} height="9" rx="4.5" className="fill-brand-100" />)}
      </g>
      {plaster(242, 168, -32)}
      {plaster(244, 270, 28)}
      {/* ข้าง: กล่องปฐมพยาบาล · ยาแคปซูล */}
      <path d="M68 300v-8a8 8 0 0 1 8-8h20a8 8 0 0 1 8 8v8" fill="none" className="stroke-brand-300" strokeWidth="5" />
      <rect x="46" y="300" width="80" height="54" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
      <path d="M86 314v26M73 327h26" stroke={WARN} strokeWidth="8" strokeLinecap="round" />
      <g transform="rotate(-30 410 334)">
        <rect x="384" y="323" width="52" height="22" rx="11" className="fill-brand-300" />
        <path d="M395 323h15v22h-15a11 11 0 0 1 0-22z" fill={AMBER} />
      </g>
      <circle cx="440" cy="352" r="5" fill={AMBER} opacity=".6" />
    </Scene>
  );
}

/** art="stuck" — แถบโหลดค้างที่ 62% แตกร้าว นาฬิกาทรายนิ่ง · หอยทาก · นาฬิกา */
function StuckArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="112" y="96" width="256" height="214" rx="18" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      {/* นาฬิกาทราย */}
      <rect x="216" y="112" width="48" height="8" rx="4" className="fill-brand-400" />
      <rect x="216" y="184" width="48" height="8" rx="4" className="fill-brand-400" />
      <path d="M222 120h36c0 20-14 24-14 32s14 12 14 32h-36c0-20 14-24 14-32s-14-12-14-32z" className="fill-brand-50 stroke-brand-300" strokeWidth="3" />
      <path d="M228 128h24c-2 8-8 12-12 16-4-4-10-8-12-16z" fill={amberSoft} />
      <path d="M230 182c2-8 6-12 10-12s8 4 10 12z" fill={AMBER} />
      {/* แถบโหลด */}
      <rect x="140" y="214" width="200" height="22" rx="11" className="fill-brand-100" />
      <rect x="140" y="214" width="124" height="22" rx="11" fill={AMBER} />
      <path d="M150 220h40" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
      <path d="M266 208l-8 10 10 6-8 10 6 10" fill="none" stroke={WARN} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="240" y="276" textAnchor="middle" fontSize="28" fontWeight="700" className="fill-brand-300 font-display">62%</text>
      <g className="fill-brand-200"><circle cx="226" cy="292" r="3" /><circle cx="240" cy="292" r="3" /><circle cx="254" cy="292" r="3" /></g>
      {/* ข้าง: หอยทาก · นาฬิกา */}
      <path d="M40 354h64c8 0 12-6 12-12v-10" fill="none" className="stroke-brand-300" strokeWidth="10" strokeLinecap="round" />
      <path d="M116 330l-4-12M116 330l8-10" className="stroke-brand-300" strokeWidth="3" strokeLinecap="round" />
      <circle cx="74" cy="330" r="24" fill={AMBER} />
      <path d="M74 330m-14 0a14 14 0 1 1 14 14 9 9 0 1 1 0-18 5 5 0 1 1-4 5" fill="none" stroke={folderDark} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="408" cy="324" r="28" fill={SURFACE} className="stroke-brand-300" strokeWidth="5" />
      <path d="M408 304v20l12 8" fill="none" className="stroke-brand-500" strokeWidth="4" strokeLinecap="round" />
      <path d="M392 292l-6-6M424 292l6-6" className="stroke-brand-300" strokeWidth="5" strokeLinecap="round" />
    </Scene>
  );
}

/* ── ภาพทางเลือกของ "ออฟไลน์" (ใช้กับ kind="offline") ── */

/** ไอคอน Wi-Fi ขีดฆ่า (ใช้ซ้ำในหลายภาพ) */
function WifiOff({ x, y, s = 1, color, slash = WARN }: { x: number; y: number; s?: number; color: string; slash?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round">
      <path d="M-15 -3a21 21 0 0 1 30 0M-9 4a12 12 0 0 1 18 0" stroke={color} strokeWidth="3.2" />
      <circle cx="0" cy="11" r="2.6" fill={color} />
      <path d="M-13 -13l26 28" stroke={slash} strokeWidth="3.2" />
    </g>
  );
}
/** ขีดสัญญาณมือถือ 4 ขีด (ว่าง) */
function NoBars({ x, y, color }: { x: number; y: number; color: string }) {
  return <g fill="none" stroke={color} strokeWidth="1.8">{[0, 1, 2, 3].map((i) => <rect key={i} x={x + i * 6} y={y - 4 - i * 3} width="4" height={4 + i * 3} rx="1" />)}</g>;
}

/** art="banner" — (ทางการ) หน้าต่างแอปมีแถบแจ้งออฟไลน์ เนื้อหาเป็นข้อมูลเก่า (จาง) · toast · ป้ายคลาวด์ขีดฆ่า */
function BannerArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <rect x="104" y="84" width="272" height="240" rx="18" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <path d="M104 102a18 18 0 0 1 18-18h236a18 18 0 0 1 18 18v10H104z" className="fill-brand-100" />
      {[124, 138, 152].map((cx) => <circle key={cx} cx={cx} cy="98" r="4" fill={SURFACE} />)}
      {/* แถบออฟไลน์ */}
      <rect x="106" y="112" width="268" height="38" fill={amberSoft} />
      <WifiOff x={130} y={130} s={0.62} color={folderDark} slash={WARN} />
      <rect x="150" y="122" width="96" height="7" rx="3.5" fill={folderDark} opacity=".75" />
      <rect x="150" y="135" width="62" height="5" rx="2.5" fill={folderDark} opacity=".45" />
      <rect x="310" y="120" width="52" height="22" rx="11" fill={SURFACE} />
      <path d="M327 131a6 6 0 1 1-1.9-4.4" fill="none" stroke={folderDark} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M326 123.5l-.8 3.8 3.8.6" fill="none" stroke={folderDark} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="336" y="128" width="18" height="5" rx="2.5" fill={folderDark} opacity=".6" />
      {/* เนื้อหาเก่า (จาง) */}
      <g opacity=".55">
        {[[122, 166], [248, 166], [122, 236], [248, 236]].map(([x, y], i) => (
          <g key={i}>
            <rect x={x} y={y} width="110" height="58" rx="10" className="fill-brand-50" />
            <rect x={x + 12} y={y + 12} width="44" height="8" rx="4" className={i === 1 ? 'fill-brand-300' : 'fill-brand-200'} />
            <rect x={x + 12} y={y + 28} width="78" height="6" rx="3" className="fill-brand-100" />
            <rect x={x + 12} y={y + 40} width="56" height="6" rx="3" className="fill-brand-100" />
          </g>
        ))}
      </g>
      <circle cx="342" cy="282" r="10" fill={SURFACE} className="stroke-brand-300" strokeWidth="2.5" />
      <path d="M342 276v6l4 3" fill="none" className="stroke-brand-300" strokeWidth="2.2" strokeLinecap="round" />
      {/* ข้าง: toast · ป้ายคลาวด์ขีดฆ่า */}
      <g>
        <rect x="34" y="284" width="104" height="44" rx="10" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="34" y="284" width="104" height="44" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <rect x="34" y="284" width="7" height="44" rx="3.5" fill={AMBER} />
        <WifiOff x={60} y={304} s={0.45} color={folderDark} />
        <rect x="74" y="298" width="52" height="6" rx="3" className="fill-brand-200" /><rect x="74" y="310" width="34" height="5" rx="2.5" className="fill-brand-100" />
      </g>
      <circle cx="378" cy="82" r="24" fill={WARN} stroke={SURFACE} strokeWidth="4" />
      <path d="M368 90a7 7 0 0 1 1-14 10 10 0 0 1 18-2 7 7 0 0 1 2 16z" fill="#fff" />
      <path d="M366 70l24 24" stroke={WARN} strokeWidth="5" strokeLinecap="round" />
      <path d="M366 70l24 24" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M70 120v14M63 127h14" /><path d="M420 220v12M414 226h12" /></g>
      <g className="fill-brand-200"><circle cx="52" cy="200" r="3.5" /><circle cx="436" cy="150" r="3" /></g>
    </Scene>
  );
}

/** art="phone" — (ทางการ) มือถือไม่มีสัญญาณ จอแจ้ง Wi-Fi ขีดฆ่า · เสาสัญญาณมี ✕ · ข้อความค้างส่ง */
function PhoneArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <g transform="rotate(-6 240 210)">
        <rect x="174" y="78" width="132" height="258" rx="24" className="fill-brand-500" />
        <path d="M282 80h2a22 22 0 0 1 22 22v210a22 22 0 0 1-22 22h-2z" className="fill-brand-600" opacity=".4" />
        <rect x="184" y="94" width="112" height="226" rx="14" fill={SURFACE} />
        <rect x="222" y="98" width="36" height="9" rx="4.5" className="fill-brand-500" />
        <NoBars x={192} y={118} color={B(300)} />
        <path d="M218 110l6 6M224 110l-6 6" stroke={WARN} strokeWidth="2" strokeLinecap="round" />
        <rect x="270" y="110" width="16" height="8" rx="2" fill="none" className="stroke-brand-300" strokeWidth="1.8" />
        <rect x="272" y="112" width="8" height="4" rx="1" className="fill-brand-300" />
        <circle cx="240" cy="182" r="38" className="fill-brand-50" />
        <WifiOff x={240} y={180} s={1.35} color={B(300)} />
        <rect x="204" y="236" width="72" height="8" rx="4" className="fill-brand-200" />
        <rect x="216" y="250" width="48" height="6" rx="3" className="fill-brand-100" />
        <rect x="206" y="272" width="68" height="24" rx="12" fill={AMBER} />
        <rect x="222" y="281" width="36" height="6" rx="3" fill="#fff" opacity=".85" />
      </g>
      {/* ข้าง: เสาสัญญาณ ✕ · ข้อความค้าง */}
      <path d="M78 354l20-112 20 112M86 310h24M90 286h16M82 334h32" fill="none" className="stroke-brand-300" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="98" cy="236" r="7" className="fill-brand-400" />
      <path d="M78 218a28 28 0 0 1 0-36M118 218a28 28 0 0 0 0-36" fill="none" className="stroke-brand-200" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="2 7" />
      <circle cx="98" cy="200" r="11" fill={WARN} stroke={SURFACE} strokeWidth="3" />
      <path d="M94 196l8 8M102 196l-8 8" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M332 118a14 14 0 0 1 14-14h64a14 14 0 0 1 14 14v30a14 14 0 0 1-14 14h-44l-16 14v-14h-4a14 14 0 0 1-14-14z" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
      <g className="fill-brand-300"><circle cx="362" cy="133" r="4.5" /><circle cx="378" cy="133" r="4.5" /><circle cx="394" cy="133" r="4.5" /></g>
      <circle cx="420" cy="106" r="10" fill={WARN} stroke={SURFACE} strokeWidth="3" />
      <rect x="418.5" y="100" width="3" height="7" rx="1.5" fill="#fff" /><circle cx="420" cy="111" r="1.7" fill="#fff" />
    </Scene>
  );
}

/** art="satellite" — จานดาวเทียมส่งสัญญาณไม่ถึง (เส้นขาดกลางทาง) · เต็นท์ · ก้อนหิน */
function SatelliteArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <circle cx="240" cy="200" r="124" className="fill-brand-50" />
      <g className="fill-brand-200"><circle cx="160" cy="112" r="3" /><circle cx="300" cy="230" r="2.5" /><circle cx="196" cy="160" r="2" /><circle cx="330" cy="180" r="2" /></g>
      <g className="stroke-brand-300" strokeWidth="3" strokeLinecap="round"><path d="M134 168v10M129 173h10" /><path d="M290 82v10M285 87h10" /></g>
      {/* ดาวเทียมไกลๆ */}
      <Satellite x={372} y={104} rot={-20} s={0.55} />
      {/* สัญญาณขาดกลางทาง */}
      <path d="M244 196c16-22 30-36 46-44" fill="none" className="stroke-brand-300" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />
      <path d="M322 136c8-4 16-8 24-10" fill="none" className="stroke-brand-300" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" opacity=".5" />
      <circle cx="306" cy="144" r="13" fill={WARN} stroke={SURFACE} strokeWidth="3" />
      <path d="M301 139l10 10M311 139l-10 10" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
      {/* จาน */}
      <path d="M216 268l-12 74M232 268l14 74" className="stroke-brand-500" strokeWidth="9" strokeLinecap="round" />
      <path d="M188 340h76l-6 14h-64z" className="fill-brand-400" />
      <g transform="rotate(38 220 240)">
        <path d="M160 236a60 50 0 0 0 120 0z" className="fill-brand-200" />
        <path d="M250 236a60 50 0 0 1-60 50" fill="none" className="stroke-brand-300" strokeWidth="4" opacity=".6" />
        <ellipse cx="220" cy="236" rx="60" ry="12" className="fill-brand-300" />
        <ellipse cx="220" cy="236" rx="48" ry="8" className="fill-brand-100" />
        <path d="M220 236v-44" className="stroke-brand-500" strokeWidth="5" strokeLinecap="round" />
        <circle cx="220" cy="188" r="8" fill={AMBER} />
      </g>
      <path d="M254 186a22 22 0 0 1 10 14M262 176a34 34 0 0 1 14 22" fill="none" className="stroke-brand-300" strokeWidth="3" strokeLinecap="round" />
      {/* ข้าง: เต็นท์ · ก้อนหิน */}
      <path d="M40 354l40-70 40 70z" fill={AMBER} />
      <path d="M80 284l40 70h-40z" fill={folderDark} opacity=".5" />
      <path d="M80 354l-12-34h24z" className="fill-brand-600" opacity=".55" />
      <path d="M80 284l-6-10M80 284l6-10" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />
      <path d="M380 356c4-18 36-18 40 0z" className="fill-brand-200" /><path d="M418 358c2-10 18-10 20 0z" className="fill-brand-300" />
    </Scene>
  );
}

/** ต้นมะพร้าว (ใช้ใน IslandArt): ลำต้นเรียวโค้ง + ทางใบแบบใบย่อยห้อย สร้างด้วยการคำนวณ */
function PalmTree({ base, crown }: { base: [number, number]; crown: [number, number] }) {
  const leafDark = OK;
  const leafLight = `color-mix(in srgb, ${OK} 62%, rgb(var(--surface)))`;
  const rib = `color-mix(in srgb, ${OK} 45%, rgb(var(--surface)))`;
  // ลำต้น: เส้นโค้งกำลังสอง base → crown กว้าง 18 → 9
  const k: [number, number] = [base[0] - 22, (base[1] + crown[1]) / 2];
  const at = (t: number): [number, number] => [
    (1 - t) ** 2 * base[0] + 2 * (1 - t) * t * k[0] + t * t * crown[0],
    (1 - t) ** 2 * base[1] + 2 * (1 - t) * t * k[1] + t * t * crown[1],
  ];
  const nrm = (t: number): [number, number] => {
    const dx = 2 * (1 - t) * (k[0] - base[0]) + 2 * t * (crown[0] - k[0]);
    const dy = 2 * (1 - t) * (k[1] - base[1]) + 2 * t * (crown[1] - k[1]);
    const l = Math.hypot(dx, dy);
    return [-dy / l, dx / l];
  };
  const T = Array.from({ length: 13 }, (_, i) => i / 12);
  const half = (t: number) => 9 - 4.5 * t;
  const side = (sgn: number) => T.map((t) => { const p = at(t), n = nrm(t); return `${(p[0] + n[0] * half(t) * sgn).toFixed(1)} ${(p[1] + n[1] * half(t) * sgn).toFixed(1)}`; });
  const trunk = `M${side(1).join('L')}L${side(-1).reverse().join('L')}z`;
  const rings = [0.12, 0.26, 0.4, 0.54, 0.68, 0.82].map((t) => { const p = at(t), n = nrm(t), w = half(t); return `M${(p[0] + n[0] * w).toFixed(1)} ${(p[1] + n[1] * w).toFixed(1)}Q${(p[0] + 3).toFixed(1)} ${(p[1] + 5).toFixed(1)} ${(p[0] - n[0] * w).toFixed(1)} ${(p[1] - n[1] * w).toFixed(1)}`; });
  // ทางใบ: แกนโค้งห้อยลง ขอบบนเรียบ ขอบล่างแฉกสลับยาว-สั้น
  const frond = (deg: number, L: number, W: number, droop: number) => {
    const a = (deg * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)];
    let up = [-d[1], d[0]];
    if (up[1] > 0) up = [-up[0], -up[1]];
    const P = (t: number) => [crown[0] + d[0] * L * t, crown[1] + d[1] * L * t + droop * L * t * t];
    const top: string[] = [], bot: string[] = [], mid: string[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, p = P(t), w = W * Math.sin(Math.PI * Math.min(1, t * 1.04)) * (1 - 0.3 * t);
      const kk = i % 2 ? 1 : 0.3;
      top.push(`${(p[0] + up[0] * w * 0.45).toFixed(1)} ${(p[1] + up[1] * w * 0.45).toFixed(1)}`);
      bot.push(`${(p[0] - up[0] * w * kk).toFixed(1)} ${(p[1] - up[1] * w * kk).toFixed(1)}`);
      mid.push(`${p[0].toFixed(1)} ${p[1].toFixed(1)}`);
    }
    return { d: `M${top.join('L')}L${bot.reverse().join('L')}z`, rib: `M${mid.join('L')}` };
  };
  const back = [frond(150, 72, 19, 0.32), frond(32, 74, 19, 0.32), frond(92, 50, 15, 0.12)];
  const front = [frond(188, 82, 21, 0.4), frond(-6, 84, 21, 0.4), frond(128, 62, 17, 0.22), frond(58, 64, 17, 0.22)];
  return (
    <g>
      <path d={trunk} fill={folderDark} />
      <path d={trunk} fill="#fff" opacity=".12" transform="translate(-3 0)" />
      {rings.map((d) => <path key={d} d={d} fill="none" stroke={folderBack} strokeWidth="2.5" strokeLinecap="round" />)}
      {back.map((f) => <g key={f.d}><path d={f.d} fill={leafDark} /><path d={f.rib} fill="none" stroke={rib} strokeWidth="2" strokeLinecap="round" /></g>)}
      <circle cx={crown[0] - 6} cy={crown[1] + 8} r="7.5" fill={folderDark} />
      <circle cx={crown[0] + 7} cy={crown[1] + 9} r="7" fill={folderDark} />
      <circle cx={crown[0]} cy={crown[1] + 14} r="6.5" fill={folderDark} />
      <circle cx={crown[0] - 8} cy={crown[1] + 6} r="2" fill="#fff" opacity=".5" />
      {front.map((f) => <g key={f.d}><path d={f.d} fill={leafLight} /><path d={f.rib} fill="none" stroke={leafDark} strokeWidth="2" strokeLinecap="round" /></g>)}
    </g>
  );
}

/** art="island" — เกาะร้างกลางทะเล ป้ายปักบนเกาะบอกไม่มี Wi-Fi ขวดจดหมายลอยน้ำ */
function IslandArt({ className }: { className?: string }) {
  const clip = useId();
  return (
    <Scene className={className} marks={false}>
      <clipPath id={clip}><circle cx="240" cy="200" r="128" /></clipPath>
      <circle cx="240" cy="200" r="128" className="fill-brand-50" />
      <g clipPath={`url(#${clip})`}>
        <circle cx="330" cy="124" r="22" fill={amberSoft} />
        <path d="M140 118c3-10 18-12 23-3 9-3 17 5 12 13h-39c-5-3-3-9 4-10z" fill={SURFACE} />
        <rect x="100" y="272" width="280" height="80" className="fill-brand-100" />
        <path d="M118 300c10-5 20 5 30 0M318 306c10-5 20 5 30 0M206 330c10-5 20 5 30 0" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="stroke-brand-300" strokeWidth="2.5" strokeLinecap="round" fill="none"><path d="M268 96l6 5 6-5M288 86l5 4 5-4" /></g>
      {/* เกาะ */}
      <path d="M128 290c26-36 198-36 224 0z" fill={amberSoft} />
      <path d="M128 290c26-10 198-10 224 0" fill="none" stroke={folderBack} strokeWidth="4" strokeLinecap="round" />
      {/* ต้นมะพร้าว: ลำต้นเรียวมีปล้อง + ทางใบโค้งห้อย ขอบล่างแตกเป็นแฉก */}
      <PalmTree base={[194, 288]} crown={[218, 148]} />
      {/* ป้ายไม่มี Wi-Fi */}
      <path d="M296 284v-50" stroke={folderDark} strokeWidth="5" strokeLinecap="round" />
      <rect x="266" y="196" width="60" height="42" rx="7" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" />
      <WifiOff x={296} y={216} s={0.75} color={B(400)} />
      {/* ขวดจดหมาย */}
      <g transform="rotate(-22 150 318)">
        <rect x="128" y="306" width="42" height="22" rx="10" className="fill-brand-200" />
        <rect x="168" y="311" width="12" height="12" rx="3" className="fill-brand-200" />
        <rect x="178" y="312" width="7" height="10" rx="2" fill={folderDark} />
        <rect x="136" y="311" width="24" height="12" rx="2" fill={amberSoft} />
        <path d="M134 310h14" stroke="#fff" strokeOpacity=".6" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M86 86v14M79 93h14" /><path d="M408 140v12M402 146h12" /></g>
      <g className="fill-brand-200"><circle cx="60" cy="190" r="3.5" /><circle cx="430" cy="230" r="3" /></g>
    </Scene>
  );
}

/** art="tincan" — โทรศัพท์กระป๋อง: กระป๋องสองใบหันก้นเข้าหากัน เชือกขาดกลางทาง เสียงไปไม่ถึง */
function TinCanArt({ className }: { className?: string }) {
  // กระป๋องนอน: x = ด้านปิด (ก้น), dir = ทิศปาก (-1 ซ้าย, 1 ขวา)
  const can = (bottomX: number, dir: 1 | -1, body: string, band: string) => {
    const openX = bottomX + dir * 88;
    const left = Math.min(bottomX, openX);
    return (
      <g>
        <ellipse cx={bottomX} cy="228" rx="12" ry="33" className="fill-brand-400" />
        <rect x={left} y="195" width="88" height="66" fill={body} />
        <rect x={left + 30} y="195" width="28" height="66" fill={band} />
        {[14, 74].map((o) => <path key={o} d={`M${left + o} 197v62`} stroke="#000" strokeOpacity=".1" strokeWidth="3" />)}
        <path d={`M${left + 4} 203h80`} stroke="#fff" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
        <path d={`M${left} 252h88`} stroke="#000" strokeOpacity=".12" strokeWidth="8" />
        <ellipse cx={openX} cy="228" rx="12" ry="33" className="fill-brand-300" />
        <ellipse cx={openX} cy="228" rx="7" ry="26" className="fill-brand-600" opacity=".5" />
      </g>
    );
  };
  return (
    <Scene className={className}>
      <circle cx="240" cy="214" r="108" className="fill-brand-50" />
      {/* เชือกขาด ห้อยลง */}
      <path d="M164 228c26 2 44 18 54 46" fill="none" className="stroke-brand-500" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M218 274l-5 8M218 274l2 9M218 274l6 6" className="stroke-brand-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M316 228c-26 2-44 18-54 46" fill="none" className="stroke-brand-500" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M262 274l5 8M262 274l-2 9M262 274l-6 6" className="stroke-brand-500" strokeWidth="2" strokeLinecap="round" />
      <Q x={240} y={150} s={0.95} stroke="currentColor" w={10} />
      <g className="fill-brand-200"><circle cx="216" cy="212" r="3" /><circle cx="240" cy="206" r="3" /><circle cx="264" cy="212" r="3" /></g>
      {can(164, -1, B(300), amberSoft)}
      {can(316, 1, AMBER, B(200))}
      {/* เสียงพูดเข้าปากกระป๋องซ้าย · ปากกระป๋องขวาเงียบ */}
      <path d="M52 204a30 30 0 0 0 0 48M38 192a46 46 0 0 0 0 72" fill="none" className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M424 206l14-8M428 228h16M424 250l14 8" className="stroke-brand-200" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="2 6" />
    </Scene>
  );
}

/** art="paperplane" — เครื่องบินกระดาษร่วงหัวปักพื้น เส้นบินวน · ซองจดหมายที่ส่งไม่ออก */
function PaperPlaneArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <path d="M60 116c60-30 130-10 120 40s-70 30-50-6 90-40 128 30" fill="none" className="stroke-brand-300" strokeWidth="3.5" strokeDasharray="2 10" strokeLinecap="round" />
      <circle cx="132" cy="96" r="16" fill={WARN} stroke={SURFACE} strokeWidth="3" />
      <WifiOff x={132} y={95} s={0.5} color="#fff" slash="#fff" />
      <g className="fill-brand-100"><circle cx="300" cy="344" r="12" /><circle cx="324" cy="348" r="8" /><circle cx="282" cy="350" r="7" /></g>
      <g transform="translate(306 340) rotate(34)">
        <polygon points="0,0 -168,-58 -126,-6" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="0,0 -126,-6 -156,30" className="fill-brand-100 stroke-brand-300" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="0,0 -126,-6 -104,10" className="fill-brand-200" />
        <path d="M-150 -46l-14 -6" className="stroke-brand-300" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="M332 316l12-8M336 332h14M318 306l4-12" className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round" />
      {/* ข้าง: ซองจดหมายส่งไม่ออก */}
      <g transform="rotate(-8 404 328)">
        <rect x="370" y="306" width="68" height="46" rx="6" fill={amberSoft} />
        <path d="M372 310l32 22 32-22" fill="none" stroke={folderDark} strokeWidth="3" strokeLinejoin="round" />
      </g>
      <circle cx="436" cy="300" r="12" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" />
      <path d="M436 294v6l4 3" fill="none" className="stroke-brand-400" strokeWidth="2.4" strokeLinecap="round" />
    </Scene>
  );
}

/* ── ภาพทางเลือกของ "ไม่มีสิทธิ์" (ใช้กับ kind="locked") ── */

/** แม่กุญแจเล็ก (ใช้ซ้ำ) */
function Padlock({ x, y, s = 1, body = AMBER, shackle = B(400) }: { x: number; y: number; s?: number; body?: string; shackle?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-12 0v-10a12 12 0 0 1 24 0V0" fill="none" stroke={shackle} strokeWidth="6" strokeLinecap="round" />
      <rect x="-18" y="-2" width="36" height="30" rx="7" fill={body} />
      <circle cx="0" cy="10" r="4" fill="#fff" /><rect x="-2" y="11" width="4" height="9" rx="2" fill="#fff" />
    </g>
  );
}

/** art="denied" — (ทางการ) หน้าต่างแอปเนื้อหาจาง กล่องล็อก + ปุ่มขอสิทธิ์ · ป้าย 403 · การ์ดผู้ใช้ติดล็อก */
function DeniedArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <rect x="104" y="84" width="272" height="240" rx="18" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <path d="M104 102a18 18 0 0 1 18-18h236a18 18 0 0 1 18 18v10H104z" className="fill-brand-100" />
      {[124, 138, 152].map((cx) => <circle key={cx} cx={cx} cy="98" r="4" fill={SURFACE} />)}
      <g opacity=".45">
        {[128, 160, 192, 224, 256, 288].map((y) => <rect key={y} x="122" y={y} width={y % 64 ? 236 : 180} height="14" rx="7" className="fill-brand-50" />)}
      </g>
      {/* กล่องล็อก */}
      <rect x="160" y="138" width="160" height="150" rx="16" className="fill-brand-100" transform="translate(3 5)" />
      <rect x="160" y="138" width="160" height="150" rx="16" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
      <circle cx="240" cy="180" r="26" className="fill-brand-50" />
      <Padlock x={240} y={180} s={0.9} />
      <rect x="196" y="218" width="88" height="8" rx="4" className="fill-brand-200" />
      <rect x="210" y="232" width="60" height="6" rx="3" className="fill-brand-100" />
      <rect x="192" y="250" width="96" height="26" rx="13" fill="none" className="stroke-brand-500" strokeWidth="2.5" />
      <circle cx="210" cy="259" r="4" className="fill-brand-500" /><path d="M203 270a7 7 0 0 1 14 0" className="fill-brand-500" />
      <rect x="224" y="260" width="50" height="6" rx="3" className="fill-brand-500" opacity=".8" />
      {/* ข้าง: ป้าย 403 · การ์ดผู้ใช้ติดล็อก */}
      <rect x="338" y="64" width="70" height="32" rx="16" fill={WARN} stroke={SURFACE} strokeWidth="4" />
      <text x="373" y="86" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff" className="font-display">403</text>
      <g>
        <rect x="34" y="282" width="104" height="48" rx="12" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="34" y="282" width="104" height="48" rx="12" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <circle cx="60" cy="306" r="14" className="fill-brand-200" />
        <circle cx="60" cy="301" r="5" fill={SURFACE} /><path d="M51 315a9 9 0 0 1 18 0z" fill={SURFACE} />
        <rect x="82" y="298" width="44" height="6" rx="3" className="fill-brand-200" /><rect x="82" y="310" width="30" height="5" rx="2.5" className="fill-brand-100" />
        <circle cx="72" cy="318" r="8" fill={WARN} stroke={SURFACE} strokeWidth="2" />
        <path d="M69 318v-2a3 3 0 0 1 6 0v2" fill="none" stroke="#fff" strokeWidth="1.6" /><rect x="68" y="318" width="8" height="5" rx="1" fill="#fff" />
      </g>
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M70 120v14M63 127h14" /><path d="M420 220v12M414 226h12" /></g>
      <g className="fill-brand-200"><circle cx="52" cy="200" r="3.5" /><circle cx="436" cy="150" r="3" /></g>
    </Scene>
  );
}

/** art="keycard" — (ทางการ) แตะบัตรที่เครื่องอ่านข้างประตู แล้วขึ้น ✕ */
function KeycardArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="96" y="86" width="300" height="270" rx="18" className="fill-brand-50" />
      {/* ประตูกระจก */}
      <rect x="130" y="118" width="128" height="238" rx="6" className="fill-brand-200" />
      <rect x="140" y="128" width="108" height="228" rx="3" className="fill-brand-100" />
      <rect x="152" y="142" width="84" height="132" rx="6" fill={SURFACE} opacity=".75" />
      <path d="M166 160l30-14M166 184l52-24" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".9" />
      <rect x="226" y="226" width="9" height="46" rx="4.5" className="fill-brand-400" />
      {/* เครื่องอ่านบัตรติดผนัง */}
      <rect x="282" y="168" width="58" height="86" rx="12" className="fill-brand-500" />
      <rect x="324" y="170" width="14" height="82" rx="6" className="fill-brand-600" opacity=".35" />
      <circle cx="311" cy="188" r="14" fill={WARN} opacity=".25" />
      <circle cx="311" cy="188" r="7" fill={WARN} stroke={SURFACE} strokeWidth="2" />
      <g fill="none" stroke={SURFACE} strokeOpacity=".8" strokeWidth="3.5" strokeLinecap="round">
        <path d="M302 218a10 10 0 0 1 0 16M310 212a18 18 0 0 1 0 28M318 206a26 26 0 0 1 0 40" />
      </g>
      {/* บัตร */}
      <g transform="rotate(-12 376 232)">
        <rect x="332" y="200" width="96" height="62" rx="10" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="332" y="200" width="96" height="62" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
        <rect x="342" y="212" width="28" height="36" rx="5" className="fill-brand-100" />
        <circle cx="356" cy="225" r="6" className="fill-brand-300" /><path d="M346 246a10 10 0 0 1 20 0z" className="fill-brand-300" />
        <rect x="378" y="214" width="40" height="6" rx="3" className="fill-brand-300" />
        <rect x="378" y="226" width="28" height="5" rx="2.5" className="fill-brand-100" />
        <rect x="400" y="238" width="20" height="14" rx="3" fill={AMBER} />
      </g>
      {/* ป้าย ✕ เด้ง */}
      <circle cx="350" cy="138" r="20" fill={WARN} stroke={SURFACE} strokeWidth="4" />
      <path d="M343 131l14 14M357 131l-14 14" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M380 124l12-8M384 144h14M322 112l-6-10" stroke={WARN} strokeWidth="3.5" strokeLinecap="round" />
    </Scene>
  );
}

/** art="rope" — เชือกกั้นหน้าทางเข้า พรมแดง ป้ายห้ามเข้าแขวนบนเชือก */
function RopeArt({ className }: { className?: string }) {
  const post = (x: number) => (
    <g>
      <ellipse cx={x} cy="352" rx="26" ry="7" className="fill-brand-400" />
      <rect x={x - 6} y="214" width="12" height="138" rx="4" fill={AMBER} />
      <rect x={x - 6} y="214" width="5" height="138" rx="2" fill="#fff" opacity=".3" />
      <circle cx={x} cy="208" r="12" fill={AMBER} />
      <circle cx={x - 4} cy="204" r="3.5" fill="#fff" opacity=".6" />
    </g>
  );
  return (
    <Scene className={className}>
      {/* ทางเข้าด้านหลัง + พรม */}
      <path d="M176 330V140a64 64 0 0 1 128 0v190z" className="fill-brand-100" />
      <path d="M190 330V142a50 50 0 0 1 100 0v188z" className="fill-brand-50" />
      <path d="M240 92v238" className="stroke-brand-100" strokeWidth="4" />
      <circle cx="228" cy="236" r="4" className="fill-brand-200" /><circle cx="252" cy="236" r="4" className="fill-brand-200" />
      <path d="M196 330h88l36 26H160z" className="fill-brand-300" />
      <path d="M204 336h72" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
      {post(118)}
      {post(362)}
      {/* เชือก + ป้าย */}
      <path d="M126 214c40 70 188 70 228 0" fill="none" stroke={WARN} strokeWidth="11" strokeLinecap="round" />
      <path d="M130 214c40 60 180 60 220 0" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="3" strokeLinecap="round" />
      <path d="M226 266l-8 18M254 266l8 18" className="stroke-brand-400" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="204" y="282" width="72" height="44" rx="8" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" />
      <circle cx="240" cy="304" r="14" fill={WARN} />
      <rect x="230" y="301" width="20" height="6" rx="3" fill="#fff" />
    </Scene>
  );
}

/** art="door" — ประตูล็อกกลอนสายยู + แม่กุญแจ ป้ายห้ามเข้า · โคมไฟผนัง · แผงกดรหัส · พรมเช็ดเท้า */
function DoorArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="112" y="82" width="256" height="270" rx="14" className="fill-brand-50" />
      {/* โคมไฟผนัง */}
      <path d="M132 150h18" className="stroke-brand-400" strokeWidth="4" strokeLinecap="round" />
      <path d="M140 150v10" className="stroke-brand-400" strokeWidth="4" />
      <path d="M128 176l6-16h12l6 16z" fill={AMBER} />
      <path d="M128 176l-12 40h48l-12-40z" fill={amberSoft} opacity=".35" />
      {/* ประตู */}
      <rect x="168" y="96" width="144" height="256" rx="8" className="fill-brand-300" />
      <rect x="180" y="108" width="120" height="244" rx="3" className="fill-brand-200" />
      <rect x="194" y="174" width="92" height="66" rx="6" className="fill-brand-100" />
      <rect x="194" y="254" width="92" height="84" rx="6" className="fill-brand-100" />
      <path d="M186 114v232" stroke="#fff" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
      <circle cx="240" cy="140" r="22" fill={WARN} stroke={SURFACE} strokeWidth="4" />
      <rect x="227" y="136" width="26" height="8" rx="4" fill="#fff" />
      {/* กลอนสายยู + แม่กุญแจ */}
      <rect x="276" y="236" width="40" height="14" rx="3" className="fill-brand-500" />
      <circle cx="284" cy="243" r="2.5" fill={SURFACE} /><circle cx="296" cy="243" r="2.5" fill={SURFACE} />
      <path d="M306 250v8a6 6 0 0 0 12 0v-8" fill="none" className="stroke-brand-500" strokeWidth="4" />
      <Padlock x={312} y={266} s={0.8} />
      {/* พรมเช็ดเท้า */}
      <rect x="182" y="350" width="116" height="12" rx="4" fill={amberSoft} />
      <path d="M196 356h88" stroke={folderDark} strokeOpacity=".4" strokeWidth="2" strokeDasharray="4 4" />
      {/* แผงกดรหัส */}
      <rect x="330" y="198" width="30" height="46" rx="6" fill={SURFACE} className="stroke-brand-300" strokeWidth="2.5" />
      <circle cx="345" cy="207" r="3" fill={WARN} />
      <g className="fill-brand-200">{[0, 1, 2].flatMap((r) => [0, 1].map((c) => <circle key={`${r}${c}`} cx={340 + c * 10} cy={218 + r * 8} r="2.5" />))}</g>
    </Scene>
  );
}

/** art="vault" — ตู้เซฟตั้งพื้น ประตูกลม หมุดรอบขอบ พวงมาลัย แป้นรหัส · แท่งทอง · กองเหรียญ */
function VaultArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      {/* ตัวตู้ */}
      <rect x="150" y="334" width="26" height="18" rx="4" className="fill-brand-500" />
      <rect x="304" y="334" width="26" height="18" rx="4" className="fill-brand-500" />
      <rect x="132" y="100" width="216" height="240" rx="22" className="fill-brand-300" />
      <rect x="132" y="296" width="216" height="44" rx="0" className="fill-brand-400" opacity=".45" />
      <rect x="132" y="100" width="216" height="240" rx="22" fill="none" className="stroke-brand-400" strokeWidth="4" />
      <path d="M150 116h120" stroke="#fff" strokeOpacity=".4" strokeWidth="5" strokeLinecap="round" />
      {/* ประตูกลม */}
      <rect x="146" y="176" width="14" height="26" rx="4" className="fill-brand-600" />
      <rect x="146" y="238" width="14" height="26" rx="4" className="fill-brand-600" />
      <circle cx="240" cy="220" r="84" className="fill-brand-500" />
      <circle cx="240" cy="220" r="70" className="fill-brand-200" />
      <circle cx="240" cy="220" r="70" fill="none" className="stroke-brand-600" strokeWidth="3" opacity=".3" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={(240 + Math.cos(a) * 77).toFixed(2)} cy={(220 + Math.sin(a) * 77).toFixed(2)} r="3.5" className="fill-brand-200" />;
      })}
      <path d="M186 176a68 68 0 0 1 42-24" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" />
      {/* พวงมาลัย */}
      <g stroke={AMBER} strokeWidth="7" strokeLinecap="round">
        {[0, 90, 180, 270].map((r) => <path key={r} d="M240 220v-40" transform={`rotate(${r + 45} 240 220)`} />)}
      </g>
      {[0, 90, 180, 270].map((r) => <circle key={r} cx="240" cy="178" r="7" fill={AMBER} transform={`rotate(${r + 45} 240 220)`} />)}
      <circle cx="240" cy="220" r="20" fill="none" stroke={folderDark} strokeWidth="6" />
      <circle cx="240" cy="220" r="8" fill={folderDark} />
      {/* แป้นรหัส */}
      <circle cx="318" cy="128" r="15" fill={SURFACE} className="stroke-brand-500" strokeWidth="3" />
      <g className="stroke-brand-400" strokeWidth="2" strokeLinecap="round">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M318 115v3" transform={`rotate(${i * 45} 318 128)`} />)}</g>
      <path d="M318 128l5-7" className="stroke-brand-600" strokeWidth="3" strokeLinecap="round" />
      {/* ข้าง: แท่งทอง · กองเหรียญ */}
      {[[44, 336], [84, 336], [64, 314]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <path d={`M${x} ${y + 18}l8-18h28l8 18z`} fill={AMBER} />
          <path d={`M${x + 8} ${y}h28l-4 6h-20z`} fill="#fff" opacity=".35" />
          <path d={`M${x + 36} ${y}l8 18`} stroke={folderDark} strokeWidth="2" opacity=".35" />
        </g>
      ))}
      {[352, 344, 336, 328].map((y, i) => (
        <g key={y}>
          <ellipse cx={398 + (i % 2) * 3} cy={y} rx="20" ry="6" fill={folderDark} />
          <ellipse cx={398 + (i % 2) * 3} cy={y - 3} rx="20" ry="6" fill={AMBER} />
        </g>
      ))}
      <ellipse cx="434" cy="350" rx="12" ry="4" fill={AMBER} />
    </Scene>
  );
}

/** art="barrier" — ไม้กั้นทางลายแดงขาว ไฟแดง ป้ายหยุดแขวน · ป้อมยาม */
function BarrierArt({ className }: { className?: string }) {
  const clip = useId();
  const oct = (cx: number, cy: number, r: number) => Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
  return (
    <Scene className={className}>
      <circle cx="260" cy="214" r="110" className="fill-brand-50" />
      {/* ป้อมยาม */}
      <path d="M40 236l50-30 50 30z" fill={AMBER} />
      <rect x="50" y="236" width="80" height="118" className="fill-brand-200" />
      <rect x="62" y="250" width="56" height="36" rx="4" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" />
      <path d="M90 250v36M62 268h56" className="stroke-brand-300" strokeWidth="2" />
      <rect x="72" y="300" width="36" height="54" rx="3" className="fill-brand-300" />
      {/* เสาไม้กั้น + ไฟ */}
      <rect x="152" y="228" width="44" height="126" rx="8" className="fill-brand-500" />
      <rect x="182" y="232" width="10" height="118" rx="4" className="fill-brand-600" opacity=".35" />
      <circle cx="174" cy="250" r="12" fill={WARN} />
      <circle cx="174" cy="250" r="20" fill={WARN} opacity=".2" />
      {/* แขนไม้กั้น */}
      <clipPath id={clip}><rect x="174" y="206" width="246" height="20" rx="10" /></clipPath>
      <rect x="174" y="206" width="246" height="20" rx="10" fill={SURFACE} />
      <g clipPath={`url(#${clip})`} fill={WARN}>
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${196 + i * 40} 206h20l-10 20h-20z`} />)}
      </g>
      <rect x="174" y="206" width="246" height="20" rx="10" fill="none" className="stroke-brand-300" strokeWidth="2.5" />
      <circle cx="174" cy="216" r="9" className="fill-brand-600" />
      <path d="M412 226v128" className="stroke-brand-300" strokeWidth="7" strokeLinecap="round" />
      <path d="M402 226h20" className="stroke-brand-300" strokeWidth="5" strokeLinecap="round" />
      {/* ป้ายหยุด */}
      <path d="M290 226v16M318 226v16" className="stroke-brand-400" strokeWidth="2.5" />
      <polygon points={oct(304, 268, 28)} fill={WARN} stroke={SURFACE} strokeWidth="4" />
      <rect x="290" y="264" width="28" height="8" rx="4" fill="#fff" />
      <path d="M200 354h200" className="stroke-brand-200" strokeWidth="4" strokeDasharray="16 12" strokeLinecap="round" />
    </Scene>
  );
}

/* ── ภาพทางเลือกของ "ไม่พบหน้า" (ใช้กับ kind="notfound") ── */

/** art="browser" — (ทางการ) เบราว์เซอร์ URL ลิงก์เสีย หน้า 404 + ปุ่มกลับหน้าแรก · การ์ดแนะนำกลับหน้าแรก · ป้าย ? */
function BrowserArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <rect x="104" y="84" width="272" height="240" rx="18" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <path d="M104 102a18 18 0 0 1 18-18h236a18 18 0 0 1 18 18v14H104z" className="fill-brand-100" />
      {[122, 136, 150].map((cx) => <circle key={cx} cx={cx} cy="100" r="4" fill={SURFACE} />)}
      <rect x="166" y="92" width="196" height="17" rx="8.5" fill={SURFACE} />
      <rect x="176" y="98" width="110" height="5" rx="2.5" className="fill-brand-200" />
      <g transform="translate(346 100.5)" fill="none" stroke={WARN} strokeWidth="2" strokeLinecap="round">
        <path d="M-7 2l-2 2a3 3 0 0 1-4-4l2-2M7 -2l2-2a3 3 0 0 1 4 4l-2 2M-3 -5v-2M3 5v2" />
      </g>
      <text x="240" y="200" textAnchor="middle" fontSize="66" fontWeight="700" className="fill-brand-200 font-display">404</text>
      <rect x="186" y="216" width="108" height="8" rx="4" className="fill-brand-200" />
      <rect x="204" y="230" width="72" height="6" rx="3" className="fill-brand-100" />
      <rect x="194" y="250" width="92" height="28" rx="14" fill={AMBER} />
      <path d="M210 266l7-6 7 6v7h-14z" fill="#fff" />
      <rect x="230" y="261" width="44" height="6" rx="3" fill="#fff" opacity=".85" />
      {/* ข้าง: การ์ดกลับหน้าแรก · ป้าย ? */}
      <g>
        <rect x="34" y="282" width="104" height="44" rx="10" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="34" y="282" width="104" height="44" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <circle cx="58" cy="304" r="12" className="fill-brand-50" />
        <path d="M51 306l7-6 7 6v6h-14z" className="fill-brand-400" />
        <rect x="78" y="298" width="46" height="6" rx="3" className="fill-brand-200" /><rect x="78" y="310" width="30" height="5" rx="2.5" className="fill-brand-100" />
      </g>
      <circle cx="384" cy="80" r="22" fill={WARN} stroke={SURFACE} strokeWidth="4" />
      <Q x={384} y={74} s={0.4} stroke="#fff" w={14} />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M70 120v14M63 127h14" /><path d="M420 220v12M414 226h12" /></g>
      <g className="fill-brand-200"><circle cx="52" cy="200" r="3.5" /><circle cx="436" cy="150" r="3" /></g>
    </Scene>
  );
}

/** art="sitemap" — (ทางการ) แผนผังเว็บไซต์ มีหน้าหนึ่งหายไป (กรอบประแดง ?) */
function SitemapArt({ className }: { className?: string }) {
  const node = (cx: number, y: number, w: number, tone: 'root' | 'mid' | 'leaf') => (
    <g>
      <rect x={cx - w / 2} y={y} width={w} height="32" rx="8" fill={tone === 'root' ? AMBER : SURFACE} className={tone === 'root' ? undefined : 'stroke-brand-300'} strokeWidth="3" />
      <rect x={cx - w / 2 + 10} y={y + 10} width={w * 0.5} height="5" rx="2.5" fill={tone === 'root' ? '#fff' : B(300)} opacity={tone === 'root' ? 0.9 : 1} />
      <rect x={cx - w / 2 + 10} y={y + 19} width={w * 0.32} height="4" rx="2" fill={tone === 'root' ? '#fff' : B(100)} opacity={tone === 'root' ? 0.6 : 1} />
    </g>
  );
  return (
    <Scene className={className}>
      <circle cx="240" cy="214" r="124" className="fill-brand-50" />
      <g fill="none" className="stroke-brand-300" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M240 128v22M152 150h176M152 150v30M240 150v30M328 150v30" />
        <path d="M152 212v16M126 228h52M126 228v24M178 228v24M240 212v40" />
      </g>
      <path d="M328 212v40" fill="none" stroke={WARN} strokeWidth="3" strokeDasharray="4 6" strokeLinecap="round" />
      {node(240, 96, 84, 'root')}
      {node(152, 180, 68, 'mid')}
      {node(240, 180, 68, 'mid')}
      {node(328, 180, 68, 'mid')}
      {node(126, 252, 46, 'leaf')}
      {node(178, 252, 46, 'leaf')}
      {node(240, 252, 46, 'leaf')}
      {/* หน้าที่หาย */}
      <rect x="302" y="252" width="52" height="32" rx="8" fill={WARN} fillOpacity=".08" stroke={WARN} strokeWidth="3" strokeDasharray="6 5" />
      <Q x={328} y={262} s={0.4} stroke={WARN} w={13} />
      <path d="M368 240l10-8M372 262h12M366 282l10 6" stroke={WARN} strokeWidth="3" strokeLinecap="round" />
    </Scene>
  );
}

/** art="ufo" — ยูเอฟโอ (มีมนุษย์ต่างดาวในโดม) ยิงลำแสงดูดหน้าเว็บขึ้นไป บนพื้นเหลือรอยเส้นประของหน้า */
function UfoArt({ className }: { className?: string }) {
  const alien = `color-mix(in srgb, ${OK} 55%, rgb(var(--surface)))`;
  return (
    <Scene className={className} marks={false}>
      {/* ดาวเคราะห์ + ดาว */}
      <Saturn cx={96} cy={96} r={18} tilt={-18} />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M392 70v16M384 78h16" /><path d="M420 200v12M414 206h12" /><path d="M62 210v10M57 215h10" /></g>
      <g className="fill-brand-200"><circle cx="160" cy="60" r="3" /><circle cx="330" cy="54" r="3" /><circle cx="440" cy="130" r="3" /></g>
      {/* ลำแสงลงถึงพื้น */}
      <path d="M216 150h48l80 200H136z" fill={amberSoft} opacity=".28" />
      <path d="M224 150h32l50 200H174z" fill={amberSoft} opacity=".32" />
      <g fill={SURFACE}><circle cx="200" cy="300" r="3" /><circle cx="282" cy="276" r="2.5" /><circle cx="214" cy="214" r="2.5" /><circle cx="292" cy="326" r="2" /></g>
      <g fill={AMBER}><circle cx="262" cy="310" r="2.5" /><circle cx="226" cy="180" r="2" /></g>
      {/* รอยหน้าเว็บบนพื้น */}
      <rect x="194" y="326" width="92" height="26" rx="6" fill="none" className="stroke-brand-300" strokeWidth="3" strokeDasharray="7 6" />
      {/* หน้าเว็บ + การ์ดรูปภาพ ลอยขึ้น */}
      <g transform="rotate(14 240 256)">
        <path d="M208 220h52l20 20v58h-72z" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" strokeLinejoin="round" />
        <path d="M260 220v20h20" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinejoin="round" />
        <rect x="218" y="248" width="40" height="7" rx="3.5" className="fill-brand-300" />
        <rect x="218" y="262" width="52" height="5" rx="2.5" className="fill-brand-100" />
        <rect x="218" y="274" width="44" height="5" rx="2.5" className="fill-brand-100" />
      </g>
      <g transform="rotate(-12 250 186)">
        <rect x="230" y="170" width="40" height="32" rx="5" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <path d="M234 198l10-12 8 8 6-6 8 10z" className="fill-brand-200" />
        <circle cx="260" cy="179" r="3.5" fill={AMBER} />
      </g>
      <path d="M196 264l-10 4M292 236l10-6M200 296l-8 2M288 196l8-6" className="stroke-brand-300" strokeWidth="3" strokeLinecap="round" />
      {/* ยาน (เอียงเล็กน้อย) */}
      <g transform="rotate(-6 240 112)">
        <path d="M196 106a44 40 0 0 1 88 0z" className="fill-brand-50 stroke-brand-200" strokeWidth="3" />
        {/* มนุษย์ต่างดาว */}
        <path d="M232 80l-6-12M248 80l6-12" stroke={alien} strokeWidth="3" strokeLinecap="round" />
        <circle cx="226" cy="66" r="3.5" fill={alien} /><circle cx="254" cy="66" r="3.5" fill={alien} />
        <ellipse cx="240" cy="96" rx="20" ry="18" fill={alien} />
        <ellipse cx="232" cy="94" rx="5" ry="7" className="fill-brand-600" /><ellipse cx="248" cy="94" rx="5" ry="7" className="fill-brand-600" />
        <circle cx="233" cy="91" r="1.8" fill="#fff" /><circle cx="249" cy="91" r="1.8" fill="#fff" />
        <path d="M236 104q4 3 8 0" fill="none" className="stroke-brand-600" strokeWidth="2" strokeLinecap="round" />
        <path d="M206 96a36 32 0 0 1 20-24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" />
        {/* ตัวจาน */}
        <ellipse cx="240" cy="122" rx="104" ry="24" className="fill-brand-500" />
        <ellipse cx="240" cy="114" rx="96" ry="16" className="fill-brand-300" />
        <path d="M156 112a96 16 0 0 1 60-12" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
        {[160, 188, 216, 240, 264, 292, 320].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy={i === 0 || i === 6 ? 126 : 132} r="7" fill={i % 2 ? SURFACE : AMBER} opacity=".35" />
            <circle cx={x} cy={i === 0 || i === 6 ? 126 : 132} r="4" fill={i % 2 ? SURFACE : AMBER} />
          </g>
        ))}
        <path d="M212 142a28 10 0 0 0 56 0z" className="fill-brand-600" />
        <ellipse cx="240" cy="144" rx="22" ry="5" fill={AMBER} />
      </g>
    </Scene>
  );
}

/** art="deadend" — ถนนจบที่แผงกั้น ป้ายทางตัน · ก้อนหิน */
function DeadEndArt({ className }: { className?: string }) {
  const clip = useId();
  return (
    <Scene className={className}>
      <clipPath id={`${clip}-sky`}><circle cx="240" cy="200" r="120" /></clipPath>
      <circle cx="240" cy="200" r="120" className="fill-brand-50" />
      <path d="M110 240c44-24 86-20 130-6 44-16 96-20 132 6v90H110z" className="fill-brand-100" clipPath={`url(#${clip}-sky)`} />
      {/* ถนน */}
      <path d="M146 356L222 206h36l76 150z" className="fill-brand-200" />
      <path d="M240 346V222" stroke={SURFACE} strokeWidth="5" strokeDasharray="16 12" strokeLinecap="round" />
      <path d="M146 356L222 206M334 356L258 206" className="stroke-brand-300" strokeWidth="3" />
      {/* แผงกั้นปลายถนน */}
      <path d="M210 198v18M270 198v18" className="stroke-brand-500" strokeWidth="5" strokeLinecap="round" />
      <clipPath id={clip}><rect x="196" y="176" width="88" height="24" rx="4" /></clipPath>
      <rect x="196" y="176" width="88" height="24" rx="4" fill={SURFACE} />
      <g clipPath={`url(#${clip})`} fill={WARN}>{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${190 + i * 22} 176h12l-12 24h-12z`} />)}</g>
      <rect x="196" y="176" width="88" height="24" rx="4" fill="none" className="stroke-brand-300" strokeWidth="2" />
      <circle cx="200" cy="170" r="5" fill={AMBER} /><circle cx="280" cy="170" r="5" fill={AMBER} />
      {/* ป้ายทางตัน */}
      <path d="M372 354V230" className="stroke-brand-400" strokeWidth="6" strokeLinecap="round" />
      <path d="M372 172l34 34-34 34-34-34z" fill={AMBER} stroke={SURFACE} strokeWidth="4" strokeLinejoin="round" />
      <path d="M356 196h32M372 196v26" stroke={folderDark} strokeWidth="6" strokeLinecap="round" />
      {/* ข้าง: ก้อนหิน */}
      <path d="M64 356c4-18 36-18 40 0z" className="fill-brand-200" /><path d="M100 358c2-10 18-10 20 0z" className="fill-brand-300" />
    </Scene>
  );
}

/** art="maze" — เขาวงกตไม่มีทางออก จุดตัวเราเดินวนจนหลง */
function MazeArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="130" y="92" width="220" height="220" rx="16" className="fill-brand-50" />
      <rect x="140" y="102" width="200" height="200" rx="10" fill={SURFACE} className="stroke-brand-400" strokeWidth="7" />
      <g fill="none" className="stroke-brand-300" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M180 102v40h40M260 102v80h-40v40M300 142h-20M140 182h40v40M180 262h40v-40h40M300 182v80h-40M300 222h40M220 262v40M140 222h0" />
        <path d="M260 262v-0" />
      </g>
      {/* เส้นทางที่เดินวน */}
      <path d="M160 282v-20 0M160 282c0-30 0-50 0-60s20-20 40-20 20 20 40 20" fill="none" stroke={AMBER} strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      <circle cx="240" cy="242" r="10" fill={AMBER} stroke={SURFACE} strokeWidth="3" />
      <path d="M252 226a12 12 0 0 1 10-14h30a10 10 0 0 1 10 10v12a10 10 0 0 1-10 10h-22l-10 8v-8a10 10 0 0 1-8-8z" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
      <Q x={281} y={222} s={0.36} stroke={B(400)} w={13} />
      {/* ข้าง: ธงจุดเริ่ม · เข็มทิศ */}
      <path d="M80 356v-60" stroke={folderDark} strokeWidth="5" strokeLinecap="round" />
      <path d="M82 298h34l-9 11 9 11H82z" fill={AMBER} />
      <circle cx="408" cy="332" r="22" fill={SURFACE} className="stroke-brand-300" strokeWidth="5" />
      <path d="M408 316l6 16h-12z" fill={WARN} /><path d="M402 332h12l-6 16z" className="fill-brand-300" />
    </Scene>
  );
}

/** art="ghost" — ผีน้อยลอยถือกระดาษเปล่า (หน้าหายไปแล้ว) · จันทร์เสี้ยว */
function GhostArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <circle cx="240" cy="206" r="116" className="fill-brand-50" />
      <path d="M96 76a26 26 0 1 0 26 36 20 20 0 1 1-26-36z" fill={amberSoft} />
      <ellipse cx="240" cy="346" rx="56" ry="8" className="fill-brand-100" />
      {/* ตัวผี */}
      <path d="M186 298V178a54 54 0 0 1 108 0v120l-13.5-12-13.5 12-13.5-12-13.5 12-13.5-12-13.5 12-13.5-12z" fill={SURFACE} className="stroke-brand-200" strokeWidth="4" strokeLinejoin="round" />
      <path d="M200 176a40 40 0 0 1 22-32" fill="none" className="stroke-brand-50" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="222" cy="186" rx="7" ry="10" className="fill-brand-600" />
      <ellipse cx="258" cy="186" rx="7" ry="10" className="fill-brand-600" />
      <circle cx="224" cy="182" r="2.5" fill="#fff" /><circle cx="260" cy="182" r="2.5" fill="#fff" />
      <ellipse cx="240" cy="208" rx="6" ry="7" className="fill-brand-600" />
      <ellipse cx="210" cy="204" rx="8" ry="5" fill={WARN} opacity=".25" /><ellipse cx="270" cy="204" rx="8" ry="5" fill={WARN} opacity=".25" />
      {/* กระดาษเปล่า */}
      <g transform="rotate(-6 240 262)">
        <rect x="206" y="226" width="68" height="78" rx="6" className="fill-brand-100 stroke-brand-200" strokeWidth="3" />
        <Q x={240} y={252} s={0.55} stroke={B(300)} w={12} />
      </g>
      <ellipse cx="204" cy="252" rx="10" ry="8" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
      <ellipse cx="276" cy="246" rx="10" ry="8" fill={SURFACE} className="stroke-brand-200" strokeWidth="3" />
      <path d="M146 230c-10 4-14 12-12 20M334 220c10 4 14 12 12 20" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 7" />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M392 74v18M383 83h18" /><path d="M150 120v10M145 125h10" /></g>
      <g className="fill-brand-200"><circle cx="54" cy="200" r="3.5" /><circle cx="430" cy="180" r="3" /></g>
    </Scene>
  );
}

/* ── ภาพทางเลือกของ "ทำครบแล้ว" (ใช้กับ kind="done") ── */

const Check = ({ x, y, s = 1, color = '#fff', w = 3 }: { x: number; y: number; s?: number; color?: string; w?: number }) => (
  <path d={`M${x - 6 * s} ${y}l${4 * s} ${4 * s} ${8 * s} ${-9 * s}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);

/** art="allclear" — (ทางการ) หน้าต่างรายการงานติ๊กครบ แถบความคืบหน้า 100% · toast สำเร็จ · ป้ายถูก */
function AllClearArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <rect x="104" y="84" width="272" height="240" rx="18" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <path d="M104 102a18 18 0 0 1 18-18h236a18 18 0 0 1 18 18v10H104z" className="fill-brand-100" />
      {[124, 138, 152].map((cx) => <circle key={cx} cx={cx} cy="98" r="4" fill={SURFACE} />)}
      <rect x="124" y="126" width="180" height="10" rx="5" className="fill-brand-100" />
      <rect x="124" y="126" width="180" height="10" rx="5" fill={OK} />
      <rect x="316" y="124" width="40" height="14" rx="7" fill={OK} opacity=".15" />
      <rect x="324" y="129" width="24" height="4" rx="2" fill={OK} />
      {[154, 190, 226].map((y, i) => (
        <g key={y}>
          <rect x="124" y={y} width="24" height="24" rx="7" fill={OK} />
          <Check x={136} y={y + 12} s={0.8} />
          <rect x="160" y={y + 8} width={[150, 120, 136][i]} height="8" rx="4" className="fill-brand-100" />
          <path d={`M156 ${y + 12}h${[158, 128, 144][i]}`} className="stroke-brand-300" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      <rect x="150" y="266" width="206" height="38" rx="10" fill={OK} fillOpacity=".12" />
      <circle cx="172" cy="285" r="11" fill={OK} />
      <Check x={172} y={285} s={0.7} w={2.6} />
      <rect x="192" y="279" width="96" height="7" rx="3.5" fill={OK} opacity=".7" />
      <rect x="192" y="291" width="60" height="5" rx="2.5" fill={OK} opacity=".4" />
      {/* ข้าง: toast สำเร็จ · ป้ายถูก */}
      <g>
        <rect x="34" y="282" width="104" height="44" rx="10" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="34" y="282" width="104" height="44" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <rect x="34" y="282" width="7" height="44" rx="3.5" fill={OK} />
        <circle cx="58" cy="304" r="8" fill={OK} />
        <Check x={58} y={304} s={0.5} w={2} />
        <rect x="74" y="298" width="52" height="6" rx="3" className="fill-brand-200" /><rect x="74" y="310" width="34" height="5" rx="2.5" className="fill-brand-100" />
      </g>
      <circle cx="380" cy="82" r="24" fill={OK} stroke={SURFACE} strokeWidth="4" />
      <Check x={380} y={82} s={1.2} w={4} />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M70 120v14M63 127h14" /><path d="M420 220v12M414 226h12" /></g>
      <g className="fill-brand-200"><circle cx="52" cy="200" r="3.5" /><circle cx="436" cy="150" r="3" /></g>
    </Scene>
  );
}

/** art="inbox" — (ทางการ) กล่องจดหมายว่าง (inbox zero) เครื่องหมายถูกลอย ซองจดหมายบินออกไปพร้อมติ๊ก */
function InboxArt({ className }: { className?: string }) {
  const env = (x: number, y: number, r: number) => (
    <g transform={`rotate(${r} ${x} ${y})`}>
      <rect x={x - 26} y={y - 17} width="52" height="34" rx="5" fill={amberSoft} />
      <path d={`M${x - 24} ${y - 14}l24 17 24-17`} fill="none" stroke={folderDark} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx={x + 22} cy={y - 15} r="9" fill={OK} stroke={SURFACE} strokeWidth="2.5" />
      <Check x={x + 22} y={y - 15} s={0.5} w={2} />
    </g>
  );
  return (
    <Scene className={className}>
      <circle cx="240" cy="214" r="112" className="fill-brand-50" />
      <path d="M126 148c-20-6-34 4-40 18M354 160c20-4 32 6 36 20" fill="none" className="stroke-brand-300" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />
      {env(82, 196, -16)}
      {env(400, 204, 14)}
      {/* เครื่องหมายถูก */}
      <circle cx="240" cy="132" r="34" fill={OK} opacity=".18" />
      <circle cx="240" cy="132" r="26" fill={OK} />
      <Check x={240} y={132} s={1.5} w={5} />
      <path d="M200 98l-8-8M280 98l8-8M240 86v-12" fill="none" stroke={OK} strokeWidth="3.5" strokeLinecap="round" opacity=".6" />
      {/* ถาด */}
      <path d="M148 226l28-48h128l28 48z" className="fill-brand-100 stroke-brand-200" strokeWidth="3" strokeLinejoin="round" />
      <path d="M140 226h62l12 24h52l12-24h62v74a14 14 0 0 1-14 14H154a14 14 0 0 1-14-14z" className="fill-brand-300" />
      <path d="M140 226h62l12 24h52l12-24h62" fill="none" className="stroke-brand-400" strokeWidth="3" strokeLinejoin="round" />
      <path d="M154 272v26" stroke="#fff" strokeOpacity=".4" strokeWidth="5" strokeLinecap="round" />
      <rect x="216" y="276" width="48" height="22" rx="11" fill={SURFACE} />
      <text x="240" y="293" textAnchor="middle" fontSize="16" fontWeight="700" fill={OK} className="font-display">0</text>
    </Scene>
  );
}

/** art="trophy" — ถ้วยรางวัลบนแท่นอันดับ 1 กระดาษโปรย สายรุ้ง */
function TrophyArt({ className }: { className?: string }) {
  const confetti: [number, number, number, string][] = [
    [120, 120, 30, AMBER], [360, 110, -20, B(400)], [140, 220, 60, B(300)], [356, 230, -45, OK], [180, 84, -30, OK], [310, 80, 40, AMBER], [110, 170, 10, B(500)], [378, 168, 70, B(200)],
  ];
  return (
    <Scene className={className}>
      <circle cx="240" cy="196" r="110" className="fill-brand-50" />
      {confetti.map(([x, y, r, c]) => <rect key={`${x}-${y}`} x={x - 6} y={y - 3} width="12" height="6" rx="2" fill={c} transform={`rotate(${r} ${x} ${y})`} />)}
      <path d="M150 150c10-14 4-24 14-36M334 140c-8-14 0-26-10-38" fill="none" stroke={AMBER} strokeWidth="3.5" strokeLinecap="round" />
      {/* หูถ้วย */}
      <path d="M196 134h-16a20 20 0 0 0 4 40h12M284 134h16a20 20 0 0 1-4 40h-12" fill="none" stroke={AMBER} strokeWidth="9" strokeLinecap="round" />
      {/* ถ้วย */}
      <path d="M192 116h96v42a48 48 0 0 1-96 0z" fill={AMBER} />
      <path d="M248 116h40v42a48 48 0 0 1-40 47z" fill={folderDark} opacity=".35" />
      <rect x="188" y="108" width="104" height="14" rx="5" fill={folderDark} />
      <path d="M206 134v26a32 32 0 0 0 12 22" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="6" strokeLinecap="round" />
      <path d="M240 136l5 10 11 1.6-8 7.8 1.9 11-9.9-5.2-9.9 5.2 1.9-11-8-7.8 11-1.6z" fill="#fff" opacity=".9" />
      <rect x="232" y="204" width="16" height="30" fill={folderDark} />
      <rect x="212" y="232" width="56" height="14" rx="4" fill={AMBER} />
      <rect x="202" y="246" width="76" height="18" rx="5" className="fill-brand-500" />
      {/* แท่น */}
      <rect x="168" y="264" width="144" height="88" rx="6" className="fill-brand-200" />
      <rect x="168" y="264" width="144" height="12" rx="4" className="fill-brand-300" />
      <text x="240" y="330" textAnchor="middle" fontSize="44" fontWeight="700" className="fill-brand-400 font-display">1</text>
    </Scene>
  );
}

/** art="summit" — ปักธงบนยอดเขา (มีหิมะ) เส้นทางเดินขึ้น · ดวงอาทิตย์ · เมฆ */
function SummitArt({ className }: { className?: string }) {
  // หิมะ: ขอบตามแนวลาดเขา ขอบล่างหยัก · ครึ่งขวาเป็นเงา
  const cap = (pts: string, shade: string) => (
    <g>
      <polygon points={pts} fill={SURFACE} />
      <polygon points={shade} className="fill-brand-100" />
    </g>
  );
  return (
    <Scene className={className}>
      <circle cx="240" cy="226" r="132" className="fill-brand-50" />
      <circle cx="350" cy="112" r="24" fill={amberSoft} />
      <path d="M118 126c3-10 18-12 23-3 9-3 17 5 12 13h-39c-5-3-3-9 4-10z" fill={SURFACE} />
      <path d="M56 354L156 196l96 158z" className="fill-brand-200" />
      {cap('156,196 137,226 146,220 154,232 162,222 174,226', '156,196 174,226 162,222 156,228')}
      <path d="M298 354l82-128 82 128z" className="fill-brand-200" />
      {cap('380,226 364,250 372,245 379,254 386,246 395,250', '380,226 395,250 386,246 380,251')}
      <path d="M104 354L240 128l136 226z" className="fill-brand-300" />
      <path d="M240 128l136 226H240z" className="fill-brand-400" opacity=".45" />
      {cap('240,128 205,186 218,178 230,192 242,180 256,192 266,180 275,186', '240,128 275,186 266,180 256,192 242,180 240,183')}
      {/* เส้นทาง */}
      <path d="M190 352c10-26 50-34 34-66s30-38 18-74 6-50 0-76" fill="none" stroke={AMBER} strokeWidth="3.5" strokeDasharray="2 9" strokeLinecap="round" />
      {/* ธง */}
      <path d="M240 130V70" stroke={folderDark} strokeWidth="4" strokeLinecap="round" />
      <path d="M242 72h46l-11 13 11 13h-46z" fill={OK} />
      <Check x={260} y={85} s={0.9} w={3} />
      <path d="M220 74l-8-6M260 60l4-10M300 108l10 2" stroke={AMBER} strokeWidth="3" strokeLinecap="round" />
    </Scene>
  );
}

/** art="party" — ธงราว ลูกโป่ง พลุกระดาษ กล่องของขวัญ */
function PartyArt({ className }: { className?: string }) {
  const flags = [100, 140, 180, 220, 260, 300, 340, 380];
  const sag = (x: number) => 84 + 40 * Math.sin(((x - 90) / 300) * Math.PI);
  return (
    <Scene className={className} marks={false}>
      <path d="M86 84q154 80 308 0" fill="none" className="stroke-brand-300" strokeWidth="2.5" />
      {flags.map((x, i) => {
        const y = sag(x);
        return <path key={x} d={`M${x - 14} ${(y - 2).toFixed(1)}h28l-14 ${26}z`} fill={[AMBER, B(400), B(200), OK][i % 4]} />;
      })}
      {/* ลูกโป่ง */}
      <path d="M336 214c-6 40 14 70 4 130M372 236c0 40-20 60-26 108M306 238c10 40 20 66 30 106" fill="none" className="stroke-brand-300" strokeWidth="2" />
      <ellipse cx="336" cy="184" rx="28" ry="32" className="fill-brand-400" />
      <ellipse cx="374" cy="210" rx="24" ry="28" fill={AMBER} />
      <ellipse cx="304" cy="214" rx="22" ry="26" className="fill-brand-200" />
      <path d="M324 168a14 14 0 0 1 10-10M364 196a12 12 0 0 1 8-8M294 202a10 10 0 0 1 8-8" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
      {/* พลุกระดาษ */}
      <path d="M96 334L150 254l22 18z" fill={AMBER} />
      <path d="M112 312l14 12M126 290l14 12" stroke="#fff" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round" />
      <path d="M164 248c6-20 24-24 22-44M172 262c20-8 34 2 50-10M158 240c-6-18 4-34-6-48" fill="none" className="stroke-brand-400" strokeWidth="3.5" strokeLinecap="round" />
      {([[206, 190, AMBER], [230, 226, OK], [190, 160, B(300)], [250, 180, B(500)], [216, 248, B(200)]] as const).map(([x, y, c], i) => (
        <rect key={i} x={x - 5} y={y - 3} width="10" height="6" rx="2" fill={c} transform={`rotate(${i * 37} ${x} ${y})`} />
      ))}
      <g fill={AMBER}><circle cx="236" cy="150" r="4" /><circle cx="270" cy="228" r="3.5" /></g>
      {/* ของขวัญ */}
      <rect x="196" y="292" width="92" height="60" rx="6" className="fill-brand-300" />
      <rect x="190" y="276" width="104" height="22" rx="6" className="fill-brand-400" />
      <rect x="234" y="276" width="16" height="76" fill={AMBER} />
      <path d="M242 276c-10-18-34-18-30-4 4 10 22 6 30 4zM242 276c10-18 34-18 30-4-4 10-22 6-30 4z" fill={AMBER} />
    </Scene>
  );
}

/** art="coffee" — แก้วกาแฟลายหัวใจมีไอ (พักได้แล้ว) · แล็ปท็อปพับปิด · คุกกี้ */
function CoffeeArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <circle cx="240" cy="210" r="108" className="fill-brand-50" />
      {/* ไอ */}
      <path d="M214 160c-10-14 10-22 0-38M240 154c-10-16 10-26 0-44M266 160c-10-14 10-22 0-38" fill="none" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      {/* จานรอง + แก้ว */}
      <ellipse cx="240" cy="318" rx="86" ry="16" className="fill-brand-200" />
      <ellipse cx="240" cy="314" rx="70" ry="10" className="fill-brand-100" />
      <path d="M290 212h12a26 26 0 0 1 0 52h-16" fill="none" className="stroke-brand-400" strokeWidth="12" />
      <path d="M184 182h112v96a28 28 0 0 1-28 28h-56a28 28 0 0 1-28-28z" className="fill-brand-400" />
      <path d="M262 186h34v92a28 28 0 0 1-28 28h-6z" className="fill-brand-500" opacity=".4" />
      <path d="M198 200v70" stroke="#fff" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="240" cy="182" rx="56" ry="12" className="fill-brand-500" />
      <ellipse cx="240" cy="184" rx="48" ry="9" fill={amberSoft} />
      <path d="M240 189c-9-3-15-4-15-6.5a7 3.2 0 0 1 15 0 7 3.2 0 0 1 15 0c0 2.5-6 3.5-15 6.5z" fill={SURFACE} /> {/* หัวใจแบนราบบนผิวกาแฟ */}
      <circle cx="240" cy="244" r="16" fill={SURFACE} opacity=".9" />
      <Check x={240} y={244} s={1} color={OK} w={3.5} />
      {/* ข้าง: หนังสือซ้อน + แว่น · คุกกี้บนจาน */}
      <rect x="38" y="330" width="104" height="22" rx="3" className="fill-brand-300" />
      <rect x="128" y="333" width="10" height="16" rx="1.5" fill={SURFACE} />
      <path d="M50 336v10" stroke="#fff" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
      <rect x="48" y="312" width="88" height="19" rx="3" fill={AMBER} />
      <rect x="124" y="315" width="9" height="13" rx="1.5" fill={SURFACE} />
      <path d="M80 331v16l5-4 5 4v-16" className="fill-brand-500" />
      <g fill="none" stroke={folderDark} strokeWidth="3">
        <circle cx="76" cy="303" r="8" /><circle cx="100" cy="303" r="8" />
        <path d="M84 302q4-3 8 0M68 301l-8-4M108 301l8-4" strokeLinecap="round" />
      </g>
      <ellipse cx="410" cy="350" rx="38" ry="8" className="fill-brand-200" />
      <ellipse cx="410" cy="347" rx="30" ry="5" className="fill-brand-100" />
      {[340, 331, 322].map((y, i) => (
        <g key={y}>
          <ellipse cx={410 + (i === 1 ? 4 : i === 2 ? -2 : 0)} cy={y + 4} rx="20" ry="6" fill={folderDark} opacity=".55" />
          <ellipse cx={410 + (i === 1 ? 4 : i === 2 ? -2 : 0)} cy={y} rx="20" ry="6" fill={amberSoft} />
        </g>
      ))}
      <g fill={folderDark}><circle cx="402" cy="321" r="1.8" /><circle cx="413" cy="323" r="1.8" /><circle cx="417" cy="319" r="1.5" /></g>
    </Scene>
  );
}

/* ── ภาพทางเลือกของ "ไม่มีการแจ้งเตือน" (ใช้กับ kind="quiet") ── */

/** ไอคอนกระดิ่งเล็ก (ใช้ซ้ำ) */
function BellIcon({ x, y, s = 1, color }: { x: number; y: number; s?: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <path d="M-11 6h22l-3-5v-9a8 8 0 0 0-16 0v9z" />
      <circle cx="0" cy="9" r="3" />
      <circle cx="0" cy="-17" r="2" />
    </g>
  );
}

/** art="panel" — (ทางการ) กล่องแจ้งเตือนที่เปิดจากปุ่มกระดิ่ง ว่าง "อ่านครบแล้ว" · การ์ดตั้งค่าเปิดสวิตช์ */
function PanelArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <circle cx="312" cy="72" r="24" className="fill-brand-100" />
      <BellIcon x={312} y={72} s={1} color={B(400)} />
      <rect x="128" y="112" width="232" height="214" rx="16" className="fill-brand-100" transform="translate(4 6)" />
      <path d="M300 112l12-14 12 14z" fill={SURFACE} />
      <rect x="128" y="112" width="232" height="214" rx="16" fill={SURFACE} className="stroke-brand-100" strokeWidth="3" />
      <path d="M300 113.5l12-14 12 14" fill={SURFACE} className="stroke-brand-100" strokeWidth="3" strokeLinejoin="round" />
      <rect x="300" y="110" width="24" height="6" fill={SURFACE} />
      <rect x="146" y="132" width="80" height="9" rx="4.5" className="fill-brand-300" />
      <rect x="296" y="134" width="46" height="6" rx="3" className="fill-brand-200" />
      <path d="M146 156h196" className="stroke-brand-100" strokeWidth="2" />
      <circle cx="244" cy="208" r="30" className="fill-brand-50" />
      <BellIcon x={244} y={208} s={1.3} color={B(300)} />
      <circle cx="262" cy="190" r="11" fill={OK} stroke={SURFACE} strokeWidth="3" />
      <Check x={262} y={190} s={0.55} w={2.4} />
      <rect x="196" y="252" width="96" height="8" rx="4" className="fill-brand-200" />
      <rect x="212" y="266" width="64" height="6" rx="3" className="fill-brand-100" />
      <g opacity=".35">{[288, 304].map((y) => <rect key={y} x="146" y={y} width="196" height="8" rx="4" className="fill-brand-50" />)}</g>
      {/* ข้าง: การ์ดตั้งค่าเปิดสวิตช์ */}
      <g>
        <rect x="34" y="282" width="104" height="44" rx="10" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="34" y="282" width="104" height="44" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <rect x="46" y="296" width="44" height="6" rx="3" className="fill-brand-200" /><rect x="46" y="308" width="30" height="5" rx="2.5" className="fill-brand-100" />
        <rect x="98" y="296" width="30" height="16" rx="8" fill={OK} />
        <circle cx="120" cy="304" r="6" fill={SURFACE} />
      </g>
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M80 110v14M73 117h14" /><path d="M420 220v12M414 226h12" /></g>
      <g className="fill-brand-200"><circle cx="52" cy="200" r="3.5" /><circle cx="436" cy="150" r="3" /></g>
    </Scene>
  );
}

/** art="lockscreen" — (ทางการ) หน้าจอล็อกมือถือ โหมดห้ามรบกวน ไม่มีแจ้งเตือน · นาฬิกาปลุก */
function LockscreenArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <rect x="176" y="72" width="128" height="268" rx="24" className="fill-brand-500" />
      <path d="M280 74h2a22 22 0 0 1 22 22v220a22 22 0 0 1-22 22h-2z" className="fill-brand-600" opacity=".35" />
      <rect x="186" y="86" width="108" height="240" rx="15" className="fill-brand-50" />
      <rect x="222" y="92" width="36" height="9" rx="4.5" className="fill-brand-500" />
      <path d="M235 120v-3a5 5 0 0 1 10 0v3" fill="none" className="stroke-brand-300" strokeWidth="2.2" />
      <rect x="232" y="119" width="16" height="11" rx="2.5" className="fill-brand-300" />
      <text x="240" y="170" textAnchor="middle" fontSize="38" fontWeight="700" className="fill-brand-400 font-display">9:41</text>
      <rect x="212" y="180" width="56" height="6" rx="3" className="fill-brand-200" />
      <rect x="206" y="200" width="68" height="24" rx="12" fill={SURFACE} />
      <path d="M220 206a7 7 0 1 0 7 10 5.5 5.5 0 1 1-7-10z" fill={AMBER} />
      <rect x="234" y="209" width="30" height="6" rx="3" className="fill-brand-200" />
      <g opacity=".5"><rect x="200" y="244" width="80" height="6" rx="3" className="fill-brand-100" /><rect x="214" y="256" width="52" height="5" rx="2.5" className="fill-brand-100" /></g>
      <circle cx="206" cy="304" r="10" className="fill-brand-100" /><circle cx="274" cy="304" r="10" className="fill-brand-100" />
      <rect x="220" y="316" width="40" height="4" rx="2" className="fill-brand-300" />
      {/* ข้าง: นาฬิกาปลุก · zz */}
      <path d="M58 300l-10-10M106 300l10-10" className="stroke-brand-400" strokeWidth="6" strokeLinecap="round" />
      <circle cx="82" cy="320" r="28" fill={SURFACE} className="stroke-brand-300" strokeWidth="6" />
      <path d="M82 304v16l10 6" fill="none" className="stroke-brand-500" strokeWidth="4" strokeLinecap="round" />
      <path d="M64 348l-6 8M100 348l6 8" className="stroke-brand-400" strokeWidth="5" strokeLinecap="round" />
      <g className="fill-brand-300 font-display" fontWeight="700"><text x="340" y="150" fontSize="28">z</text><text x="362" y="124" fontSize="22">z</text><text x="380" y="104" fontSize="16">z</text></g>
    </Scene>
  );
}

/** art="mailbox" — ตู้จดหมาย (มองตรง) ฝาเปิด ข้างในว่างมีใยแมงมุม ธงพับลง */
function MailboxArt({ className }: { className?: string }) {
  const clip = useId();
  // ใยแมงมุมทรงกลมขึงเต็มช่วงบนของปากตู้: เส้นรัศมี + วงใยหย่อนระหว่างเส้น
  const web = (() => {
    const c: [number, number] = [240, 172];
    const angs = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2 + 0.2);
    const at = (a: number, r: number) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r].map((v) => v.toFixed(1)).join(' ');
    let d = angs.map((a) => `M${c[0]} ${c[1]}L${at(a, 60)}`).join('');
    [9, 18, 28, 38].forEach((r) => {
      d += `M${at(angs[0], r)}`;
      for (let i = 1; i <= angs.length; i++) d += `Q${at((angs[i - 1] + (angs[i] ?? angs[0] + Math.PI * 2)) / 2, r * 0.84)} ${at(angs[i % angs.length], r)}`;
    });
    return { d };
  })();
  return (
    <Scene className={className}>
      <circle cx="240" cy="200" r="112" className="fill-brand-50" />
      <rect x="228" y="256" width="24" height="98" rx="3" fill={folderDark} />
      <path d="M233 262v86" stroke="#fff" strokeOpacity=".25" strokeWidth="4" strokeLinecap="round" />
      {/* ตัวตู้ */}
      <path d="M176 258V170a64 64 0 0 1 128 0v88z" className="fill-brand-400" />
      <path d="M262 110a64 64 0 0 1 42 60v88h-26v-88a64 64 0 0 0-16-60z" className="fill-brand-500" opacity=".45" />
      <path d="M190 172a50 50 0 0 1 26-44" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="5" strokeLinecap="round" />
      {/* ปากตู้ว่าง + ใยแมงมุม */}
      <clipPath id={clip}><path d="M194 250V174a46 46 0 0 1 92 0v76z" /></clipPath>
      <path d="M194 250V174a46 46 0 0 1 92 0v76z" className="fill-brand-600" opacity=".55" />
      <g clipPath={`url(#${clip})`} fill="none" stroke={SURFACE} strokeOpacity=".85" strokeWidth="1.4" strokeLinecap="round">
        <path d={web.d} />
        <path d="M240 172v52" strokeWidth="1" />
      </g>
      {/* แมงมุม: หัวเล็ก ท้องใหญ่ ขา 8 ขางอที่เข่า */}
      <g fill="none" stroke={SURFACE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M237 228l-7-7-4 5M237 230l-9-4-5 6M237 233l-9 1-4 7M238 236l-6 5-2 7" />
        <path d="M243 228l7-7 4 5M243 230l9-4 5 6M243 233l9 1 4 7M242 236l6 5 2 7" />
      </g>
      <circle cx="240" cy="227" r="3.5" fill={SURFACE} />
      <ellipse cx="240" cy="236" rx="5.5" ry="6.5" fill={SURFACE} />
      <path d="M194 250V174a46 46 0 0 1 92 0v76" fill="none" className="stroke-brand-300" strokeWidth="3" />
      {/* ฝาพับลงมาหาคนดู */}
      <path d="M190 250h100l16 26H174z" className="fill-brand-300" />
      <path d="M190 250h100" className="stroke-brand-500" strokeWidth="3" strokeLinecap="round" />
      <rect x="232" y="260" width="16" height="7" rx="3" fill={AMBER} />
      {/* ธงพับลง */}
      <circle cx="312" cy="196" r="5" className="fill-brand-600" />
      <rect x="306" y="196" width="12" height="52" rx="4" fill={WARN} />
      {/* ข้าง: ซองว่างเส้นประ · หญ้า */}
      <g transform="rotate(10 404 330)">
        <rect x="382" y="316" width="46" height="30" rx="4" fill="none" className="stroke-brand-300" strokeWidth="2.5" strokeDasharray="5 5" />
        <path d="M384 318l21 15 21-15" fill="none" className="stroke-brand-300" strokeWidth="2.5" strokeDasharray="5 5" />
      </g>
      <path d="M210 354c-2-12 0-20 4-26M220 354c0-10 4-18 10-22M260 354c0-10-2-18-6-24M268 354c2-10 8-16 14-18" fill="none" className="stroke-brand-300" strokeWidth="3" strokeLinecap="round" />
    </Scene>
  );
}

/** art="zen" — สวนเซน หินซ้อน ทรายคราดเป็นเส้น · โคมหิน · พุ่มมอส */
function ZenArt({ className }: { className?: string }) {
  const clip = useId();
  // หินกรวดมน โทนทราย เอียงไม่เท่ากัน: [cx, cy, rx, ry, เอียง, สี]
  const stones: [number, number, number, number, number, string][] = [
    [240, 314, 50, 21, -3, folderDark], [244, 282, 40, 18, 4, amberSoft], [237, 254, 31, 15, -4, folderBack], [242, 231, 23, 12, 5, folderDark], [239, 211, 15, 10, -3, amberSoft],
  ];
  return (
    <Scene className={className}>
      <circle cx="240" cy="196" r="112" className="fill-brand-50" />
      <circle cx="324" cy="118" r="20" fill={amberSoft} />
      {/* แปลงทราย + ลายคราด */}
      <clipPath id={clip}><rect x="60" y="302" width="360" height="54" rx="14" /></clipPath>
      <rect x="60" y="302" width="360" height="54" rx="14" fill={amberSoft} opacity=".3" />
      <g clipPath={`url(#${clip})`} fill="none" stroke={folderBack} strokeWidth="2.5" strokeOpacity=".8">
        {[312, 322, 332, 342, 352].map((y) => <path key={y} d={`M60 ${y}h360`} />)}
      </g>
      <g clipPath={`url(#${clip})`}>
        <ellipse cx="240" cy="324" rx="96" ry="24" fill={amberSoft} opacity=".45" />
        <g fill="none" stroke={folderBack} strokeWidth="2.5" strokeOpacity=".8"><ellipse cx="240" cy="324" rx="70" ry="16" /><ellipse cx="240" cy="324" rx="86" ry="21" /></g>
      </g>
      {stones.map(([cx, cy, rx, ry, r, c], i) => (
        <g key={i} transform={`rotate(${r} ${cx} ${cy})`}>
          <clipPath id={`${clip}-s${i}`}><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></clipPath>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={c} />
          <ellipse cx={cx + rx * 0.1} cy={cy + ry * 0.75} rx={rx * 1.05} ry={ry * 0.75} fill={folderDark} opacity=".35" clipPath={`url(#${clip}-s${i})`} />
          <path d={`M${cx - rx * 0.6} ${cy - ry * 0.25}q${rx * 0.25} ${-ry * 0.55} ${rx * 0.65} ${-ry * 0.6}`} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      {/* โคมหิน */}
      <rect x="86" y="318" width="40" height="10" rx="3" className="fill-brand-300" />
      <rect x="98" y="284" width="16" height="36" className="fill-brand-300" />
      <rect x="88" y="258" width="36" height="28" rx="4" className="fill-brand-200" />
      <rect x="98" y="264" width="16" height="16" rx="2" fill={AMBER} />
      <path d="M78 260c10-14 46-14 56 0z" className="fill-brand-400" />
      <circle cx="106" cy="244" r="5" className="fill-brand-400" />
      {/* บอนไซในกระถาง */}
      <path d="M352 314h64l-6 16h-52z" className="fill-brand-400" />
      <rect x="348" y="308" width="72" height="8" rx="3" className="fill-brand-500" />
      <path d="M384 310c-2-14 10-20 4-34s8-22 18-26" fill="none" stroke={folderDark} strokeWidth="6" strokeLinecap="round" />
      <path d="M388 282c-10-4-18-2-24 4" fill="none" stroke={folderDark} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="406" cy="246" rx="24" ry="9" fill={OK} />
      <ellipse cx="404" cy="242" rx="16" ry="5" fill={`color-mix(in srgb, ${OK} 60%, rgb(var(--surface)))`} />
      <ellipse cx="362" cy="284" rx="18" ry="7" fill={OK} />
      <ellipse cx="360" cy="281" rx="11" ry="4" fill={`color-mix(in srgb, ${OK} 60%, rgb(var(--surface)))`} />
      <ellipse cx="390" cy="266" rx="14" ry="6" fill={OK} />
    </Scene>
  );
}

/** art="beach" — ชายหาด ร่มลายทาง เก้าอี้ผ้าใบ มือถือคว่ำบนผ้าขนหนู */
function BeachArt({ className }: { className?: string }) {
  const sky = useId();
  const canopy = 'M214 168Q300 70 386 168q-21.5-12-43 0q-21.5-12-43 0q-21.5-12-43 0q-21.5-12-43 0z';
  return (
    <Scene className={className}>
      <clipPath id={sky}><circle cx="240" cy="206" r="122" /></clipPath>
      <circle cx="240" cy="206" r="122" className="fill-brand-50" />
      <g clipPath={`url(#${sky})`}>
        <circle cx="160" cy="140" r="22" fill={amberSoft} />
        <rect x="100" y="240" width="280" height="40" className="fill-brand-100" />
        <path d="M128 254c10-4 20 4 30 0M210 262c10-4 20 4 30 0" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="M50 356c40-70 340-70 380 0z" fill={amberSoft} opacity=".6" />
      {/* ร่ม */}
      <path d="M300 354V118" stroke={folderDark} strokeWidth="5" strokeLinecap="round" />
      <clipPath id={`${sky}-c`}><path d={canopy} /></clipPath>
      <path d={canopy} className="fill-brand-400" />
      <g clipPath={`url(#${sky}-c)`} fill={SURFACE} opacity=".92">
        {[0, 2].map((k) => <path key={k} d={`M300 100L${257 + k * 43} 190h43z`} />)}
      </g>
      <path d={canopy} fill="none" className="stroke-brand-500" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="300" cy="112" r="5" fill={AMBER} />
      {/* เก้าอี้ผ้าใบ (มองด้านข้าง): ราวพนักพิง ราวที่นั่ง ขาหน้า ขาค้ำหลัง · ผ้าขึงจากหัวพนักถึงปลายที่นั่ง */}
      <g className="stroke-brand-600" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M212 352l-30-70" />
        <path d="M148 352l48-98" />
        <path d="M172 302l76 14" />
        <path d="M248 316l-14 36" />
      </g>
      <path d="M196 254Q204 318 248 316" fill="none" stroke={AMBER} strokeWidth="13" />
      <path d="M196 254Q204 318 248 316" fill="none" className="stroke-brand-400" strokeWidth="13" strokeDasharray="5 9" />
      <circle cx="196" cy="254" r="4" className="fill-brand-600" /><circle cx="248" cy="316" r="4" className="fill-brand-600" />
      {/* ผ้าขนหนู + มือถือคว่ำ */}
      <path d="M322 340l76-10 14 16-78 11z" className="fill-brand-200" />
      <path d="M332 341l68-9M336 349l68-9" stroke="#fff" strokeOpacity=".55" strokeWidth="2.5" />
      <rect x="350" y="333" width="34" height="13" rx="4" className="fill-brand-500" transform="rotate(-8 367 339)" />
    </Scene>
  );
}

/** art="paperboat" — เรือกระดาษลอยบนน้ำนิ่ง จันทร์เสี้ยว นก */
function PaperBoatArt({ className }: { className?: string }) {
  return (
    <Scene className={className}>
      <circle cx="240" cy="200" r="116" className="fill-brand-50" />
      <path d="M150 104a26 26 0 1 0 26 36 20 20 0 1 1-26-36z" fill={amberSoft} />
      <g className="stroke-brand-300" strokeWidth="2.5" strokeLinecap="round" fill="none"><path d="M300 110l6 5 6-5M322 98l5 4 5-4" /></g>
      <ellipse cx="240" cy="300" rx="176" ry="38" className="fill-brand-100" />
      <path d="M110 300c14-6 28 6 42 0M318 312c14-6 28 6 42 0M200 326c14-6 28 6 42 0" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      {/* เงาสะท้อน */}
      <path d="M186 286h108l-18 22h-72z" className="fill-brand-200" opacity=".5" />
      {/* เรือ */}
      <path d="M240 166l52 104h-52z" className="fill-brand-100 stroke-brand-300" strokeWidth="3" strokeLinejoin="round" />
      <path d="M240 166l-46 104h46z" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" strokeLinejoin="round" />
      <path d="M170 262h140l-24 30h-92z" fill={SURFACE} className="stroke-brand-300" strokeWidth="3" strokeLinejoin="round" />
      <path d="M194 292l46-30 46 30" fill="none" className="stroke-brand-200" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="240" cy="294" rx="70" ry="5" fill={SURFACE} opacity=".7" />
    </Scene>
  );
}

/* ── ภาพทางเลือกของ "ไม่มีข้อมูล" (ใช้กับ kind="nodata") ── */

/** art="table" — (ทางการ) ตารางมีหัวคอลัมน์ แถวว่างเส้นประ ไอคอนถาดว่างตรงกลาง · ป้าย 0 · การ์ดฐานข้อมูล */
function TableArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <rect x="96" y="92" width="288" height="226" rx="16" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <rect x="114" y="108" width="112" height="20" rx="10" className="fill-brand-50 stroke-brand-200" strokeWidth="2" />
      <circle cx="126" cy="118" r="4.5" fill="none" className="stroke-brand-300" strokeWidth="2" />
      <rect x="320" y="108" width="46" height="20" rx="10" className="fill-brand-100" />
      <rect x="114" y="140" width="252" height="26" rx="6" className="fill-brand-100" />
      {[126, 192, 258, 318].map((x, i) => <rect key={x} x={x} y="149" width={[40, 46, 38, 34][i]} height="8" rx="4" className="fill-brand-300" />)}
      {[176, 204, 232, 260, 288].map((y) => <rect key={y} x="114" y={y} width="252" height="20" rx="5" fill="none" className="stroke-brand-100" strokeWidth="2" strokeDasharray="6 6" />)}
      <circle cx="240" cy="232" r="32" fill={SURFACE} />
      <circle cx="240" cy="232" r="26" className="fill-brand-50" />
      <path d="M226 230l6-12h16l6 12v12h-28z" fill="none" className="stroke-brand-300" strokeWidth="3" strokeLinejoin="round" />
      <path d="M226 230h8l3 5h6l3-5h8" fill="none" className="stroke-brand-300" strokeWidth="3" strokeLinejoin="round" />
      {/* ข้าง: ป้าย 0 · การ์ดฐานข้อมูล */}
      <circle cx="384" cy="90" r="22" className="fill-brand-400" stroke={SURFACE} strokeWidth="4" />
      <text x="384" y="98" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff" className="font-display">0</text>
      <g>
        <rect x="34" y="282" width="96" height="46" rx="10" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="34" y="282" width="96" height="46" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <ellipse cx="58" cy="296" rx="10" ry="4" className="fill-brand-300" />
        <path d="M48 296v16c0 2 4 4 10 4s10-2 10-4v-16c0 2-4 4-10 4s-10-2-10-4z" className="fill-brand-200" />
        <rect x="76" y="296" width="42" height="6" rx="3" className="fill-brand-200" /><rect x="76" y="308" width="28" height="5" rx="2.5" className="fill-brand-100" />
      </g>
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M70 120v14M63 127h14" /><path d="M420 220v12M414 226h12" /></g>
      <g className="fill-brand-200"><circle cx="52" cy="200" r="3.5" /><circle cx="436" cy="150" r="3" /></g>
    </Scene>
  );
}

/** art="chart" — (ทางการ) กราฟมีแกน แท่งเป็นกรอบประว่าง ไอคอนกราฟขีดฆ่า · การ์ดตัวเลขว่าง */
function ChartArt({ className }: { className?: string }) {
  return (
    <Scene className={className} marks={false}>
      <rect x="96" y="92" width="288" height="226" rx="16" fill={SURFACE} className="stroke-brand-100" strokeWidth="4" />
      <rect x="114" y="110" width="90" height="10" rx="5" className="fill-brand-300" />
      <rect x="114" y="126" width="56" height="6" rx="3" className="fill-brand-100" />
      {[150, 182, 214, 246].map((y) => <path key={y} d={`M132 ${y}h232`} className="stroke-brand-100" strokeWidth="2" strokeDasharray="4 6" />)}
      <path d="M132 142v136h232" fill="none" className="stroke-brand-200" strokeWidth="3" strokeLinecap="round" />
      {[[150, 80], [190, 50], [230, 100], [270, 66], [310, 116]].map(([x, h]) => (
        <rect key={x} x={x} y={278 - h} width="26" height={h} rx="4" fill="none" className="stroke-brand-200" strokeWidth="2.5" strokeDasharray="5 5" />
      ))}
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={153 + i * 40} y="288" width="20" height="5" rx="2.5" className="fill-brand-100" />)}
      <circle cx="248" cy="204" r="30" fill={SURFACE} />
      <circle cx="248" cy="204" r="24" className="fill-brand-50" />
      <path d="M236 214v-8M244 214v-18M252 214v-12M260 214v-22" className="stroke-brand-300" strokeWidth="4" strokeLinecap="round" />
      <path d="M232 190l32 30" stroke={SURFACE} strokeWidth="6" strokeLinecap="round" />
      <path d="M232 190l32 30" className="stroke-brand-400" strokeWidth="3" strokeLinecap="round" />
      {/* ข้าง: การ์ดตัวเลขว่าง · ป้ายตัวกรองช่วงวันที่ */}
      <g>
        <rect x="34" y="276" width="96" height="52" rx="10" className="fill-brand-100" transform="translate(3 4)" />
        <rect x="34" y="276" width="96" height="52" rx="10" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
        <rect x="46" y="288" width="40" height="6" rx="3" className="fill-brand-200" />
        <path d="M48 310h24" className="stroke-brand-300" strokeWidth="5" strokeLinecap="round" />
      </g>
      <rect x="330" y="70" width="88" height="28" rx="14" fill={SURFACE} className="stroke-brand-200" strokeWidth="2.5" />
      <rect x="342" y="80" width="10" height="9" rx="2" fill="none" className="stroke-brand-300" strokeWidth="2" />
      <rect x="358" y="81" width="46" height="6" rx="3" className="fill-brand-200" />
      <g className="stroke-brand-300" strokeWidth="3.5" strokeLinecap="round"><path d="M70 120v14M63 127h14" /><path d="M420 220v12M414 226h12" /></g>
      <g className="fill-brand-200"><circle cx="52" cy="200" r="3.5" /><circle cx="436" cy="150" r="3" /></g>
    </Scene>
  );
}

/** art="drawer" — ตู้เอกสาร ลิ้นชักบนดึงออกมา (ยื่นออกหาคนดู) ข้างในว่าง มีแค่คลิปหนีบ · แฟ้มเปล่า · ถังขยะว่าง */
function DrawerArt({ className }: { className?: string }) {
  const front = (y: number) => (
    <g>
      <rect x="186" y={y} width="108" height="62" rx="6" className="fill-brand-300" />
      <rect x="220" y={y + 14} width="40" height="14" rx="3" fill={SURFACE} opacity=".85" />
      <rect x="222" y={y + 36} width="36" height="9" rx="4.5" fill={AMBER} />
    </g>
  );
  return (
    <Scene className={className}>
      <circle cx="240" cy="210" r="112" className="fill-brand-50" />
      {/* ตัวตู้ + ช่องลิ้นชักบน */}
      <rect x="174" y="112" width="132" height="242" rx="10" className="fill-brand-400" />
      <path d="M284 114h12a10 10 0 0 1 10 10v220a10 10 0 0 1-10 10h-12z" className="fill-brand-500" opacity=".4" />
      <rect x="186" y="124" width="108" height="62" rx="4" className="fill-brand-600" opacity=".6" />
      {front(204)}
      {front(280)}
      {/* ลิ้นชักบนดึงออก: ผนังข้างจากช่อง → หน้าลิ้นชักที่ใหญ่กว่า (ใกล้คนดู) */}
      <path d="M188 128h104l26 44H162z" className="fill-brand-600" opacity=".45" />
      <path d="M188 128l-26 44M292 128l26 44" className="stroke-brand-200" strokeWidth="5" strokeLinecap="round" />
      <path d="M228 152v-10a4 4 0 0 1 8 0v14a6 6 0 0 1-12 0v-12" fill="none" stroke={SURFACE} strokeWidth="2" strokeLinecap="round" />
      <g fill={SURFACE} opacity=".7"><circle cx="206" cy="146" r="1.5" /><circle cx="268" cy="140" r="1.5" /><circle cx="284" cy="160" r="1.2" /></g>
      <rect x="158" y="172" width="164" height="40" rx="6" className="fill-brand-300" />
      <path d="M158 178h164" stroke="#fff" strokeOpacity=".35" strokeWidth="3" />
      <rect x="220" y="182" width="40" height="13" rx="3" fill={SURFACE} opacity=".85" />
      <rect x="220" y="199" width="40" height="8" rx="4" fill={AMBER} />
      {/* ข้าง: แฟ้มเปล่า · ถังขยะว่าง */}
      <path d="M44 354l6-30h30l6 6h44l-6 24z" fill={amberSoft} />
      <path d="M46 354l8-22h80l-8 22z" fill={folderBack} />
      <path d="M380 304h56l-7 50h-42z" className="fill-brand-300" />
      <path d="M418 304h18l-7 50h-14z" className="fill-brand-400" opacity=".5" />
      <path d="M394 312l2 36M408 312v36M422 312l-2 36" stroke="#fff" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="408" cy="304" rx="30" ry="7" className="fill-brand-400" />
      <ellipse cx="408" cy="304" rx="24" ry="4.5" className="fill-brand-600" opacity=".5" />
    </Scene>
  );
}

/** art="shelf" — ชั้นไม้ว่าง (มีความลึก) เหลือแต่รอยเส้นประของที่เคยวาง หนังสือเล่มเดียวพิงผนัง · กล่องเปล่าบนพื้น */
function ShelfArt({ className }: { className?: string }) {
  const board = (y: number) => (
    <g>
      <path d={`M160 ${y - 9}h160l14 9H146z`} fill={folderBack} />
      <rect x="140" y={y} width="200" height="10" rx="2" fill={folderDark} />
      <rect x="226" y={y + 2} width="28" height="6" rx="1.5" fill={SURFACE} />
    </g>
  );
  const ghost = (x: number, y: number, w: number, h: number) => (
    <rect x={x} y={y - h} width={w} height={h} rx="2" fill="none" className="stroke-brand-200" strokeWidth="2" strokeDasharray="4 4" />
  );
  return (
    <Scene className={className}>
      <rect x="132" y="88" width="216" height="266" rx="8" fill={folderDark} />
      <rect x="146" y="102" width="188" height="240" className="fill-brand-50" />
      {/* ผนังด้านในให้เห็นความลึก */}
      <path d="M146 102h188l-14 10H160z" fill={folderDark} opacity=".35" />
      <path d="M146 102l14 10v220l-14 10z" fill={folderDark} opacity=".28" />
      <path d="M334 102l-14 10v220l14 10z" fill={folderDark} opacity=".18" />
      {board(180)}
      {board(262)}
      {board(342)}
      {/* รอยของที่เคยวาง */}
      {ghost(172, 171, 16, 48)}
      {ghost(192, 171, 14, 40)}
      {ghost(210, 171, 18, 52)}
      {ghost(196, 253, 48, 30)}
      {ghost(262, 333, 22, 50)}
      {ghost(288, 333, 18, 42)}
      {/* หนังสือพิงผนังขวา */}
      <g transform="rotate(14 290 253)">
        <rect x="290" y="197" width="18" height="56" rx="2" className="fill-brand-400" />
        <rect x="294" y="206" width="10" height="4" rx="1" fill="#fff" opacity=".7" />
        <rect x="294" y="238" width="10" height="4" rx="1" fill="#fff" opacity=".7" />
      </g>
      {/* คราบฝุ่นบนชั้น + ละอองฝุ่น */}
      <g className="fill-brand-200"><ellipse cx="268" cy="168" rx="10" ry="2.5" /><ellipse cx="174" cy="250" rx="8" ry="2" /><ellipse cx="200" cy="330" rx="12" ry="2.5" /></g>
      <g className="fill-brand-200" opacity=".8"><circle cx="252" cy="132" r="1.8" /><circle cx="292" cy="146" r="1.5" /><circle cx="268" cy="214" r="1.6" /><circle cx="186" cy="296" r="1.8" /><circle cx="232" cy="306" r="1.4" /></g>
      {/* ข้าง: กล่องกระดาษเปิดฝา (ว่าง) */}
      <path d="M380 302h52l8-14h-52z" fill={amberSoft} />
      <path d="M380 302h52l-14 12h-52z" fill={folderDark} />
      <path d="M380 302h52l-14 12h-52z" className="fill-brand-600" opacity=".3" />
      <path d="M366 314l14-12-14-10-14 12z" fill={amberSoft} />
      <path d="M432 302l-14 12 16 6 14-12z" fill={folderBack} />
      <rect x="366" y="314" width="52" height="40" fill={folderBack} />
      <path d="M418 314l14-12v40l-14 12z" fill={folderDark} />
      <rect x="386" y="314" width="12" height="14" fill="#fff" opacity=".35" />
      <path d="M366 314h52" stroke={folderDark} strokeWidth="1.5" opacity=".6" />
    </Scene>
  );
}

/** art="fishbowl" — โหลปลา (ปากตัดเรียบ มีฐาน) มีน้ำ กรวด สาหร่าย ปราสาท อาหารลอยค้าง แต่ไม่มีปลา · กระปุกอาหารปลา */
function FishbowlArt({ className }: { className?: string }) {
  const clip = useId();
  const weed = `color-mix(in srgb, ${OK} 70%, rgb(var(--surface)))`;
  // ทรงโหล: วงกลม r96 ตัดด้านบนที่ y150 (ปากโหลกว้าง 106)
  const bowl = 'M187 150A96 96 0 1 0 293 150z';
  return (
    <Scene className={className}>
      <ellipse cx="240" cy="336" rx="70" ry="9" className="fill-brand-200" opacity=".7" />
      <rect x="196" y="316" width="88" height="14" rx="6" className="fill-brand-300" />
      <clipPath id={clip}><path d={bowl} /></clipPath>
      <path d={bowl} fill={SURFACE} opacity=".6" />
      <g clipPath={`url(#${clip})`}>
        <path d="M130 186c20-8 40 8 60 0s40 8 60 0 40 8 60 0 40 8 60 0V340H130z" className="fill-brand-100" />
        <path d="M130 186c20-8 40 8 60 0s40 8 60 0 40 8 60 0 40 8 60 0" fill="none" className="stroke-brand-200" strokeWidth="3" />
        <ellipse cx="240" cy="314" rx="96" ry="20" fill={amberSoft} />
        <g fill={folderDark} opacity=".45">{[196, 214, 230, 252, 284, 206, 244, 296].map((x, i) => <circle key={x} cx={x} cy={302 + (i % 3) * 5} r="3.5" />)}</g>
        {/* ปราสาท */}
        <path d="M250 300v-40h6v-8h7v8h8v-8h7v8h6v40z" className="fill-brand-300" />
        <path d="M262 300v-14a5 5 0 0 1 10 0v14z" className="fill-brand-500" opacity=".6" />
        <path d="M196 304c-8-20 10-30 0-50s8-26 2-38" fill="none" stroke={weed} strokeWidth="7" strokeLinecap="round" />
        <path d="M304 304c8-16-8-26 2-42" fill="none" stroke={OK} strokeWidth="6" strokeLinecap="round" />
      </g>
      {/* อาหารลอยค้างที่ผิวน้ำ + ฟอง */}
      <g fill={folderDark}><circle cx="226" cy="186" r="2.5" /><circle cx="238" cy="190" r="2" /><circle cx="250" cy="185" r="2.5" /><circle cx="262" cy="189" r="2" /></g>
      <g fill="none" className="stroke-brand-300" strokeWidth="2.5"><circle cx="230" cy="250" r="5" /><circle cx="236" cy="228" r="3.5" /><circle cx="232" cy="210" r="2.5" /></g>
      <path d={bowl} fill="none" className="stroke-brand-200" strokeWidth="4" strokeLinejoin="round" />
      <ellipse cx="240" cy="150" rx="58" ry="8" fill="none" className="stroke-brand-300" strokeWidth="5" />
      <path d="M164 210a80 80 0 0 1 20-44" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".9" />
      <path d="M306 280a76 76 0 0 1-18 20" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
      {/* ข้าง: กระปุกอาหารปลา */}
      <rect x="376" y="294" width="40" height="60" rx="8" fill={AMBER} />
      <rect x="372" y="284" width="48" height="14" rx="5" className="fill-brand-400" />
      <rect x="384" y="314" width="24" height="18" rx="3" fill={SURFACE} opacity=".85" />
      <g fill={folderDark}><circle cx="392" cy="322" r="1.8" /><circle cx="399" cy="326" r="1.8" /><circle cx="403" cy="320" r="1.6" /></g>
    </Scene>
  );
}

/** art="nest" — รังนกกิ่งไม้สานว่างเปล่า วางบนกิ่ง ขนนกร่วงลงมา */
function NestArt({ className }: { className?: string }) {
  const leaf = `color-mix(in srgb, ${OK} 70%, rgb(var(--surface)))`;
  // กิ่งไม้สานรอบตัวรัง (สุ่มแบบกำหนดผลได้ด้วย sin)
  const twigs = Array.from({ length: 26 }, (_, i) => {
    const t = i / 26;
    const x = 180 + t * 120 + Math.sin(i * 7.3) * 6;
    const y = 250 + Math.sin(i * 3.1) * 14 + Math.sin(t * Math.PI) * 10;
    const a = Math.sin(i * 5.7) * 0.6;
    const l = 14 + (i % 3) * 5;
    return { d: `M${(x - Math.cos(a) * l).toFixed(1)} ${(y - Math.sin(a) * l).toFixed(1)}L${(x + Math.cos(a) * l).toFixed(1)} ${(y + Math.sin(a) * l).toFixed(1)}`, c: i % 2 };
  });
  return (
    <Scene className={className}>
      <circle cx="240" cy="200" r="114" className="fill-brand-50" />
      {/* กิ่ง + ใบ */}
      <path d="M60 300c80-6 150-8 210-16s130-30 170-30" fill="none" stroke={folderDark} strokeWidth="11" strokeLinecap="round" />
      <path d="M360 270c12-14 28-22 46-22" fill="none" stroke={folderDark} strokeWidth="6" strokeLinecap="round" />
      <path d="M406 248c12-14 30-16 40-8-10 14-26 16-40 8z" fill={OK} />
      <path d="M96 298c-4-18 8-30 24-32 2 18-8 30-24 32z" fill={leaf} />
      <path d="M378 262c-2-16 10-26 24-26 0 16-10 26-24 26z" fill={leaf} />
      {/* รัง */}
      <path d="M172 240c2 36 30 56 68 56s66-20 68-56z" fill={folderDark} />
      <g strokeLinecap="round" strokeWidth="3">
        {twigs.map((t) => <path key={t.d} d={t.d} stroke={t.c ? folderBack : AMBER} />)}
      </g>
      <ellipse cx="240" cy="240" rx="70" ry="15" fill={folderBack} />
      <ellipse cx="240" cy="241" rx="54" ry="9" className="fill-brand-600" opacity=".4" />
      <path d="M172 238c20-8 34 6 52 0s30-10 46 0 24 6 38-2" fill="none" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />
      <path d="M170 236l-14-8M176 232l-6-12M310 238l14-6M306 232l8-12" stroke={folderDark} strokeWidth="3" strokeLinecap="round" />
      {/* ขนนกร่วง */}
      <path d="M318 132l-4 4c-14 14-14 34-10 46l4-4c10-12 16-30 10-46z" className="fill-brand-300" />
      <path d="M318 132c-6 16-10 32-14 50" fill="none" className="stroke-brand-500" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M304 118c6 4 10 4 14 0M330 160c4 4 8 4 12 2" fill="none" className="stroke-brand-200" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 5" />
    </Scene>
  );
}

export type EmptyKind = 'nodata' | 'first' | 'search' | 'error' | 'offline' | 'locked' | 'notfound' | 'done' | 'quiet';

/** ภาพทางเลือกที่ไม่มีข้อความตั้งต้นของตัวเอง — ใช้ผ่าน `art` คู่กับ kind ใดก็ได้ */
export type EmptyAltArt =
  | 'slot' | 'seedling' | 'rocket' | 'box' | 'paper' | 'blocks' // เริ่มต้น/ยังไม่มีรายการ
  | 'binoculars' | 'searchbar' | 'fishing' | 'funnel' | 'map' | 'tumbleweed' // ค้นไม่เจอ
  | 'retry' | 'robot' | 'server' | 'bug' | 'link' | 'bandage' | 'stuck' // โหลดไม่สำเร็จ
  | 'banner' | 'phone' | 'satellite' | 'island' | 'tincan' | 'paperplane' // ออฟไลน์
  | 'denied' | 'keycard' | 'rope' | 'door' | 'vault' | 'barrier' // ไม่มีสิทธิ์
  | 'browser' | 'sitemap' | 'ufo' | 'deadend' | 'maze' | 'ghost' // ไม่พบหน้า
  | 'allclear' | 'inbox' | 'trophy' | 'summit' | 'party' | 'coffee' // ทำครบแล้ว
  | 'panel' | 'lockscreen' | 'mailbox' | 'zen' | 'beach' | 'paperboat' // ไม่มีการแจ้งเตือน
  | 'table' | 'chart' | 'drawer' | 'shelf' | 'fishbowl' | 'nest'; // ไม่มีข้อมูล
export type EmptyArt = EmptyKind | EmptyAltArt;

/** ภาพทั้งหมด (ตาม kind + ภาพทางเลือก) — ใช้เดี่ยวๆ ได้ (เช่น ในหน้า 404 ที่จัดเอง) */
export const EMPTY_ART: Record<EmptyArt, (p: { className?: string }) => React.ReactElement> = {
  nodata: NoDataArt, first: FirstArt, search: SearchArt, error: ErrorArt, offline: OfflineArt,
  locked: LockedArt, notfound: NotFoundArt, done: DoneArt, quiet: QuietArt,
  slot: SlotArt, seedling: SeedlingArt, rocket: RocketArt, box: BoxArt, paper: PaperArt, blocks: BlocksArt,
  binoculars: BinocularsArt, searchbar: SearchBarArt, fishing: FishingArt, funnel: FunnelArt, map: MapArt, tumbleweed: TumbleweedArt,
  retry: RetryArt, robot: RobotArt, server: ServerArt, bug: BugArt, link: LinkArt, bandage: BandageArt, stuck: StuckArt,
  banner: BannerArt, phone: PhoneArt, satellite: SatelliteArt, island: IslandArt, tincan: TinCanArt, paperplane: PaperPlaneArt,
  denied: DeniedArt, keycard: KeycardArt, rope: RopeArt, door: DoorArt, vault: VaultArt, barrier: BarrierArt,
  browser: BrowserArt, sitemap: SitemapArt, ufo: UfoArt, deadend: DeadEndArt, maze: MazeArt, ghost: GhostArt,
  allclear: AllClearArt, inbox: InboxArt, trophy: TrophyArt, summit: SummitArt, party: PartyArt, coffee: CoffeeArt,
  panel: PanelArt, lockscreen: LockscreenArt, mailbox: MailboxArt, zen: ZenArt, beach: BeachArt, paperboat: PaperBoatArt,
  table: TableArt, chart: ChartArt, drawer: DrawerArt, shelf: ShelfArt, fishbowl: FishbowlArt, nest: NestArt,
};

/**
 * สถานะว่าง/ผิดปกติ: ภาพประกอบ + หัวข้อ + คำอธิบาย + ปุ่ม (ไม่บังคับ)
 * - `kind` เลือกภาพและข้อความตั้งต้น (ไทย/อังกฤษตามภาษา) · ใส่ `title`/`description` เองเพื่อทับข้อความ
 * - `art` เปลี่ยนเฉพาะภาพ (ข้อความยังตาม kind) — ภาพทางเลือก: slot ช่องรอการ์ด · seedling ต้นกล้า · rocket จรวด
 *   · box กล่องเปิด · paper กระดาษบรรทัดแรก · blocks ตัวต่อ (ชุดเริ่มต้น)
 *   · binoculars กล้องส่องทางไกล · searchbar ช่องค้นหาผลว่าง · fishing ตกปลา · funnel กรวยกรอง · map แผนที่ · tumbleweed ทะเลทราย (ชุดค้นไม่เจอ)
 *   · retry หน้าต่างแจ้งผิดพลาด + ปุ่มลองใหม่ (ทางการ) · robot หุ่นยนต์เสีย · server เซิร์ฟเวอร์ไฟแดง · bug แมลงในโค้ด · link การเชื่อมต่อขาด · bandage กระดาษแปะพลาสเตอร์ · stuck แถบโหลดค้าง (ชุดโหลดไม่สำเร็จ)
 *   · banner แถบแจ้งออฟไลน์ (ทางการ) · phone มือถือไม่มีสัญญาณ (ทางการ) · satellite จานดาวเทียม · island เกาะร้าง · tincan โทรศัพท์กระป๋องเชือกขาด · paperplane เครื่องบินกระดาษร่วง (ชุดออฟไลน์)
 *   · denied หน้าต่างล็อก + ขอสิทธิ์ (ทางการ) · keycard บัตรแตะไม่ผ่าน (ทางการ) · rope เชือกกั้น · door ประตูล็อก · vault ตู้เซฟ · barrier ไม้กั้นทาง (ชุดไม่มีสิทธิ์)
 *   · browser หน้า 404 ในเบราว์เซอร์ (ทางการ) · sitemap แผนผังหน้าหาย (ทางการ) · ufo ยูเอฟโอดูดหน้า · deadend ทางตัน · maze เขาวงกต · ghost ผีน้อย (ชุดไม่พบหน้า)
 *   · allclear รายการติ๊กครบ (ทางการ) · inbox กล่องจดหมายว่าง (ทางการ) · trophy ถ้วยรางวัล · summit ปักธงยอดเขา · party ฉลอง · coffee พักกาแฟ (ชุดทำครบแล้ว)
 *   · panel กล่องแจ้งเตือนว่าง (ทางการ) · lockscreen จอล็อกห้ามรบกวน (ทางการ) · mailbox ตู้จดหมายว่าง · zen สวนเซน · beach ชายหาด · paperboat เรือกระดาษ (ชุดไม่มีการแจ้งเตือน)
 *   · table ตารางว่าง (ทางการ) · chart กราฟว่าง (ทางการ) · drawer ลิ้นชักว่าง · shelf ชั้นวางว่าง (เหลือรอยของที่เคยวาง) · fishbowl โหลปลาไม่มีปลา · nest รังนกว่าง (ชุดไม่มีข้อมูล)
 *   (หรือใส่ชื่อ kind อื่นเพื่อยืมภาพก็ได้)
 *   แนะนำเลือกภาพเดียวต่อสถานะทั้งโปรเจกต์ ไม่สลับไปมาคนละหน้า · ส่ง element เองได้ (เช่น ภาพจาก unDraw ที่แปลงสีแล้ว)
 *   nodata ไม่มีข้อมูล · first ใช้ครั้งแรก (ควรมีปุ่มเพิ่ม) · search ค้น/กรองไม่เจอ · error โหลดไม่สำเร็จ (ควรมีปุ่มลองอีกครั้ง)
 *   offline ไม่มีเน็ต · locked ไม่มีสิทธิ์ · notfound ไม่พบหน้า · done ทำครบแล้ว · quiet ไม่มีการแจ้งเตือน
 * - size: md = ทั้งหน้า/การ์ดใหญ่ · sm = ในตาราง/กล่องเล็ก
 * - ภาพใช้โทเคนสีทั้งหมด เปลี่ยนตามสี CI / โหมดพาเลต / โหมดมืดเอง
 */
export function EmptyState({ kind = 'nodata', art, title, description, action, size = 'md', card, className }: {
  kind?: EmptyKind;
  /** เปลี่ยนเฉพาะภาพ — ชื่อภาพในคลัง หรือ element ที่วาดเอง (จัดขนาดเอง) · ไม่ใส่ = ภาพของ kind */
  art?: EmptyArt | React.ReactElement;
  /** ไม่ใส่ = ข้อความตั้งต้นของ kind */
  title?: string;
  /** ไม่ใส่ = ข้อความตั้งต้นของ kind (เฉพาะเมื่อไม่ได้ใส่ title เอง) · ใส่ '' เพื่อไม่แสดง */
  description?: string;
  action?: React.ReactNode; size?: 'sm' | 'md'; className?: string;
  /** ห่อด้วยการ์ด — ใช้เมื่อสถานะว่างอยู่โดดๆ บนพื้นหน้า (ถ้าอยู่ในการ์ด/ตารางอยู่แล้วไม่ต้องใส่) */
  card?: boolean;
}) {
  const t = useT();
  const Art = typeof art === 'object' ? null : EMPTY_ART[art ?? kind];
  // คำอธิบายตั้งต้นใช้เมื่อไม่ได้ส่งหัวข้อมาเอง (ส่งแค่หัวข้อ = ตั้งใจให้สั้น เช่น ในตาราง/กราฟ)
  const desc = description ?? (title == null ? t(`empty.${kind}.desc`) : '');
  return (
    <div
      role={kind === 'error' || kind === 'offline' ? 'alert' : undefined}
      className={cn('flex flex-col items-center text-center', size === 'md' ? 'gap-1 py-10' : 'gap-0.5 py-6', card && 'rounded-card bg-surface shadow-card', className)}
    >
      {Art ? <Art className={cn('text-brand-300', size === 'md' ? 'w-64 sm:w-72' : 'w-44')} /> : art}
      <p className={cn('font-bold text-ink', size === 'md' ? 'mt-1 text-base' : 'text-sm')}>{title ?? t(`empty.${kind}.title`)}</p>
      {desc && <p className="max-w-sm text-sm text-ink-mute">{desc}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
