// ============================================================
// controllers/dashboardController.js
// ============================================================
const { pool } = require('../config/db');

// GET /api/dashboard/summary
exports.getSummary = async (req, res) => {
  try {
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM assets WHERE is_deleted = 0');

    const [byStatus] = await pool.query(
      `SELECT s.id, s.code, s.name_th, s.color_hex, s.badge_class, COUNT(a.id) AS count
       FROM asset_status s
       LEFT JOIN assets a ON a.status_id = s.id AND a.is_deleted = 0
       GROUP BY s.id ORDER BY s.sort_order`
    );

    const [byCategory] = await pool.query(
      `SELECT c.id, c.code, c.name_th, c.icon, COUNT(a.id) AS count
       FROM asset_categories c
       LEFT JOIN assets a ON a.category_id = c.id AND a.is_deleted = 0
       GROUP BY c.id ORDER BY count DESC`
    );

    const [[{ total_value }]] = await pool.query(
      `SELECT COALESCE(SUM(purchase_price),0) AS total_value FROM assets WHERE is_deleted = 0`
    );

    const [recent] = await pool.query(
      `SELECT a.id, a.asset_code, a.asset_name, a.user_name, a.created_at,
              c.name_th AS category_name, s.name_th AS status_name, s.badge_class
       FROM assets a
       JOIN asset_categories c ON a.category_id = c.id
       JOIN asset_status s ON a.status_id = s.id
       WHERE a.is_deleted = 0
       ORDER BY a.created_at DESC LIMIT 8`
    );

    // ทรัพย์สินที่ใกล้หมดประกัน (ภายใน 60 วัน) - ใช้เตือนบน Dashboard
    const [warrantyAlerts] = await pool.query(
      `SELECT id, asset_code, asset_name, warranty_expire
       FROM assets
       WHERE is_deleted = 0 AND warranty_expire IS NOT NULL
         AND warranty_expire BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY)
       ORDER BY warranty_expire ASC LIMIT 10`
    );

    res.json({ total, total_value, byStatus, byCategory, recent, warrantyAlerts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลสรุป', error: err.message });
  }
};
