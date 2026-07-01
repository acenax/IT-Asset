# ระบบจัดการทรัพย์สิน IT (IT Asset Management System)

เว็บแอปพลิเคชันสำหรับบริหารจัดการทรัพย์สิน IT ของบริษัท (Notebook, PC, Monitor, Printer,
UPS, Network Equipment, Software License และอุปกรณ์สำนักงานอื่น ๆ) พัฒนาต่อยอดจากไฟล์ Excel
เดิมที่มีคอลัมน์ ลำดับ / รหัสทรัพย์สิน / ชื่อทรัพย์สิน / วันที่ซื้อ / วันที่ใช้ / User / Remark

## เทคโนโลยีที่ใช้
- **Backend:** Node.js + Express + MySQL2 (REST API)
- **Database:** MySQL / MariaDB
- **Frontend:** HTML + CSS + JavaScript (Vanilla) + Bootstrap 5 + Chart.js
- Responsive รองรับทั้ง Desktop และ Mobile

## โครงสร้างโปรเจกต์
```
it-asset-management/
├── backend/
│   ├── config/db.js            เชื่อมต่อฐานข้อมูล
│   ├── controllers/            Logic ของแต่ละ API
│   ├── routes/                 กำหนดเส้นทาง API
│   ├── database/
│   │   ├── schema.sql          โครงสร้างตารางทั้งหมด
│   │   ├── seed.sql            ข้อมูลเริ่มต้น (หมวดหมู่ สถานะ ตัวอย่างข้อมูล)
│   │   └── init.js             สคริปต์สร้างฐานข้อมูลอัตโนมัติ
│   ├── uploads/                ไฟล์ Excel ที่อัปโหลดชั่วคราว
│   ├── server.js                จุดเริ่มต้นเซิร์ฟเวอร์
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── index.html               Dashboard
    ├── assets.html               รายการทรัพย์สิน (CRUD)
    ├── import.html                นำเข้า/ส่งออก Excel
    ├── css/style.css
    └── js/ (api.js, layout.js, dashboard.js, assets.js, import.js)
```

## วิธีติดตั้งและใช้งาน (Windows / PowerShell)

### 1. เตรียมฐานข้อมูล
ติดตั้ง MySQL หรือ MariaDB บนเครื่อง แล้วเปิดใช้งาน service ให้เรียบร้อย
(ตรวจสอบว่า `mysql -u root -p` เข้าได้)

### 2. ตั้งค่า Backend
```powershell
cd backend
npm install
copy .env.example .env
notepad .env      # แก้ไข DB_USER, DB_PASSWORD ให้ตรงกับเครื่องของคุณ
```

### 3. สร้างฐานข้อมูลอัตโนมัติ
```powershell
npm run init-db
```
คำสั่งนี้จะสร้างฐานข้อมูล `it_asset_db`, ตารางทั้งหมด, หมวดหมู่/สถานะเริ่มต้น
และตัวอย่างข้อมูลจากไฟล์ Excel เดิมให้อัตโนมัติ

> หากต้องการสร้างเองผ่าน MySQL Workbench / phpMyAdmin ก็สามารถรันไฟล์
> `backend/database/schema.sql` ตามด้วย `backend/database/seed.sql` ได้เช่นกัน

### 4. เริ่มเซิร์ฟเวอร์
```powershell
npm start
```
เปิดเบราว์เซอร์ไปที่ **http://localhost:4000**
(หน้าเว็บ frontend ถูก serve มาจาก backend โดยอัตโนมัติ ไม่ต้องรันแยก)

สำหรับพัฒนาต่อแบบ auto-reload ใช้ `npm run dev` (ต้องมี nodemon)

## ฟีเจอร์หลัก

### 📊 Dashboard
- การ์ดสรุป: ทรัพย์สินทั้งหมด, ใช้งานอยู่, ซ่อม/ชำรุด, มูลค่ารวม
- กราฟสัดส่วนตามสถานะ (Doughnut Chart) และตามหมวดหมู่ (Bar Chart)
- รายการที่เพิ่มล่าสุด และรายการที่ประกันใกล้หมดอายุ (แจ้งเตือนล่วงหน้า 60 วัน)

### 🗂️ จัดการทรัพย์สิน
- ค้นหา, กรองตามหมวดหมู่/สถานะ, แบ่งหน้า
- เพิ่ม/แก้ไข/ลบ (soft delete) พร้อมประวัติการเปลี่ยนแปลง (Audit Log)
- บันทึกประวัติอัตโนมัติเมื่อมีการเปลี่ยนสถานะหรือโอนย้ายผู้ใช้งาน
- รองรับข้อมูล Software License (License Key, วันหมดอายุ)

### 🎨 สีสถานะทรัพย์สิน
| สถานะ | สี |
|---|---|
| ใช้งานอยู่ | 🟢 เขียว |
| ว่าง | 🟡 เหลือง |
| ซ่อม | 🟠 ส้ม |
| ชำรุด/สูญหาย | 🔴 แดง |
| ตัดจำหน่าย | ⚪ เทา |

### 📥📤 นำเข้า/ส่งออก Excel
- นำเข้าไฟล์ Excel เดิม (คอลัมน์: ลำดับ, รหัสทรัพย์สิน, ชื่อทรัพย์สิน, วันที่ซื้อ, วันที่ใช้, User, Remark)
  โดยระบบค้นหาแถวหัวตารางอัตโนมัติ และข้ามรหัสทรัพย์สินที่ซ้ำในระบบ
- ส่งออกข้อมูลทั้งหมดในระบบเป็นไฟล์ Excel เพื่อสำรอง/รายงาน

## หมายเหตุ
- ระบบนี้ยังไม่มีระบบ Login/สิทธิ์ผู้ใช้งาน (เหมาะสำหรับใช้งานภายในทีม/องค์กรที่เชื่อถือได้)
  หากต้องการเพิ่มระบบยืนยันตัวตน สามารถต่อยอดจากตาราง `system_users` ที่เตรียมไว้ใน schema ได้
- ค่าเริ่มต้นพอร์ตของ Backend คือ `4000` และฐานข้อมูลชื่อ `it_asset_db` สามารถแก้ไขได้ในไฟล์ `.env`
# IT-Asset
