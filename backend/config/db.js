// ============================================================
// config/db.js
// สร้าง Connection Pool สำหรับเชื่อมต่อ MySQL / MariaDB
// ============================================================
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'it_asset_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // คืนค่า DATE/DATETIME เป็น string เพื่อไม่ให้ timezone เพี้ยน
});

// ทดสอบการเชื่อมต่อตอน server เริ่มทำงาน
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('✅ เชื่อมต่อฐานข้อมูล MySQL/MariaDB สำเร็จ');
    conn.release();
  } catch (err) {
    console.error('❌ เชื่อมต่อฐานข้อมูลไม่สำเร็จ:', err.message);
    console.error('   -> ตรวจสอบไฟล์ .env และตรวจว่า MySQL/MariaDB เปิดใช้งานอยู่');
  }
}

module.exports = { pool, testConnection };
