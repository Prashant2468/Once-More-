-- ============================================================================
-- Once More — Digital Stamp Loyalty Platform
-- Normalized MySQL 8.x Schema for database: oncemore_db
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `oncemore_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `oncemore_db`;

-- ----------------------------------------------------------------------------
-- 1. Super Admins
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(25) NOT NULL,
  `role` ENUM('Super Admin', 'Support Admin') NOT NULL DEFAULT 'Super Admin',
  `password_hash` VARCHAR(255) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Platform Settings (Single-row platform configuration)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `platform_settings` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `platform_name` VARCHAR(100) NOT NULL DEFAULT 'Once More',
  `logo_style` ENUM('coral', 'obsidian', 'minimal') NOT NULL DEFAULT 'coral',
  `support_email` VARCHAR(160) NOT NULL,
  `support_phone` VARCHAR(25) NOT NULL,
  `support_address` VARCHAR(255) NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `chk_platform_single_row` CHECK (`id` = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Shop Owners
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop_owners` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner_code` VARCHAR(24) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `mobile` VARCHAR(25) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `status` ENUM('Active', 'Inactive', 'Suspended') NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_shop_owners_code` (`owner_code`),
  UNIQUE KEY `uq_shop_owners_mobile` (`mobile`),
  UNIQUE KEY `uq_shop_owners_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Shops
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shops` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_code` VARCHAR(24) NOT NULL,
  `owner_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `category` ENUM(
    'Cafe',
    'Bakery',
    'Juice Shop',
    'Restaurant',
    'Fast Food',
    'Food Stall',
    'Dessert'
  ) NOT NULL,
  `description` TEXT NULL,
  `address` VARCHAR(300) NOT NULL,
  `city` VARCHAR(80) NOT NULL,
  `opening_hours` VARCHAR(80) NULL,
  `subscription_plan` ENUM('Starter', 'Growth', 'Pro') NOT NULL DEFAULT 'Starter',
  `status` ENUM('Active', 'Inactive', 'Suspended') NOT NULL DEFAULT 'Active',
  `logo_color` VARCHAR(20) NOT NULL DEFAULT '#F75D3E',
  `logo_url` MEDIUMTEXT NULL,
  `cover_image_url` MEDIUMTEXT NULL,
  `registration_date` DATE NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_shops_code` (`shop_code`),
  UNIQUE KEY `uq_shops_owner` (`owner_id`),
  KEY `idx_shops_status_cat` (`status`, `category`),
  CONSTRAINT `fk_shops_owner`
    FOREIGN KEY (`owner_id`) REFERENCES `shop_owners` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Shop Social & Review Links
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop_social_links` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_id` INT UNSIGNED NOT NULL,
  `website_url` VARCHAR(255) NULL,
  `google_review_url` VARCHAR(255) NULL,
  `instagram_url` VARCHAR(255) NULL,
  `facebook_url` VARCHAR(255) NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_social_shop` (`shop_id`),
  CONSTRAINT `fk_social_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Shopkeeper Notification & Card Preferences
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop_preferences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_id` INT UNSIGNED NOT NULL,
  `notify_stamp_requests` TINYINT(1) NOT NULL DEFAULT 1,
  `notify_reward_claims` TINYINT(1) NOT NULL DEFAULT 1,
  `notify_new_customers` TINYINT(1) NOT NULL DEFAULT 1,
  `show_social_on_card` TINYINT(1) NOT NULL DEFAULT 1,
  `require_visit_note` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_prefs_shop` (`shop_id`),
  CONSTRAINT `fk_prefs_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Shop QR Codes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop_qr_codes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shop_id` INT UNSIGNED NOT NULL,
  `qr_token` VARCHAR(64) NOT NULL,
  `join_path` VARCHAR(120) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_qr_shop` (`shop_id`),
  UNIQUE KEY `uq_qr_token` (`qr_token`),
  CONSTRAINT `fk_qr_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Loyalty Programs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `loyalty_programs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `program_code` VARCHAR(24) NOT NULL,
  `shop_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(140) NOT NULL,
  `description` TEXT NOT NULL,
  `required_stamps` TINYINT UNSIGNED NOT NULL,
  `reward_title` VARCHAR(140) NOT NULL,
  `reward_description` VARCHAR(255) NULL,
  `reward_type` ENUM(
    'Free Item',
    'Free Product',
    'Free Add-on',
    'Discount Percentage',
    'Percentage Discount',
    'Fixed Discount',
    'Flat Discount',
    'Custom Reward'
  ) NOT NULL DEFAULT 'Free Item',
  `reward_value` VARCHAR(60) NULL,
  `min_purchase_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `earning_rules` VARCHAR(255) NULL,
  `stamp_cooldown_hours` INT UNSIGNED NOT NULL DEFAULT 12,
  `program_image_url` MEDIUMTEXT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_date` DATE NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_programs_code` (`program_code`),
  KEY `idx_programs_shop_status` (`shop_id`, `status`),
  CONSTRAINT `chk_required_stamps` CHECK (`required_stamps` BETWEEN 2 AND 30),
  CONSTRAINT `chk_min_purchase` CHECK (`min_purchase_amount` >= 0),
  CONSTRAINT `fk_programs_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Wallet Card Designs (1 design per Loyalty Program)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `wallet_card_designs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `program_id` INT UNSIGNED NOT NULL,
  `card_title` VARCHAR(120) NOT NULL,
  `theme_key` VARCHAR(40) NOT NULL DEFAULT 'sunset-gradient',
  `bg_color` VARCHAR(30) NOT NULL DEFAULT '#F75D3E',
  `gradient_end` VARCHAR(30) NOT NULL DEFAULT '#FB923C',
  `use_gradient` TINYINT(1) NOT NULL DEFAULT 1,
  `primary_text_color` VARCHAR(30) NOT NULL DEFAULT '#FFFFFF',
  `secondary_text_color` VARCHAR(40) NOT NULL DEFAULT '#FFF7ED',
  `border_style` ENUM('none', 'solid', 'dashed', 'glow') NOT NULL DEFAULT 'none',
  `corner_radius` ENUM('rounded-xl', 'rounded-2xl', 'rounded-3xl') NOT NULL DEFAULT 'rounded-2xl',
  `font_style` ENUM('modern', 'classic', 'mono') NOT NULL DEFAULT 'modern',
  `stamp_icon` ENUM('coffee', 'star', 'heart', 'award', 'stamp', 'sparkles') NOT NULL DEFAULT 'stamp',
  `stamp_active_color` VARCHAR(30) NOT NULL DEFAULT '#111317',
  `stamp_inactive_color` VARCHAR(40) NOT NULL DEFAULT 'rgba(255,255,255,0.24)',
  `bg_image_url` MEDIUMTEXT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_design_program` (`program_id`),
  CONSTRAINT `fk_design_program`
    FOREIGN KEY (`program_id`) REFERENCES `loyalty_programs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. Customers (Global unique customers across Once More)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `customers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_code` VARCHAR(24) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `mobile` VARCHAR(25) NOT NULL,
  `mobile_digits` VARCHAR(15) NOT NULL,
  `email` VARCHAR(160) NULL,
  `status` ENUM('Active', 'Blocked') NOT NULL DEFAULT 'Active',
  `registration_date` DATE NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_customers_code` (`customer_code`),
  UNIQUE KEY `uq_customers_mobile_digits` (`mobile_digits`),
  KEY `idx_customers_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. Customer Memberships (Customer <-> Shop <-> Loyalty Program)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `customer_memberships` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `membership_code` VARCHAR(24) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `shop_id` INT UNSIGNED NOT NULL,
  `program_id` INT UNSIGNED NOT NULL,
  `enrollment_date` DATE NOT NULL,
  `current_stamps` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `total_visits` INT UNSIGNED NOT NULL DEFAULT 0,
  `last_visit_date` DATE NOT NULL,
  `reward_status` ENUM('In Progress', 'Reward Ready', 'Redeemed') NOT NULL DEFAULT 'In Progress',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_memberships_code` (`membership_code`),
  UNIQUE KEY `uq_customer_program` (`customer_id`, `program_id`),
  KEY `idx_memberships_shop_prog` (`shop_id`, `program_id`),
  CONSTRAINT `fk_mem_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_mem_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_mem_program`
    FOREIGN KEY (`program_id`) REFERENCES `loyalty_programs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. Stamp Requests (Customer visit stamp requests awaiting Shopkeeper approval)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `stamp_requests` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_code` VARCHAR(24) NOT NULL,
  `membership_id` INT UNSIGNED NOT NULL,
  `shop_id` INT UNSIGNED NOT NULL,
  `program_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `stamps_requested` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `bill_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `note` VARCHAR(255) NULL,
  `status` ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
  `requested_at` DATETIME NOT NULL,
  `processed_at` DATETIME NULL,
  `processed_by_owner_id` INT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stamp_req_code` (`request_code`),
  KEY `idx_stamp_req_shop_status` (`shop_id`, `status`),
  CONSTRAINT `chk_stamps_requested` CHECK (`stamps_requested` >= 1),
  CONSTRAINT `fk_sreq_membership`
    FOREIGN KEY (`membership_id`) REFERENCES `customer_memberships` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sreq_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sreq_program`
    FOREIGN KEY (`program_id`) REFERENCES `loyalty_programs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sreq_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sreq_owner`
    FOREIGN KEY (`processed_by_owner_id`) REFERENCES `shop_owners` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. Stamp Transactions (Immutable audit ledger of issued stamps)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `stamp_transactions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `transaction_code` VARCHAR(24) NOT NULL,
  `membership_id` INT UNSIGNED NOT NULL,
  `shop_id` INT UNSIGNED NOT NULL,
  `program_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `stamp_request_id` INT UNSIGNED NULL,
  `stamps_issued` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `note` VARCHAR(255) NULL,
  `issued_by` VARCHAR(120) NOT NULL,
  `issued_date` DATE NOT NULL,
  `issued_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stamp_txn_code` (`transaction_code`),
  KEY `idx_stxn_shop_date` (`shop_id`, `issued_date`),
  KEY `idx_stxn_customer` (`customer_id`),
  CONSTRAINT `chk_stamps_issued` CHECK (`stamps_issued` >= 1),
  CONSTRAINT `fk_stxn_membership`
    FOREIGN KEY (`membership_id`) REFERENCES `customer_memberships` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_stxn_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_stxn_program`
    FOREIGN KEY (`program_id`) REFERENCES `loyalty_programs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_stxn_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_stxn_request`
    FOREIGN KEY (`stamp_request_id`) REFERENCES `stamp_requests` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. Reward Requests (Customer reward claims awaiting Shopkeeper confirmation)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `reward_requests` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_code` VARCHAR(24) NOT NULL,
  `membership_id` INT UNSIGNED NOT NULL,
  `shop_id` INT UNSIGNED NOT NULL,
  `program_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `reward_title` VARCHAR(140) NOT NULL,
  `status` ENUM('Pending', 'Redeemed', 'Rejected') NOT NULL DEFAULT 'Pending',
  `requested_at` DATETIME NOT NULL,
  `processed_at` DATETIME NULL,
  `processed_by_owner_id` INT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_reward_req_code` (`request_code`),
  KEY `idx_reward_req_shop_status` (`shop_id`, `status`),
  CONSTRAINT `fk_rreq_membership`
    FOREIGN KEY (`membership_id`) REFERENCES `customer_memberships` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rreq_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rreq_program`
    FOREIGN KEY (`program_id`) REFERENCES `loyalty_programs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rreq_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rreq_owner`
    FOREIGN KEY (`processed_by_owner_id`) REFERENCES `shop_owners` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. Reward Redemptions (Immutable ledger of completed redemptions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `reward_redemptions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `redemption_code` VARCHAR(24) NOT NULL,
  `membership_id` INT UNSIGNED NOT NULL,
  `shop_id` INT UNSIGNED NOT NULL,
  `program_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `reward_request_id` INT UNSIGNED NULL,
  `reward_name` VARCHAR(140) NOT NULL,
  `reward_type` VARCHAR(60) NOT NULL,
  `stamps_used` TINYINT UNSIGNED NOT NULL,
  `verified_by` VARCHAR(120) NOT NULL,
  `redeemed_date` DATE NOT NULL,
  `redeemed_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_reward_red_code` (`redemption_code`),
  KEY `idx_rred_shop_date` (`shop_id`, `redeemed_date`),
  KEY `idx_rred_customer` (`customer_id`),
  CONSTRAINT `chk_stamps_used` CHECK (`stamps_used` >= 1),
  CONSTRAINT `fk_rred_membership`
    FOREIGN KEY (`membership_id`) REFERENCES `customer_memberships` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rred_shop`
    FOREIGN KEY (`shop_id`) REFERENCES `shops` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rred_program`
    FOREIGN KEY (`program_id`) REFERENCES `loyalty_programs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rred_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rred_request`
    FOREIGN KEY (`reward_request_id`) REFERENCES `reward_requests` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 16. Shop Owner Email OTPs (Login Verification)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `shop_owner_otps` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner_id` INT UNSIGNED NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `otp_hash` VARCHAR(128) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `is_used` TINYINT(1) NOT NULL DEFAULT 0,
  `attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_otp_owner_email` (`owner_id`, `email`, `is_used`),
  CONSTRAINT `fk_otp_owner`
    FOREIGN KEY (`owner_id`) REFERENCES `shop_owners` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
