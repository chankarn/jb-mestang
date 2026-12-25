# SA Blueprint: Savings Tracker

**วันที่:** 2026-12-24 · **อ่านจาก:** `docs/PRD.md` · **PRD amendments:** A1–A2 — see docs/pipeline/PRD_AMENDMENTS.md for status

## สารบัญ

<!-- TOC -->

| หัวข้อ | บรรทัด |
|---|---|
| 1. Stack | 27–51 |
| 2. Architecture | 52–78 |
| 3. Data model | 79–136 |
| 4. Module contracts | 137–155 |
| 5. Validation & error strategy | 156–167 |
| 6. Folder structure | 168–187 |
| 7. Testing strategy | 188–197 |
| 8. Security & privacy checklist | 198–211 |
| 9. Capacity & fit | 212–225 |
| 10. Traceability | 226–252 |
| 11. Acceptance verification | 253–266 |
| 12. Key decisions | 267–276 |
| 13. Operations | 277–283 |

<!-- /TOC -->

## 1. Stack

| ส่วน | เลือก | เหตุผล |
|---|---|---|
| ภาษา | TypeScript 5.9 (strict) | intake · kit กำหนดเวอร์ชัน |
| เฟรมเวิร์ก | React 19 + Vite 8 | intake · ทดลอง build กับ kit แล้วผ่าน |
| สไตล์ | Tailwind CSS 4 ผ่าน `@tailwindcss/vite` | intake · kit ใช้ v4 |
| เส้นทาง | React Router 7 (`react-router`) | intake |
| ฐานข้อมูล | Dexie 4 + dexie-react-hooks | intake · `useLiveQuery` ทำให้ยอดเปลี่ยนทันทีและตรงกันทุกแท็บ |
| ฟอร์ม | React Hook Form + Zod 4 | intake · schema ชุดเดียวใช้ตรวจทั้งฟอร์มและไฟล์นำเข้า |
| กราฟ | Recharts 3 ผ่านคอมโพเนนต์กราฟของ kit | intake |
| วันที่ | date-fns 4 | intake |
| ออฟไลน์ | vite-plugin-pwa 2 แบบ `registerType: 'prompt'` | แบบ autoUpdate โหลดหน้าใหม่เองขณะกรอกฟอร์มได้ ขัดกับ US-18 AC3 |
| UI kit | jb-components @ `b386558f` | intake · ไม่แก้ไฟล์ของ kit |
| ทดสอบ | Vitest + fake-indexeddb · Playwright (dev เท่านั้น) | Vitest ตาม intake · Playwright เพิ่มเพื่อทดสอบออฟไลน์และเอนจิน WebKit เพราะเครื่องพัฒนาเป็น Windows |
| โฮสต์ | Vercel Free (static) | intake |

**Scaffold**

1. `npm create vite@latest . -- --template react-ts` (repo มีแต่ `docs/`)
2. `node docs/pipeline/templates/resolve-kit.mjs .` แล้ว `node docs/pipeline/templates/kit-vite.mjs` (ปรับ manifest ที่เขียนไว้สำหรับ Next)
3. `node docs/pipeline/templates/install-kit.mjs . --install`
4. ใส่ alias `next/link` และ `next/navigation` ไปที่ `src/shims/` ทั้งใน `vite.config.ts` และ `tsconfig`
5. `npm run build` ต้องผ่านก่อนเริ่มเขียนฟีเจอร์

## 2. Architecture

```mermaid
flowchart TB
  V["Vercel: ไฟล์แอปเท่านั้น"] -- "โหลดครั้งแรก/อัปเดต" --> SW["Service worker: เก็บไฟล์แอปไว้ใช้ออฟไลน์"]
  SW --> UI
  subgraph D["ในเครื่อง (iPhone หรือ Mac)"]
    UI["features/*: หน้าจอ + ฟอร์ม"] --> Q["useLiveQuery"]
    UI --> R["data/repo: เขียนข้อมูล"]
    Q --> DB[("IndexedDB")]
    R --> DB
    UI --> DOM["domain/*: คำนวณล้วน"]
    R --> DOM
    B["data/backup"] --> DB
  end
  B -- "ไฟล์ JSON ผ่าน AirDrop / iCloud Drive" --> O["อีกเครื่อง"]
  O -- "ไฟล์ JSON" --> B
```

