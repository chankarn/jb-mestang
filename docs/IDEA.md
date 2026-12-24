# ไอเดีย: Savings Tracker (jb-mestang)

> Intake ครั้งเดียวของทั้ง pipeline ส่วน "Brief ต้นฉบับ" คัดลอกคำต่อคำจากผู้ใช้ ห้ามแก้
> ส่วนที่เติมภายหลังอยู่ใต้หัวข้อ "คำตอบเพิ่มเติม" พร้อมวันที่

## Brief ต้นฉบับ (2026-12-24)

ถ้าอยากทำแอปทำแอปที่ใช้ได้ทัั้งคอมทั้งมือถือโดยไม่ต้องเชื่อมเซิฟเวอร์แล้วก็เก็บข้อมูลในเครื่องเลย ใช้ iphone กับ macbook

requirement ก็ประมาณว่าเป็น แอปจดรายรับรายจ่ายแหละ แล้วให้เพิ่มรายรับกับรายจ่าย แบบ fixed ได้ เช่นเงินเดือน หรือ ค่าน้ำค่าไฟอะไรประมาณนี้ แล้วก็สามารถเพิ่มรายรับหรือรายจ่ายเพิ่มเติมได้ แล้วก็ถ้าครบเดือนก็อาจจะเพิ่มเงินรายรับเข้าเองถ้าถึงวันที่ตั้งค่าไว้ว่าเงินเดือนออกวันนี้ แล้วก็อาจจะมีเมนูเพิ่ม goal ได้อะไรงี้ แล้วก็มีหน้า dashboard สวยๆ

รูปอันนี้มีเป็น excel ที่เคยใช้ ตัวรายได้เพิ่มเติมอยากให้มีสเตตัสด้วย

ให้ใช้ component จาก jb-components ถ้าขาดเหลือฟีเจอร์อะไรก็ช่วยคิดหน่อย

techstack ประมาณนี้ได้มั้ย

```
Project: Savings Tracker (PWA, ไม่มี backend)

Language:     TypeScript
Framework:    React + Vite
Styling:      Tailwind CSS
Routing:      React Router
Database:     IndexedDB (Dexie.js + dexie-react-hooks)
Form:         React Hook Form + Zod
Chart:        Recharts
Date:         date-fns
PWA/Offline:  vite-plugin-pwa
Backup:       Export/Import JSON
Testing:      Vitest
Hosting:      Vercel (Free)

ไม่ใช้: NestJS, PostgreSQL, Docker, Supabase, Render
```


## UI kit (บรรทัดสำหรับ resolve-kit)

- **UI kit:** jb-components (path: ~/Documents/GitHub/jb-components, git: https://github.com/chankarn/jb-components, ref: main)

## รูปที่แนบ: Google Sheets "Muk Freelance Income" (ถอดเป็นข้อความ)

แท็บ `Muk_5` คอลัมน์:

| คอลัมน์ | ชนิด | ค่าที่เห็น |
|---|---|---|
| NO. | เลขลำดับ | 1–21 (ไม่เห็นแถวเลข 12) |
| Campaign | ข้อความ | Cutepress- Any, superstar - Any, นวด Gowabi, Mirinda, ... |
| Status Process | dropdown | Waiting · Waiting for feedback · Done · Cancle · Waiting For post · Waiting for Feedback Script · Waiting for Script |
| Budget | จำนวนเงิน | 280 – 4,000 |
| Status Paying | dropdown | Done · Waiting (ตัวเลือกอื่นไม่เห็นในรูป) |
| ใบทวิ 50 | dropdown | No (ตัวเลือกอื่นไม่เห็นในรูป น่าจะมี Yes) |
| Remarks | ข้อความ | ว่าง |
| Su... To... | ถูกตัดขอบรูป | น่าจะเป็นยอดรวม (Sum/Total) |

สีของตัวเลือก Status Process: Waiting = เหลือง · Waiting for feedback = ส้ม · Done = เขียว · Cancle = แดง ·
Waiting For post = ฟ้า · Waiting for Feedback Script = ม่วง · Waiting for Script = เขียวอมฟ้า

## คำตอบเพิ่มเติม

### 2026-12-24 (ผู้ใช้ตอบเอง)

- **สองเครื่อง:** ข้อมูลแยกคนละชุดในแต่ละเครื่อง รวมกันด้วยการส่งไฟล์ออก/นำเข้า (AirDrop, iCloud Drive) นำเข้าแล้วต้อง **รวม** รายการ ไม่ซ้ำ ไม่ทับของเดิม
- **ฟีเจอร์เสริมที่เอาในเวอร์ชันแรก:** หมวดหมู่และงบต่อเดือน · ภาษีหัก ณ ที่จ่าย / ทวิ 50 · ติดตามเงินค้างรับ
- **ไม่ได้เลือก (นอกขอบเขต):** นำเข้าข้อมูลจากชีตเดิม (CSV)
- **สี (คำต่อคำ):** "สนใจครามแต่อยากเพิ่มสีม่วงเข้าไปด้วย  #c026d3"
- **ขอบเขตรอบนี้:** เอกสารก่อน (PRD, โครงสร้างข้อมูล, แผนหน้าจอ) แล้วหยุดให้ตรวจก่อนเริ่มโค้ด

### ค่าที่ Claude ตีความจากคำตอบ (แก้ได้)

- สี CI ที่ kit รับได้ 3 ค่า: หลัก `#4F46E5` (คราม) · รอง `#C026D3` (ม่วงที่ผู้ใช้ให้มา) · ตกแต่ง `#0EA5E9` (ฟ้า จากชุดคราม) ตัดสีเหลืองอำพันออกเพราะชนกับสีสถานะ "รอ"
- **สีหลัก (CI):** `#4F46E5`
- **สีรอง:** `#C026D3`
- **สีตกแต่ง (accent):** `#0EA5E9`
