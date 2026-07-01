// ============================================================
// controllers/assetController.js
// ============================================================
const { pool } = require('../config/db');

// helper: บันทึกประวัติการเปลี่ยนแปลงลงตาราง asset_history
async function logHistory(conn, assetId, actionType, fieldName, oldValue, newValue, changedBy = 'system') {
  await conn.query(
    `INSERT INTO asset_history (asset_id, action_type, field_name, old_value, new_value, changed_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [assetId, actionType, fieldName, oldValue, newValue, changedBy]
  );
}

// GET /api/assets  -> รายการทรัพย์สินพร้อม filter, search, pagination
exports.getAssets = async (req, res) => {
  try {
    const {
      search = '', category_id = '', status_id = '', department_id = '',
      page = 1, limit = 20, sort_by = 'id', sort_dir = 'DESC',
    } = req.query;

    const allowedSort = ['id', 'asset_code', 'asset_name', 'purchase_date', 'usage_date', 'user_name'];
    const sortCol = allowedSort.includes(sort_by) ? sort_by : 'id';
    const sortDir = sort_dir.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const where = ['a.is_deleted = 0'];
    const params = [];

    if (search) {
      where.push(`(a.asset_code LIKE ? OR a.asset_name LIKE ? OR a.user_name LIKE ? OR a.serial_number LIKE ? OR a.remark LIKE ?)`);
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }
    if (category_id) { where.push('a.category_id = ?'); params.push(category_id); }
    if (status_id)   { where.push('a.status_id = ?');   params.push(status_id); }
    if (department_id) { where.push('a.department_id = ?'); params.push(department_id); }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);

    const [rows] = await pool.query(
      `SELECT a.*, c.name_th AS category_name, c.icon AS category_icon,
              s.name_th AS status_name, s.color_hex, s.badge_class,
              d.name_th AS department_name
       FROM assets a
       JOIN asset_categories c ON a.category_id = c.id
       JOIN asset_status s ON a.status_id = s.id
       LEFT JOIN departments d ON a.department_id = d.id
       ${whereSql}
       ORDER BY a.${sortCol} ${sortDir}
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM assets a ${whereSql}`, params
    );

    res.json({ data: rows, total, page: parseInt(page), limit: parseInt(limit), total_pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลทรัพย์สิน', error: err.message });
  }
};

// GET /api/assets/:id
exports.getAssetById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.*, c.name_th AS category_name, s.name_th AS status_name,
              s.color_hex, s.badge_class, d.name_th AS department_name
       FROM assets a
       JOIN asset_categories c ON a.category_id = c.id
       JOIN asset_status s ON a.status_id = s.id
       LEFT JOIN departments d ON a.department_id = d.id
       WHERE a.id = ? AND a.is_deleted = 0`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'ไม่พบทรัพย์สินนี้' });

    const [history] = await pool.query(
      `SELECT * FROM asset_history WHERE asset_id = ? ORDER BY changed_at DESC`,
      [req.params.id]
    );

    res.json({ ...rows[0], history });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: err.message });
  }
};

// POST /api/assets
exports.createAsset = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const b = req.body;
    if (!b.asset_code || !b.asset_name || !b.category_id || !b.status_id) {
      return res.status(400).json({ message: 'กรุณากรอกรหัสทรัพย์สิน, ชื่อทรัพย์สิน, หมวดหมู่ และสถานะ ให้ครบถ้วน' });
    }

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO assets
        (asset_code, asset_name, category_id, status_id, brand, model, serial_number,
         purchase_date, usage_date, purchase_price, vendor, warranty_expire,
         license_key, license_expire, user_name, department_id, location, remark, image_path)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        b.asset_code, b.asset_name, b.category_id, b.status_id,
        b.brand || null, b.model || null, b.serial_number || null,
        b.purchase_date || null, b.usage_date || null, b.purchase_price || 0,
        b.vendor || null, b.warranty_expire || null,
        b.license_key || null, b.license_expire || null,
        b.user_name || null, b.department_id || null, b.location || null,
        b.remark || null, b.image_path || null,
      ]
    );

    await logHistory(conn, result.insertId, 'CREATE', null, null, `สร้างรายการทรัพย์สินใหม่: ${b.asset_name}`, b.changed_by || 'system');
    await conn.commit();

    res.status(201).json({ message: 'เพิ่มทรัพย์สินสำเร็จ', id: result.insertId });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'รหัสทรัพย์สินนี้มีอยู่ในระบบแล้ว' });
    }
    console.error(err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการเพิ่มทรัพย์สิน', error: err.message });
  } finally {
    conn.release();
  }
};

