USE it_asset_db;

-- ------------------------------------------------------------
-- หมวดหมู่ทรัพย์สิน
-- ------------------------------------------------------------
INSERT INTO asset_categories (code, name_th, name_en, icon) VALUES
('NOTEBOOK', 'โน้ตบุ๊ก',        'Notebook',         'bi-laptop'),
('PC',       'คอมพิวเตอร์ตั้งโต๊ะ','PC',               'bi-pc-display'),
('MONITOR',  'จอภาพ',          'Monitor',          'bi-display'),
('PRINTER',  'เครื่องพิมพ์',     'Printer',          'bi-printer'),
('UPS',      'เครื่องสำรองไฟ',  'UPS',              'bi-battery-charging'),
('NETWORK',  'อุปกรณ์เครือข่าย', 'Network Equipment','bi-router'),
('SOFTWARE', 'ซอฟต์แวร์ลิขสิทธิ์','Software License','bi-key'),
('OFFICE',   'อุปกรณ์สำนักงานอื่นๆ','Other Office Equipment','bi-box-seam')
ON DUPLICATE KEY UPDATE name_th = VALUES(name_th);

-- ------------------------------------------------------------
-- สถานะทรัพย์สิน + สีตามที่กำหนด
-- เขียว = ใช้งานอยู่ / เหลือง = ว่าง / ส้ม = ซ่อม / แดง = ชำรุด-สูญหาย / เทา = ตัดจำหน่าย
-- ------------------------------------------------------------
INSERT INTO asset_status (code, name_th, color_hex, badge_class, sort_order) VALUES
('ACTIVE',    'ใช้งานอยู่',      '#22c55e', 'status-active',    1),
('AVAILABLE', 'ว่าง',            '#eab308', 'status-available', 2),
('REPAIR',    'ซ่อม',            '#f97316', 'status-repair',    3),
('DAMAGED',   'ชำรุด/สูญหาย',    '#ef4444', 'status-damaged',   4),
('DISPOSED',  'ตัดจำหน่าย',      '#6b7280', 'status-disposed',  5)
ON DUPLICATE KEY UPDATE name_th = VALUES(name_th);

-- ------------------------------------------------------------
-- แผนกตัวอย่าง
-- ------------------------------------------------------------
INSERT INTO departments (name_th) VALUES
('IT'), ('บัญชี'), ('ธุรการ'), ('สตูดิโอ'), ('ขาย/การตลาด')
ON DUPLICATE KEY UPDATE name_th = VALUES(name_th);

-- ------------------------------------------------------------
-- ข้อมูลตัวอย่าง อ้างอิงจากไฟล์ Excel เดิม [1410-03] อุปกรณ์สำนักงาน
-- ------------------------------------------------------------
INSERT INTO assets
  (asset_code, asset_name, category_id, status_id, purchase_date, usage_date, user_name, remark)
VALUES
('AP-EQ-0003','Notebook W560208TH-3542-i7-Black 1 เครื่อง', 1, 5, '2015-01-08','2015-01-08', NULL, 'บริจาค'),
('AP-EQ-0004','Notebook W560208TH-3542-i7-Black 1 เครื่อง', 1, 5, '2015-01-08','2015-01-08', NULL, 'บริจาค'),
('AP-EQ-0005','Notebook W560208TH-3542-i7-Black 1 เครื่อง', 1, 5, '2015-01-08','2015-01-08', NULL, 'บริจาค'),
('AP-EQ-0006','Notebook W260226TH-3048-i3 1 เครื่อง',       1, 5, '2015-01-08','2015-01-08', NULL, 'บริจาค'),
('AP-EQ-0023','Dell Notebook 3543-W561034 1 set-COM7',      1, 5, '2015-12-05','2015-12-05', NULL, 'บริจาค'),
('AP-EQ-0030','Dell Notebook 3558-W5612191 1 set-COM7',     1, 5, '2016-05-28','2016-05-28', NULL, 'บริจาค'),
('AP-EQ-0032','Notebook W5663107PTHW10-3558-i5 Win10 1',    1, 5, '2016-10-15','2016-10-15', NULL, 'บริจาค'),
('PC-EQ-0001','Notebook Dell 5570-w566852384Korn-Com7',     1, 5, '2018-01-14','2018-01-14', NULL, 'บริจาค'),
('AP-EQ-0052','Notebook Dll 1set Audon sn#FFPX042-JIB',     1, 5, '2018-05-01','2018-05-01', NULL, 'บริจาค'),
('PC-EQ-0002','Notebook Dell 3576-sn B0LQ7L2-Com7',         1, 5, '2018-06-17','2018-06-17', NULL, 'บริจาค'),
('AP-EQ-0062','Notebook Acer AN515 (1) Pattanapong-COM 7',  1, 5, '2019-01-19','2019-01-19', NULL, 'บริจาค'),
('AP-EQ-0063','Notebook HP (1) Akhadet-IT city',            1, 1, '2019-02-01','2019-02-01', 'Akhadet',  'เคาเตอร์ชั้น 1'),
('AP-EQ-0064','Notebook Dell (1) Preawpan-COM7',            1, 1, '2019-03-15','2019-03-15', 'Preawpan', 'ห้องสตูดิโอใช้'),
('AP-EQ-0067','Notebook HP (1) Boonsri-IT city',            1, 5, '2019-06-06','2019-06-06', 'Boonsri',  'ขายแล้ว-พี่เล็ก');
