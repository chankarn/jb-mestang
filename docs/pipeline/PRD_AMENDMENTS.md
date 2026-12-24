# PRD amendments

## A1 — หมวดชื่อซ้ำหลังรวมข้อมูล   status: applied

- Raised by: sa
- PRD location: US-11 AC2, US-17
- Kind: missing-rule
- Problem: US-11 ห้ามหมวดชื่อซ้ำ แต่ถ้าสองเครื่องสร้างหมวด "กาแฟ" แยกกัน รหัสจะต่างกัน การรวมจึงได้หมวดชื่อซ้ำสองหมวด PRD ไม่ได้บอกว่าต้องทำอย่างไร
- Proposed text: US-17 AC12 "Given ทั้งสองเครื่องสร้างหมวดชื่อและประเภทเดียวกันแยกกัน Then เก็บไว้ทั้งสองหมวด และหน้าตรวจเตือนว่าหมวดซ้ำ"

## A2 — พื้นที่แตะ 44 px ขัดกับปุ่มใน UI kit   status: applied

- Raised by: uxui
- PRD location: 7. Non-functional requirements (การเข้าถึง)
- Kind: fact
- Problem: PRD กำหนดพื้นที่แตะอย่างน้อย 44×44 px ทุกจุดบนมือถือ แต่ปุ่มบางตัวใน jb-components เล็กกว่า เช่น ปุ่ม ☰ ใน AppShell 40 px และ RowMenu 36 px ส่วน WCAG 2.1 AA ไม่ได้กำหนดขนาดนี้ (เป็นเกณฑ์ระดับ AAA)
- Proposed text: "พื้นที่แตะอย่างน้อย 44×44 px สำหรับส่วนที่แอปประกอบเอง และอย่างน้อย 36×36 px สำหรับปุ่มภายใน UI kit"
