// ============================================================
// controllers/excelController.js
// นำเข้าข้อมูลจากไฟล์ Excel เดิม (คอลัมน์: ลำดับ, รหัสทรัพย์สิน, ชื่อทรัพย์สิน,
// วันที่ซื้อ, วันที่ใช้, User, Remark) และส่งออกข้อมูลปัจจุบันเป็น Excel
// ============================================================
const ExcelJS = require('exceljs');
const { pool } = require('../config/db');

// แปลงค่าวันที่จากเซลล์ Excel (รองรับทั้งรูปแบบ Date object และ string เช่น 8/1/2015)
function parseExcelDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string') {
    const m = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (m) {
      let [, d, mo, y] = m;
      if (y.length === 2) y = `20${y}`;
      // ป้องกันปี พ.ศ. ที่หลุดมา (>2500) โดยแปลงเป็น ค.ศ.
      if (parseInt(y) > 2400) y = String(parseInt(y) - 543);
      return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
  }
  return null;
}

// หา header row โดยค้นหาแถวที่มีคำว่า "รหัสทรัพย์สิน" อยู่
function findHeaderRow(worksheet) {
  let headerRowNum = null;
  const colMap = {};
  worksheet.eachRow((row, rowNumber) => {
    if (headerRowNum) return;
    row.eachCell((cell, colNumber) => {
      const val = String(cell.value || '').trim();
      if (val.includes('รหัสทรัพย์สิน')) {
        headerRowNum = rowNumber;
      }
    });
  });

  if (!headerRowNum) return null;

  const headerRow = worksheet.getRow(headerRowNum);
  headerRow.eachCell((cell, colNumber) => {
    const val = String(cell.value || '').trim();
    if (val.includes('ลำดับ')) colMap.no = colNumber;
    else if (val.includes('รหัสทรัพย์สิน')) colMap.code = colNumber;
    else if (val.includes('ชื่อทรัพย์สิน')) colMap.name = colNumber;
    else if (val.includes('วันที่ซื้อ')) colMap.purchaseDate = colNumber;
    else if (val.includes('วันที่ใช้')) colMap.usageDate = colNumber;
    else if (val.toLowerCase().includes('user')) colMap.user = colNumber;
    else if (val.toLowerCase().includes('remark')) colMap.remark = colNumber;
  });

  return { headerRowNum, colMap };
}

// POST /api/import  (form-data: file, category_id, default_status_id)
exports.importExcel = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'กรุณาแนบไฟล์ Excel (.xlsx)' });

  const { category_id, default_status_id } = req.body;
  if (!category_id || !default_status_id) {
    return res.status(400).json({ message: 'กรุณาระบุหมวดหมู่ และสถานะเริ่มต้นของรายการที่นำเข้า' });
  }

  const conn = await pool.getConnection();
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);
    const worksheet = workbook.worksheets[0];

    const header = findHeaderRow(worksheet);
    if (!header) {
      return res.status(400).json({ message: 'ไม่พบหัวตาราง (คอลัมน์ "รหัสทรัพย์สิน") ในไฟล์ที่อัปโหลด กรุณาตรวจสอบรูปแบบไฟล์' });
    }
    const { headerRowNum, colMap } = header;
    if (!colMap.code || !colMap.name) {
      return res.status(400).json({ message: 'ไม่พบคอลัมน์ "รหัสทรัพย์สิน" หรือ "ชื่อทรัพย์สิน" ในไฟล์' });
    }

    let successCount = 0;
    let skipCount = 0;
    const errors = [];

    await conn.beginTransaction();

    for (let r = headerRowNum + 1; r <= worksheet.rowCount; r++) {
      const row = worksheet.getRow(r);
      const code = colMap.code ? String(row.getCell(colMap.code).value || '').trim() : '';
      const name = colMap.name ? String(row.getCell(colMap.name).value || '').trim() : '';

      if (!code || !name) { continue; } // ข้ามแถวว่าง

      const purchaseDate = colMap.purchaseDate ? parseExcelDate(row.getCell(colMap.purchaseDate).value) : null;
      const usageDate = colMap.usageDate ? parseExcelDate(row.getCell(colMap.usageDate).value) : null;
      const userName = colMap.user ? String(row.getCell(colMap.user).value || '').trim() || null : null;
      const remark = colMap.remark ? String(row.getCell(colMap.remark).value || '').trim() || null : null;

      try {
        const [existing] = await conn.query('SELECT id FROM assets WHERE asset_code = ?', [code]);
        if (existing.length) {
          skipCount++;
          errors.push(`แถว ${r}: รหัส "${code}" มีอยู่ในระบบแล้ว - ข้าม`);
          continue;
        }

        const [result] = await conn.query(
          `INSERT INTO assets (asset_code, asset_name, category_id, status_id, purchase_date, usage_date, user_name, remark)
           VALUES (?,?,?,?,?,?,?,?)`,
          [code, name, category_id, default_status_id, purchaseDate, usageDate, userName, remark]
        );
        await conn.query(
          `INSERT INTO asset_history (asset_id, action_type, field_name, old_value, new_value, changed_by)
           VALUES (?, 'IMPORT', NULL, NULL, ?, 'excel-import')`,
          [result.insertId, `นำเข้าจากไฟล์ Excel: ${req.file.originalname}`]
        );
        successCount++;
      } catch (rowErr) {
        skipCount++;
        errors.push(`แถว ${r}: ${rowErr.message}`);
      }
    }

    await conn.commit();
    res.json({
      message: `นำเข้าข้อมูลสำเร็จ ${successCount} รายการ (ข้าม ${skipCount} รายการ)`,
      successCount, skipCount, errors,
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการนำเข้าไฟล์ Excel', error: err.message });
  } finally {
    conn.release();
  }
};

// GET /api/export  -> ส่งออกข้อมูลทรัพย์สินทั้งหมดเป็นไฟล์ Excel
exports.exportExcel = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.id AS ลำดับ, a.asset_code AS รหัสทรัพย์สิน, a.asset_name AS ชื่อทรัพย์สิน,
              c.name_th AS หมวดหมู่, s.name_th AS สถานะ,
              a.purchase_date AS วันที่ซื้อ, a.usage_date AS วันที่ใช้,
              a.user_name AS User, d.name_th AS แผนก, a.remark AS Remark
       FROM assets a
       JOIN asset_categories c ON a.category_id = c.id
       JOIN asset_status s ON a.status_id = s.id
       LEFT JOIN departments d ON a.department_id = d.id
       WHERE a.is_deleted = 0
       ORDER BY a.id`
    );

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('ทรัพย์สิน IT');

    sheet.columns = [
      { header: 'ลำดับ', key: 'ลำดับ', width: 8 },
      { header: 'รหัสทรัพย์สิน', key: 'รหัสทรัพย์สิน', width: 18 },
      { header: 'ชื่อทรัพย์สิน', key: 'ชื่อทรัพย์สิน', width: 40 },
      { header: 'หมวดหมู่', key: 'หมวดหมู่', width: 18 },
      { header: 'สถานะ', key: 'สถานะ', width: 15 },
      { header: 'วันที่ซื้อ', key: 'วันที่ซื้อ', width: 14 },
      { header: 'วันที่ใช้', key: 'วันที่ใช้', width: 14 },
      { header: 'User', key: 'User', width: 18 },
      { header: 'แผนก', key: 'แผนก', width: 15 },
      { header: 'Remark', key: 'Remark', width: 25 },
    ];
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    rows.forEach((r) => sheet.addRow(r));

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="it-assets-export-${Date.now()}.xlsx"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการส่งออกไฟล์ Excel', error: err.message });
  }
};
