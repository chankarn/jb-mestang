# KIT_NOTES: jb-components บน Vite (2026-12-24)

Kit commit `b386558f` (ไม่มีไฟล์ค้างแก้) · manifest: `docs/pipeline/kit.json`

## ข้อขัดแย้งกับ intake และทางออก

`kit.json` ของ kit ระบุ `framework: next@15 (App Router)` แต่ intake กำหนด **React + Vite + React Router**
ตรวจโค้ดแล้ว ส่วนที่ผูกกับ Next มีแค่:

| ไฟล์ใน kit | ใช้อะไรจาก Next | ทางออกบน Vite |
|---|---|---|
| `AppShell`, `Breadcrumb`, `DropdownMenu`, `blocks/Closing`, `blocks/SiteNav` | `next/link` | alias ไปที่ shim ที่ครอบ `Link` ของ react-router |
| `AppShell` | `usePathname` จาก `next/navigation` | alias ไปที่ shim ที่ใช้ `useLocation().pathname` |
| `src/lib/i18n/server.ts` | `cookies` จาก `next/headers` | ไม่คัดลอกไฟล์นี้ (ใช้ `I18nProvider lang="th"` ตรงๆ) |

**ไม่ต้องแก้ไฟล์คอมโพเนนต์ของ kit และไม่ต้องลงแพ็กเกจ `next`** alias ต้องใส่ทั้งใน `vite.config.ts` และ `tsconfig.json` (`paths`)

## ผลทดลองจริง (โปรเจกต์ชั่วคราว ไม่ได้อยู่ใน repo นี้)

ประกอบ Vite 8 · React 19 · Tailwind 4 (`@tailwindcss/vite`) · React Router 7 · Dexie 4 · React Hook Form + Zod 4 · Recharts 3 · vite-plugin-pwa 2 กับ kit ทั้งชุด

- `tsc --noEmit` และ `vite build` ผ่าน
- ใช้งานได้: AppShell, Card, Field, NumberInput, Button, toast, ProgressRing, ChartCard, BarsChart, DonutChart
- Edge headless ที่ความกว้าง 390px: บันทึกลง IndexedDB → ตัดเน็ต → โหลดใหม่ ข้อมูลยังอยู่ และเปิด `/tx` ตรงๆ ได้ ไม่มีสกรอลล์แนวนอน
- **ยังไม่ได้ทดสอบ:** Safari บน iPhone/Mac (เครื่องพัฒนาเป็น Windows)

## สิ่งที่ stage ถัดไปต้องรู้

- JS รวม 1.41 MB (gzip 412 KB) ก่อนแยก chunk: ควร lazy-load หน้า/กราฟ
- `scaffoldHints` และ `generated` (`src/app/layout.tsx`) ใน manifest เป็นของ Next ห้ามทำตาม ต้องเขียน `index.html` + `main.tsx` เอง โดยใช้ลำดับ provider เดียวกัน (I18nProvider → ThemeProvider → FeedbackHost) และใส่ `THEME_INIT_SCRIPT`
- `target` ต้องเป็น root ของ repo ไม่ใช่ `apps/web`
- สีตั้งต้นของ kit เป็นแดง ต้องตั้ง CI ใหม่ (แดงชนกับความหมาย "รายจ่าย/ติดลบ")
- `AppShell` ต้องรับ `user` เสมอ แต่แอปนี้ไม่มี login ให้ส่งชื่อเล่นและแทน `userMenu` ค่าตั้งต้น
- บนมือถือ `AppShell` ใช้เมนู ☰ ไม่มีแถบเมนูด้านล่าง