**กฎของชั้น**

- `domain/` เป็นฟังก์ชันล้วน ไม่ import Dexie หรือ React และรับ `today` เป็นพารามิเตอร์เสมอ
- `features/` เขียนฐานข้อมูลผ่าน `data/repo` เท่านั้น เพื่อให้ `updatedAt` และ `touched` ถูกประทับทุกครั้ง
- ลำดับ provider: `BrowserRouter` → `I18nProvider lang="th"` → `ThemeProvider` → หน้า + `FeedbackHost`
- `THEME_INIT_SCRIPT` ของ kit แยกเป็น `public/theme-init.js` เพื่อให้ CSP ห้าม inline script ได้
- กฎของ kit ที่มีผล: ไม่กำหนดสีตรงๆ, ไม่ใช้ `dark:`, ตัวกรองอยู่ใน URL, ฟิลด์ที่มีหลายปุ่มใช้ `Field as="div"`

## 3. Data model

ชนิดข้อมูลทั้งหมดอยู่ใน `docs/contracts/modules.d.ts` ฐานข้อมูลชื่อ `jb-mestang`, `schemaVersion = 2` (2 เพิ่มตาราง `taxProfiles` ไฟล์เวอร์ชัน 1 ยังอ่านได้ โดยถือว่าไม่ได้ปรับตัวเลขภาษี)

```mermaid
erDiagram
  CATEGORY ||--o{ TRANSACTION : "categoryId"
  CATEGORY ||--o{ RECURRING : "categoryId"
  RECURRING |o--o{ TRANSACTION : "recurringId"
  GOAL ||--o{ GOAL_MOVE : "goalId"
  JOB
  SETTINGS
```

| ตาราง | ดัชนี Dexie | id |
|---|---|---|
| transactions | `id, date, categoryId, recurringId` | จดเอง: UUID · ประจำ: `rec:<recurringId>:<YYYY-MM>` |
| recurring | `id` | UUID |
| jobs | `id, receivedDate` | UUID |
| categories | `id` | ค่าเริ่มต้น: `cat:<slug>` คงที่ทุกเครื่อง · เพิ่มเอง: UUID |
| goals | `id` | UUID |
| goalMoves | `id, goalId` | UUID |
| settings | `id` | `settings` |
| taxProfiles | `id` | `tax:<ปี ค.ศ.>` สองเครื่องปรับปีเดียวกันได้ระเบียนเดียว null = ใช้ค่าที่แอปคิด |
| local | `key` | ค่าเฉพาะเครื่อง: deviceId, lastExportAt, reminderHiddenUntil ไม่ถูกส่งออก |

**ฟิลด์สำหรับรวมข้อมูล:** ทุกระเบียนมี `updatedAt`, `touched`, `deletedAt`

- คนเขียน: `touched = true`, `updatedAt = max(เวลาปัจจุบัน, updatedAt เดิม + 1)` จึงเดินหน้าเสมอแม้ปรับนาฬิกาย้อน
- ระบบลงรายการประจำ: `touched = false`, `updatedAt = updatedAt ของกฎ`
- หมวดเริ่มต้น: `touched = false`, `updatedAt = 0`
- ลบ: ใส่ `deletedAt` ไม่ลบแถวจริง ยกเว้น "ล้างข้อมูลทั้งหมด" ไม่มีการกวาดแถวที่ลบแล้วทิ้ง เพราะอีกเครื่องอาจยังไม่รู้ว่าถูกลบ

**รายรับจากงานไม่ถูกเก็บเป็น transaction** `buildLedger` คำนวณจาก job ที่มี `receivedDate` จึงไม่มีสองที่ที่ต้องแก้ให้ตรงกัน