// PUT /api/assets/:id
exports.updateAsset = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const b = req.body;

    const [existingRows] = await conn.query('SELECT * FROM assets WHERE id = ? AND is_deleted = 0', [id]);
    if (!existingRows.length) return res.status(404).json({ message: 'ไม่พบทรัพย์สินนี้' });
    const existing = existingRows[0];

    await conn.beginTransaction();

    await conn.query(
      `UPDATE assets SET
        asset_code=?, asset_name=?, category_id=?, status_id=?, brand=?, model=?, serial_number=?,
        purchase_date=?, usage_date=?, purchase_price=?, vendor=?, warranty_expire=?,
        license_key=?, license_expire=?, user_name=?, department_id=?, location=?, remark=?, image_path=?
       WHERE id=?`,
      [
        b.asset_code, b.asset_name, b.category_id, b.status_id,
        b.brand || null, b.model || null, b.serial_number || null,
        b.purchase_date || null, b.usage_date || null, b.purchase_price || 0,
        b.vendor || null, b.warranty_expire || null,
        b.license_key || null, b.license_expire || null,
        b.user_name || null, b.department_id || null, b.location || null,
        b.remark || null, b.image_path !== undefined ? b.image_path : existing.image_path,
        id,
      ]
    );

    // บันทึกประวัติเฉพาะกรณีสถานะเปลี่ยน หรือผู้ใช้งานเปลี่ยน (สำคัญต่อการตรวจสอบย้อนหลัง)
    if (String(existing.status_id) !== String(b.status_id)) {
      await logHistory(conn, id, 'STATUS_CHANGE', 'status_id', existing.status_id, b.status_id, b.changed_by || 'system');
    }
    if ((existing.user_name || '') !== (b.user_name || '')) {
      await logHistory(conn, id, 'TRANSFER', 'user_name', existing.user_name, b.user_name, b.changed_by || 'system');
    }
    await logHistory(conn, id, 'UPDATE', null, null, `แก้ไขข้อมูลทรัพย์สิน: ${b.asset_name}`, b.changed_by || 'system');

    await conn.commit();
    res.json({ message: 'แก้ไขข้อมูลทรัพย์สินสำเร็จ' });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'รหัสทรัพย์สินนี้มีอยู่ในระบบแล้ว' });
    }
    console.error(err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการแก้ไขทรัพย์สิน', error: err.message });
  } finally {
    conn.release();
  }
};

// DELETE /api/assets/:id  (soft delete)
exports.deleteAsset = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const [rows] = await conn.query('SELECT asset_name FROM assets WHERE id = ? AND is_deleted = 0', [id]);
    if (!rows.length) return res.status(404).json({ message: 'ไม่พบทรัพย์สินนี้' });

    await conn.beginTransaction();
    await conn.query('UPDATE assets SET is_deleted = 1 WHERE id = ?', [id]);
    await logHistory(conn, id, 'DELETE', null, null, `ลบรายการทรัพย์สิน: ${rows[0].asset_name}`, req.body.changed_by || 'system');
    await conn.commit();

    res.json({ message: 'ลบทรัพย์สินสำเร็จ' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการลบทรัพย์สิน', error: err.message });
  } finally {
    conn.release();
  }
};

// GET /api/categories
exports.getCategories = async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM asset_categories WHERE is_active = 1 ORDER BY id');
  res.json(rows);
};

// GET /api/statuses
exports.getStatuses = async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM asset_status ORDER BY sort_order');
  res.json(rows);
};

// GET /api/departments
exports.getDepartments = async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM departments ORDER BY name_th');
  res.json(rows);
};
