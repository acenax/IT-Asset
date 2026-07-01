// ============================================================
// routes/excel.js
// ============================================================
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const excelController = require('../controllers/excelController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => cb(null, `import-${Date.now()}${path.extname(file.originalname)}`),
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ok = /\.(xlsx|xls)$/i.test(file.originalname);
    cb(ok ? null : new Error('รองรับเฉพาะไฟล์ .xlsx หรือ .xls เท่านั้น'), ok);
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

router.post('/import', upload.single('file'), excelController.importExcel);
router.get('/export', excelController.exportExcel);

module.exports = router;