### กฎลงรายการประจำ (US-05)

`postDueRecurring` ทำใน transaction `rw` เดียว: อ่านกฎและ id ที่มี → `planOccurrences` → `bulkAdd`

1. ไล่เดือนตั้งแต่ `startMonth` ถึงเดือนของ `today` หรือ `endMonth`
2. `date = dueDate(day, month)` ข้ามถ้า `date > today`, กฎถูกลบ หรือ `isPaused`
3. ข้ามถ้ามี id นี้แล้ว รวมถึงแถวที่ลบแล้ว
4. `variable` ได้ `status = 'pending'`

id ที่คำนวณได้จากกฎและเดือนทำให้หลายแท็บหรือสองเครื่องสร้างแถวเดียวกัน ไม่ใช่แถวซ้ำ

### กฎรวมข้อมูล (US-17)

1. จับคู่ด้วย `id` แล้วเลือกฉบับที่มากกว่าตามลำดับ `touched` → `updatedAt` → JSON ที่เรียงคีย์
2. `normalize`: ตัดแถวประจำที่ `touched = false` และอยู่ในช่วงที่กฎหยุดหรือถูกลบ กันกรณีเครื่องหนึ่งยกเลิกกฎแล้ว แต่อีกเครื่องยังลงให้
3. เขียนทุกตารางใน transaction เดียว โดยอ่านข้อมูลในเครื่องใหม่ตอนเขียน ไม่ใช้ผลจากหน้าตรวจ

กฎนี้เป็นการเลือกค่าสูงสุดตามลำดับที่ตายตัว ผลจึงไม่ขึ้นกับว่าเครื่องไหนนำเข้าก่อน ทดสอบด้วยแบบจำลองสุ่ม 20,000 รอบ (ลง แก้ ลบ หยุดกฎ รวมกลางทาง) สองเครื่องตรงกันทุกครั้งและการแก้ล่าสุดของคนไม่หาย

**ข้อจำกัดที่ยอมรับ:** แก้เงินเดือนบน iPhone แล้วยังไม่ส่งไฟล์ ถ้า Mac ลงเดือนใหม่ไปก่อนด้วยยอดเก่าและ iPhone ยังไม่ได้ลงเดือนนั้น ยอดเก่าจะติดมา ผู้ใช้แก้รายการนั้นเองได้

**การเปลี่ยนโครงสร้าง:** เพิ่ม `db.version(n).upgrade()` และตัวแปลงไฟล์สำรองชื่อเดียวกัน ไฟล์เก่าต้องนำเข้าได้เสมอ ไฟล์ใหม่กว่าแอปถูกปฏิเสธ

## 4. Module contracts

ไฟล์ที่เครื่องอ่านได้: `docs/contracts/modules.d.ts` ตรวจด้วย `node docs/pipeline/templates/check-contract.mjs . docs`

| โมดูล | หน้าที่ |
|---|---|
| `lib/money` | แปลงและแสดงบาท/สตางค์, คำนวณยอดหัก |
| `domain/recurring` | วันครบกำหนด, รอบที่ต้องลง, รอบที่จะถึง |
| `domain/ledger` | รวมรายการ, ยอดคงเหลือ, สรุปเดือน, งบ |
| `domain/jobs` | ยอดสุทธิ, เงินค้างรับ, เลยกำหนด, สรุปภาษีที่ถูกหัก |
| `domain/tax` | กฎภาษีรายปี, ค่าเริ่มต้นจากเงินเดือนและงาน, คำนวณภาษีทั้งปี, หน้าที่ยื่นแบบ |
| `domain/goals` | ความคืบหน้าและยอดต่อเดือน |
| `domain/merge` | เลือกผู้ชนะ, แผนการนำเข้า |
| `data/repo` | เขียนข้อมูลทุกชนิด |
| `data/backup` | ส่งออก อ่าน และนำเข้าไฟล์ |
| `app/platform` | ตรวจการติดตั้ง, พื้นที่ถาวร, อัปเดตแอป |

