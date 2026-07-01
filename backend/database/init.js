// ============================================================
// database/init.js
// รันคำสั่ง: npm run init-db
// สคริปต์นี้จะสร้างฐานข้อมูล + ตาราง + ข้อมูลเริ่มต้นให้อัตโนมัติ
// โดยอ่านไฟล์ schema.sql และ seed.sql มารันตามลำดับ
// ============================================================
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  console.log('🚀 เริ่มต้นสร้างฐานข้อมูล IT Asset Management...\n');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    console.log('📦 กำลังสร้างตาราง (schema.sql) ...');
    await connection.query(schemaSql);
    console.log('   ✅ สร้างตารางสำเร็จ\n');

    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
    console.log('🌱 กำลังเพิ่มข้อมูลเริ่มต้น (seed.sql) ...');
    await connection.query(seedSql);
    console.log('   ✅ เพิ่มข้อมูลเริ่มต้นสำเร็จ\n');

    console.log('🎉 ตั้งค่าฐานข้อมูลเสร็จสมบูรณ์! สามารถรัน "npm start" เพื่อเริ่มใช้งานระบบได้เลย');
  } catch (err) {
    console.error('❌ เกิดข้อผิดพลาด:', err.message);
  } finally {
    await connection.end();
  }
}

run();
