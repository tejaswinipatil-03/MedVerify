-- Medicine Verification System Database Schema

CREATE DATABASE IF NOT EXISTS medicine_verification_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE medicine_verification_db;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Medicines Table (Product catalog entity)
CREATE TABLE IF NOT EXISTS medicines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_name VARCHAR(200) NOT NULL,
  brand_name VARCHAR(150) NOT NULL,
  generic_name VARCHAR(200) NOT NULL,
  manufacturer VARCHAR(200) NOT NULL,
  composition TEXT NOT NULL,
  strength VARCHAR(100) NOT NULL,
  dosage_form VARCHAR(100) NOT NULL,
  pack_size VARCHAR(100) NOT NULL,
  drug_category VARCHAR(100) NOT NULL,
  description TEXT,
  usage_instructions TEXT NOT NULL,
  side_effects TEXT NOT NULL,
  warnings TEXT NOT NULL,
  storage_instructions TEXT NOT NULL,
  prescription_required BOOLEAN NOT NULL DEFAULT FALSE,
  country_of_origin VARCHAR(100) NOT NULL DEFAULT 'India',
  product_image VARCHAR(500) NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_medicines_name (product_name),
  INDEX idx_medicines_brand (brand_name),
  INDEX idx_medicines_generic (generic_name),
  INDEX idx_medicines_manufacturer (manufacturer),
  INDEX idx_medicines_category (drug_category),
  INDEX idx_medicines_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Medicine Batches Table (Batches & Unique Barcodes)
CREATE TABLE IF NOT EXISTS medicine_batches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  medicine_id INT NOT NULL,
  batch_number VARCHAR(100) NOT NULL,
  manufacturing_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  mrp DECIMAL(10, 2) NOT NULL,
  price_per_unit DECIMAL(10, 2) NULL,
  mfg_license_number VARCHAR(100) NULL,
  barcode_value VARCHAR(64) NOT NULL UNIQUE,
  barcode_type VARCHAR(32) NOT NULL DEFAULT 'CODE128',
  barcode_image_svg MEDIUMTEXT NULL,
  status ENUM('ACTIVE', 'RECALLED', 'EXPIRED') NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_batches_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE,
  CONSTRAINT uq_medicine_batch UNIQUE (medicine_id, batch_number),
  CONSTRAINT uq_barcode_value UNIQUE (barcode_value),
  INDEX idx_batches_barcode (barcode_value),
  INDEX idx_batches_expiry (expiry_date),
  INDEX idx_batches_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Scan Logs / Verification Audit
CREATE TABLE IF NOT EXISTS scan_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  medicine_id INT NULL,
  barcode_value VARCHAR(64) NOT NULL,
  batch_id INT NULL,
  scan_method ENUM('CAMERA', 'UPLOAD') NOT NULL,
  status ENUM('VERIFIED', 'NOT_FOUND', 'EXPIRED', 'RECALLED') NOT NULL,
  expiry_status VARCHAR(32) NULL,
  scan_result VARCHAR(255) NULL,
  scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_scan_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_scan_logs_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL,
  CONSTRAINT fk_scan_logs_batch FOREIGN KEY (batch_id) REFERENCES medicine_batches(id) ON DELETE SET NULL,
  INDEX idx_scan_logs_barcode (barcode_value),
  INDEX idx_scan_logs_user (user_id),
  INDEX idx_scan_logs_medicine (medicine_id),
  INDEX idx_scan_logs_date (scanned_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Admin Audit Logs (Immutable audit trail for administrator operations)
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  admin_id INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  medicine_id INT NULL,
  previous_value JSON NULL,
  new_value JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_logs_admin FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_audit_logs_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE SET NULL,
  INDEX idx_audit_admin (admin_id),
  INDEX idx_audit_medicine (medicine_id),
  INDEX idx_audit_action (action),
  INDEX idx_audit_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

