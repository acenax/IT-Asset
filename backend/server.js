// ============================================================
// server.js
// จุดเริ่มต้นของ Backend API - ระบบจัดการทรัพย์สิน IT
// ============================================================
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { testConnection } = require('./config/db');
const assetRoutes = require('./routes/assets');
const dashboardRoutes = require('./routes/dashboard');
const excelRoutes = require('./routes/excel');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// เสิร์ฟไฟล์ frontend (HTML/CSS/JS) แบบ static
app.use(express.static(path.join(__dirname, '../frontend')));

// API routes
app.use('/api', assetRoutes);
app.use('/api', dashboardRoutes);
app.use('/api', excelRoutes);

// ข้อมูลตั้งค่าทั่วไป (ชื่อบริษัท ฯลฯ) ให้ frontend เรียกใช้
app.get('/api/config', (req, res) => {
  res.json({ companyName: process.env.COMPANY_NAME || 'ระบบจัดการทรัพย์สิน IT' });
});

// health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// error handler กลาง (เช่น กรณี multer error จากไฟล์ผิดประเภท)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(400).json({ message: err.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด' });
});

app.listen(PORT, async () => {
  console.log(`\n🖥️  IT Asset Management Server`);
  console.log(`🚀 ทำงานที่ http://localhost:${PORT}`);
  await testConnection();
});