`goalProgress.perMonth` = ยอดที่เหลือหารจำนวนเดือนถึงกำหนด (`differenceInCalendarMonths` อย่างน้อย 1) ปัดขึ้นเป็นสตางค์

## 5. Validation & error strategy

| กฎ | บังคับที่ | ผู้ใช้เห็น |
|---|---|---|
| จำนวนเงิน วันที่ ความยาว | Zod ในฟอร์ม และ Zod ชุดเดียวกันใน `data/repo` | ข้อความใต้ช่อง |
| ยอดเติม/ถอนเป้า | `moveGoalMoney` ใน transaction | ข้อความใต้ช่องพร้อมยอดที่ทำได้ |
| ชื่อหมวดซ้ำ | `saveCategory` | ข้อความใต้ช่อง |
| ไฟล์นำเข้า | `readBackup`: JSON → ชื่อแอป → เวอร์ชัน → Zod ทุกแถว | สาเหตุเป็นภาษาคน และบอกว่าข้อมูลเดิมไม่เปลี่ยน |
| เขียนไม่ได้ (`QuotaExceededError` ฯลฯ) | จุดเรียก `data/repo` | toast "ยังไม่ได้บันทึก" ฟอร์มไม่ปิด |
| เปิดฐานข้อมูลไม่ได้ | ก่อน render แอป | หน้าอธิบายสาเหตุและวิธีแก้ |
| ข้อผิดพลาดไม่คาดคิด | ErrorBoundary ระดับหน้า | ปุ่มลองใหม่และปุ่มส่งออกข้อมูล |

## 6. Folder structure

```
docs/                     เอกสาร, contracts, kit.lock
public/                   fonts/ (kit), icons, theme-init.js
src/
  main.tsx  App.tsx  routes.tsx
  app/globals.css         (kit)
  components/  lib/       (kit ห้ามแก้) + lib/money.ts
  shims/                  next-link.tsx, next-navigation.ts
  domain/                 recurring, ledger, jobs, goals, merge
  data/                   db.ts, schemas.ts, repo.ts, backup.ts, seed.ts
  platform/               pwa, install, storage
  features/               onboarding, dashboard, transactions, recurring, jobs, tax, goals, categories, settings, backup
tests/                    domain/, data/, e2e/
vercel.json               rewrite ไป index.html + security headers
```

`lib/money.ts` เป็นไฟล์ของแอป ไม่ใช่ของ kit

## 7. Testing strategy

- **Unit (Vitest):** ทุกฟังก์ชันใน `domain/` และ `lib/money` ชื่อเทสต์อ้าง `US-xx` วันที่ส่งเข้าเป็นพารามิเตอร์
- **ฐานข้อมูล (Vitest + fake-indexeddb):** `postDueRecurring` เรียกพร้อมกัน 2 ครั้ง, `applyImport` ล้มกลางทาง, เติมเป้าเกินยอด
- **สุ่ม:** จำลองสองเครื่องอย่างน้อย 2,000 รอบต่อการรัน ใช้ seed คงที่ ตรวจว่าผลตรงกันและนำเข้าซ้ำไม่เปลี่ยน
- **E2E (Playwright: Chromium + WebKit):** จดรายการ, งานรายได้เสริมตั้งแต่เพิ่มถึงได้เงิน, ส่งออก/นำเข้าสองโปรไฟล์, ออฟไลน์ (Chromium)
- **มือ:** iPhone และ Mac จริง: ติดตั้ง, AirDrop, แชร์ไฟล์, อัปเดตเวอร์ชัน WebKit ของ Playwright ไม่ใช่ Safari จริง
- **ข้อมูล:** 16 งานจากรูปชีต (PRD US-07 AC5) และชุด 10,000 รายการสำหรับวัดความเร็ว
- ไม่ทดสอบคอมโพเนนต์ของ kit ซ้ำ

## 8. Security & privacy checklist

