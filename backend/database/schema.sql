-- ============================================================
-- IT Asset Management System - Database Schema
-- Engine: MySQL 8.x / MariaDB 10.x
-- ============================================================

CREATE DATABASE IF NOT EXISTS it_asset_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE it_asset_db;

-- ------------------------------------------------------------
-- ตารางหมวดหมู่ทรัพย์สิน (Notebook, PC, Monitor, Printer, UPS, ...)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asset_categories (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  code          VARCHAR(30)  NOT NULL UNIQUE,   -- เช่น NOTEBOOK, PC, MONITOR
  name_th       VARCHAR(100) NOT NULL,          -- ชื่อภาษาไทยที่แสดงผล
  name_en       VARCHAR(100) NOT NULL,
  icon          VARCHAR(50)  DEFAULT 'bi-box',  -- ชื่อไอคอน Bootstrap Icons
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- ตารางสถานะทรัพย์สิน (ใช้งานอยู่ / ว่าง / ซ่อม / ชำรุด-สูญหาย / ตัดจำหน่าย)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asset_status (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  code          VARCHAR(20)  NOT NULL UNIQUE,   -- ACTIVE, AVAILABLE, REPAIR, DAMAGED, DISPOSED
  name_th       VARCHAR(50)  NOT NULL,
  color_hex     VARCHAR(7)   NOT NULL,          -- สีสถานะ เช่น #22c55e
  badge_class   VARCHAR(30)  NOT NULL,          -- ใช้ map กับ CSS class ฝั่ง frontend
  sort_order    INT DEFAULT 0
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- ตารางแผนก / หน่วยงาน (เพื่อใช้กรอง และรายงาน)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name_th       VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- ตารางหลัก: ทรัพย์สิน IT ทั้งหมด
-- อ้างอิงคอลัมน์เดิมจาก Excel: ลำดับ, รหัสทรัพย์สิน, ชื่อทรัพย์สิน,
--   วันที่ซื้อ, วันที่ใช้, User, Remark  (+ ฟิลด์เสริมสำหรับบริหารจัดการ)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assets (
  id                INT AUTO_INCREMENT PRIMARY KEY,          -- ลำดับ (auto)
  asset_code        VARCHAR(50)  NOT NULL UNIQUE,             -- รหัสทรัพย์สิน
  asset_name        VARCHAR(255) NOT NULL,                    -- ชื่อทรัพย์สิน
  category_id       INT NOT NULL,
  status_id         INT NOT NULL,
  brand             VARCHAR(100),
  model             VARCHAR(100),
  serial_number     VARCHAR(150),
  purchase_date     DATE,                                     -- วันที่ซื้อ
  usage_date        DATE,                                     -- วันที่ใช้งาน / วันที่เริ่มใช้
  purchase_price    DECIMAL(12,2) DEFAULT 0,
  vendor            VARCHAR(255),                             -- ผู้ขาย/ร้านค้า
  warranty_expire   DATE,                                     -- วันหมดประกัน
  license_key       VARCHAR(255),                             -- สำหรับ Software License
  license_expire    DATE,                                     -- วันหมดอายุ License (ถ้ามี)
  user_name         VARCHAR(150),                              -- User ผู้ใช้งานปัจจุบัน
  department_id     INT,
  location          VARCHAR(150),                             -- สถานที่ตั้ง/ห้อง/สาขา
  remark            TEXT,                                     -- Remark
  image_path        VARCHAR(255),                             -- รูปภาพทรัพย์สิน (ถ้ามี)
  is_deleted        TINYINT(1) NOT NULL DEFAULT 0,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_asset_category FOREIGN KEY (category_id) REFERENCES asset_categories(id),
  CONSTRAINT fk_asset_status   FOREIGN KEY (status_id)   REFERENCES asset_status(id),
  CONSTRAINT fk_asset_dept     FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  INDEX idx_asset_code (asset_code),
  INDEX idx_asset_name (asset_name),
  INDEX idx_user_name (user_name),
  FULLTEXT INDEX ft_search (asset_name, brand, model, serial_number, user_name, remark)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- ตารางประวัติการเปลี่ยนแปลง / โอนย้ายทรัพย์สิน (Audit Log)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asset_history (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  asset_id      INT NOT NULL,
  action_type   VARCHAR(30) NOT NULL,   -- CREATE, UPDATE, STATUS_CHANGE, TRANSFER, DELETE, IMPORT
  field_name    VARCHAR(100),
  old_value     TEXT,
  new_value     TEXT,
  changed_by    VARCHAR(100) DEFAULT 'system',
  changed_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_asset FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
  INDEX idx_history_asset (asset_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- ตารางผู้ใช้งานระบบ (สำหรับ Login เบื้องต้น - Optional)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(150),
  role          VARCHAR(20) DEFAULT 'admin',  -- admin, editor, viewer
  is_active     TINYINT(1) DEFAULT 1,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
