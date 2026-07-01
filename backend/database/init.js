// ============================================================
// database/init.js
// รันคำสั่ง: npm run init-db
// สคริปต์นี้จะสร้างฐานข้อมูล + ตาราง + ข้อมูลเริ่มต้นให้อัตโนมัติ
// ============================================================

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'it_asset_db',
};

async function runSqlFile(connection, fileName) {
  const filePath = path.join(__dirname, fileName);

  if (!fs.existsSync(filePath)) {
    throw new Error(`ไม่พบไฟล์ ${fileName} ที่ path: ${filePath}`);
  }

  const sql = fs.readFileSync(filePath, 'utf8');

  if (!sql.trim()) {
    console.log(`⚠️ ไฟล์ ${fileName} ว่าง ข้ามการทำงาน`);
    return;
  }

  await connection.query(sql);
}

async function run() {
  console.log('เริ่มต้นสร้างฐานข้อมูล IT Asset Management...\n');
  console.log(`DB_HOST: ${dbConfig.host}`);
  console.log(`DB_PORT: ${dbConfig.port}`);
  console.log(`DB_USER: ${dbConfig.user}`);
  console.log(`DB_NAME: ${dbConfig.database}\n`);

  let connection;

  try {
    connection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      multipleStatements: true,
    });

    console.log(`กำลังสร้างฐานข้อมูล ${dbConfig.database} ...`);
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\`
       CHARACTER SET utf8mb4
       COLLATE utf8mb4_unicode_ci`
    );

    await connection.query(`USE \`${dbConfig.database}\``);
    console.log('✅ สร้าง/เลือกฐานข้อมูลสำเร็จ\n');

    console.log('กำลังสร้างตารางจาก schema.sql ...');
    await runSqlFile(connection, 'schema.sql');
    console.log('✅ สร้างตารางสำเร็จ\n');

    console.log('กำลังเพิ่มข้อมูลเริ่มต้นจาก seed.sql ...');
    await runSqlFile(connection, 'seed.sql');
    console.log('✅ เพิ่มข้อมูลเริ่มต้นสำเร็จ\n');

    console.log('ตั้งค่าฐานข้อมูลเสร็จสมบูรณ์ สามารถรัน "npm start" ได้เลย');
  } catch (err) {
    console.error('\n❌ เกิดข้อผิดพลาดระหว่าง init database');
    console.error('Message:', err.message);

    if (err.code) {
      console.error('Code:', err.code);
    }

    console.error('\nตรวจสอบรายการต่อไปนี้:');
    console.error('1. XAMPP MySQL/MariaDB เปิดอยู่หรือไม่');
    console.error('2. DB_HOST / DB_PORT / DB_USER / DB_PASSWORD ในไฟล์ backend/.env ถูกต้องหรือไม่');
    console.error('3. User มีสิทธิ์ CREATE DATABASE / CREATE TABLE หรือไม่');
    console.error('4. ถ้าเจอ auth_gssapi_client ให้เปลี่ยน user MySQL เป็น mysql_native_password หรือสร้าง user ใหม่');
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

run();