| หัวข้อ | คำตอบ |
|---|---|
| บทบาทและสิทธิ์ | ผู้ใช้คนเดียว ป้องกันด้วยการล็อกเครื่อง |
| ตรวจฝั่งเซิร์ฟเวอร์ | N/A — ไม่มีเซิร์ฟเวอร์ ตรวจใน `data/repo` และตอนอ่านไฟล์ |
| ข้อมูลส่วนบุคคล | รายได้และชื่องาน เก็บในเครื่องจนกว่าผู้ใช้จะล้าง |
| Auth / session / rate limit | N/A — ไม่มีบัญชีและ API |
| Secrets | ไม่มี |
| กันข้อมูลออกนอกเครื่อง | CSP: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'` |
| CORS | N/A |
| ไฟล์สำรอง | ไม่เข้ารหัส เตือนก่อนส่งออก (US-16 AC3) |
| เนื้อหาจากไฟล์นำเข้า | แสดงเป็นข้อความผ่าน React เท่านั้น ห้าม `dangerouslySetInnerHTML` |

## 9. Capacity & fit

| รายการ | ตัวเลข |
|---|---|
| ข้อมูลต่อปี | ประมาณ 1,500 แถว × 0.4 KB ≈ 0.6 MB |
| 10 ปี | ประมาณ 6 MB ไฟล์สำรองขนาดใกล้เคียงกัน |
| ไฟล์แอปที่เก็บออฟไลน์ | ประมาณ 1.7 MB (วัดจากโปรเจกต์ทดลอง) |
| JS ก้อนแรก | 287 KB gzip เมื่อแยกกราฟ (งบ 300 KB) · กราฟ 126 KB โหลดตาม |
| เซิร์ฟเวอร์ | static อย่างเดียว ผู้ใช้ 1 คน |

JS ก้อนแรกเหลือที่ว่างแค่ 13 KB ก่อนมีโค้ดฟีเจอร์ จึงต้อง lazy-load ทุกหน้านอกจาก dashboard และแยกฟอร์ม (React Hook Form + Zod) ออกจากก้อนแรก

Verdict: TIGHT (ขนาด JS) · ส่วนอื่น FITS

## 10. Traceability

| US | ข้อมูล | โมดูล | หน้าจอ | ตรวจด้วย |
|---|---|---|---|---|
| US-01 | settings, recurring | repo, backup, platform | onboarding | E2E |
| US-02 | transactions | money, repo | entry-form | unit, E2E |
| US-03 | transactions, jobs | ledger, repo | transactions | unit, E2E |
| US-04 | recurring | recurring, repo | recurring | unit |
| US-05 | recurring, transactions | recurring, repo | ทุกหน้า | unit, db |
| US-06 | transactions | recurring, repo | dashboard, recurring | unit, E2E |
| US-07 | jobs | jobs, repo | jobs | unit, E2E |
| US-08 | jobs | ledger, jobs, repo | jobs | unit, E2E |
| US-09 | jobs | jobs | jobs, dashboard | unit |
| US-10 | jobs | money, jobs | jobs, tax | unit |
| US-11 | categories | repo | categories | db |
| US-12 | categories, transactions | ledger, repo | categories, dashboard | unit |
| US-13 | goals, goalMoves | goals, repo | goals | unit |
| US-14 | goalMoves | ledger, repo | goals | db |
| US-15 | ทั้งหมด | ledger, recurring | dashboard | unit, E2E |
| US-16 | ทั้งหมด | backup | backup | db, มือ |
| US-17 | ทั้งหมด | merge, backup | backup | unit, สุ่ม, E2E |
| US-18 | — | platform | ทุกหน้า | E2E, มือ |
| US-19 | settings, local | repo, platform | settings | E2E |
| US-20 | taxProfiles, transactions, recurring, jobs | tax, repo, backup | tax | unit, db, E2E |

Uncovered stories: ไม่มี

## 11. Acceptance verification

| เกณฑ์ | วัดด้วย | ผลที่ต้องได้ |
|---|---|---|
| จดรายจ่ายเร็ว | E2E นับการแตะจาก dashboard | ≤ 3 |
| แทนชีตเดิมได้ | กรอก 16 งานจากรูป | 26,135 / 25,335 / 800 บาท |
| รายการประจำถูกต้อง | unit 24 เดือน วันที่ 1, 29, 30, 31 | ซ้ำหรือหาย 0 |
| รวมสองเครื่องตรงกัน | เทสต์สุ่ม + E2E สองโปรไฟล์ | ต่างกัน 0 แถว |
| ยอดเปลี่ยนเร็ว | E2E กับ 10,000 รายการ | ≤ 200 ms |
| เปิดแอปเร็ว | E2E โหลดครั้งที่สอง 10,000 รายการ | ≤ 2 วินาที |
| ขนาด JS | ผล `vite build` ก้อนแรก | ≤ 300 KB gzip |
| ไม่ส่งข้อมูลออก | E2E ดักทุกคำขอ | โดเมนอื่น 0 คำขอ |
| จอเล็ก/ใหญ่ | ภาพหน้าจอ 390×844, 1440×900 สองธีม | ไม่ล้นแนวนอน และผ่าน US-15 AC5–6 |

## 12. Key decisions

| เรื่อง | เหตุผล | ไม่เลือก | ทบทวนเมื่อ | ผลที่ตามมา |
|---|---|---|---|---|
| ใช้ kit บน Vite ผ่าน alias 2 ตัว | ตรงกับ stack ที่ผู้ใช้ขอ ทดลองแล้วผ่าน | Next static export | kit ใช้ API ของ Next เพิ่มจาก 2 ตัวนี้ | ต้องรัน `kit-vite.mjs` หลัง resolve ทุกครั้ง |
| id ของรอบประจำคำนวณจากกฎ+เดือน | กันซ้ำทั้งหลายแท็บและสองเครื่อง | UUID + ตาราง log | ต้องมีมากกว่า 1 รอบต่อเดือน | เปลี่ยนวันที่กลางเดือนแล้วไม่ลงซ้ำ |
| รวมระดับแถวด้วยลำดับตายตัว | ตรวจสอบได้ ผลไม่ขึ้นกับลำดับนำเข้า | รวมรายฟิลด์, ไลบรารี CRDT | มีผู้ใช้มากกว่า 1 คน | แก้คนละฟิลด์ของแถวเดียวกัน จะเหลือฉบับล่าสุดฉบับเดียว |
| รายรับจากงานคำนวณสด | ไม่มีข้อมูลสองที่ให้หลุดจากกัน | สร้าง transaction ผูกกับงาน | ต้องรับเงินหลายงวดต่องาน | แก้รายรับนี้ได้จากหน้างานเท่านั้น |
| เก็บเงินเป็นสตางค์จำนวนเต็ม | ไม่มีเศษทศนิยมคลาดเคลื่อน | ทศนิยม, decimal library | หลายสกุลเงิน | แปลงที่ขอบหน้าจอเท่านั้น |

## 13. Operations

- **Backup:** ผู้ใช้ส่งออกเอง เตือนเมื่อเกิน 14 วัน เก็บใน iCloud Drive หรือส่งไปอีกเครื่อง
- **Restore:** ติดตั้งแอป → "นำข้อมูลมาจากอีกเครื่อง" → เลือกไฟล์ → เทียบยอดคงเหลือกับเครื่องเดิม · RPO = ตั้งแต่ส่งออกครั้งล่าสุด (เป้า ≤ 14 วัน) · RTO ≤ 5 นาที
- **Deploy:** push ขึ้น GitHub แล้ว Vercel build ให้ ทดสอบบน iPhone ผ่าน URL ของ Vercel เพราะ service worker และ `crypto.randomUUID` ต้องใช้ HTTPS
- **ย้ายโดเมน:** ข้อมูลผูกกับโดเมน ต้องส่งออกจากโดเมนเดิมก่อนเปลี่ยน URL
- **Health check / log:** N/A — ไม่มีเซิร์ฟเวอร์และไม่เก็บ log ออกนอกเครื่อง
