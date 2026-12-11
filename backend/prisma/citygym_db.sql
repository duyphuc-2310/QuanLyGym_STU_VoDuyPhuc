-- =========================================================
-- CITYGYM STU - MySQL Database Schema (Importable to phpMyAdmin)
-- =========================================================

CREATE DATABASE IF NOT EXISTS `citygym_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `citygym_db`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `body_metrics`;
DROP TABLE IF EXISTS `class_enrollments`;
DROP TABLE IF EXISTS `group_classes`;
DROP TABLE IF EXISTS `pt_bookings`;
DROP TABLE IF EXISTS `check_ins`;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `membership_freezes`;
DROP TABLE IF EXISTS `memberships`;
DROP TABLE IF EXISTS `packages`;
DROP TABLE IF EXISTS `trial_bookings`;
DROP TABLE IF EXISTS `leads`;
DROP TABLE IF EXISTS `pt_profiles`;
DROP TABLE IF EXISTS `member_profiles`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(120) NULL,
  `phone` VARCHAR(15) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(100) NOT NULL,
  `avatar_url` VARCHAR(255) NULL,
  `role` ENUM('ADMIN', 'STAFF', 'PT', 'MEMBER') NOT NULL DEFAULT 'MEMBER',
  `status` ENUM('ACTIVE', 'BLOCKED', 'PENDING') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `member_profiles` (
  `user_id` INT NOT NULL,
  `gender` VARCHAR(10) NULL,
  `dob` DATE NULL,
  `address` VARCHAR(255) NULL,
  `emergency_contact` VARCHAR(50) NULL,
  `qr_secret` VARCHAR(64) NOT NULL,
  `notes` TEXT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_member_profiles_qr_secret` (`qr_secret`),
  CONSTRAINT `fk_member_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pt_profiles` (
  `user_id` INT NOT NULL,
  `specialty` VARCHAR(150) NOT NULL,
  `bio` TEXT NULL,
  `experience_years` INT NOT NULL DEFAULT 1,
  `cert_names` VARCHAR(255) NULL,
  `base_salary` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `commission_rate` DECIMAL(4,2) NOT NULL DEFAULT 0.20,
  `rating_avg` DECIMAL(3,2) NOT NULL DEFAULT 5.00,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_pt_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `leads` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(15) NOT NULL,
  `email` VARCHAR(120) NULL,
  `interest_service` VARCHAR(50) NOT NULL DEFAULT 'gym',
  `goal` VARCHAR(100) NULL,
  `initial_bmi` DECIMAL(4,1) NULL,
  `initial_tdee` INT NULL,
  `source` VARCHAR(50) NOT NULL DEFAULT 'LANDING_PAGE',
  `status` ENUM('NEW', 'CONTACTED', 'TRIAL_BOOKED', 'TRIAL_CHECKED_IN', 'CONVERTED', 'LOST') NOT NULL DEFAULT 'NEW',
  `assigned_staff_id` INT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_leads_phone` (`phone`),
  CONSTRAINT `fk_leads_staff` FOREIGN KEY (`assigned_staff_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `trial_bookings` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `lead_id` INT NOT NULL,
  `ticket_code` VARCHAR(30) NOT NULL,
  `scheduled_date` DATE NOT NULL,
  `time_slot` VARCHAR(30) NOT NULL DEFAULT 'evening',
  `status` VARCHAR(20) NOT NULL DEFAULT 'VALID',
  `checked_in_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_trial_bookings_ticket_code` (`ticket_code`),
  CONSTRAINT `fk_trial_bookings_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `packages` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `package_type` ENUM('TIME_BASED', 'PT_SESSION', 'COMBO') NOT NULL DEFAULT 'TIME_BASED',
  `duration_days` INT NOT NULL DEFAULT 30,
  `pt_sessions` INT NOT NULL DEFAULT 0,
  `price` DECIMAL(12,2) NOT NULL,
  `max_freeze_days` INT NOT NULL DEFAULT 0,
  `description` TEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_packages_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `memberships` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `contract_code` VARCHAR(50) NOT NULL,
  `member_id` INT NOT NULL,
  `package_id` INT NOT NULL,
  `assigned_pt_id` INT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `remaining_sessions` INT NOT NULL DEFAULT 0,
  `status` ENUM('ACTIVE', 'FROZEN', 'EXPIRED', 'TRANSFERRED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  `total_amount` DECIMAL(12,2) NOT NULL,
  `paid_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `created_by` INT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_memberships_contract_code` (`contract_code`),
  KEY `idx_memberships_member_id` (`member_id`),
  KEY `idx_memberships_status` (`status`),
  CONSTRAINT `fk_memberships_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_memberships_package` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`),
  CONSTRAINT `fk_memberships_pt` FOREIGN KEY (`assigned_pt_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_memberships_staff` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `membership_freezes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `membership_id` INT NOT NULL,
  `freeze_start` DATE NOT NULL,
  `freeze_end` DATE NOT NULL,
  `actual_unfreeze_date` DATE NULL,
  `days_count` INT NOT NULL DEFAULT 0,
  `reason` VARCHAR(255) NULL,
  `approved_by` INT NOT NULL,
  `status` ENUM('ACTIVE', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_freezes_membership` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_freezes_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `payments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `membership_id` INT NOT NULL,
  `payment_code` VARCHAR(50) NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `payment_method` ENUM('CASH', 'VIETQR', 'BANK_TRANSFER', 'VNPAY_SANDBOX') NOT NULL DEFAULT 'CASH',
  `gateway_trans_id` VARCHAR(100) NULL,
  `status` ENUM('PENDING', 'PAID', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
  `paid_at` DATETIME NULL,
  `note` VARCHAR(255) NULL,
  `processed_by` INT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_payment_code` (`payment_code`),
  CONSTRAINT `fk_payments_membership` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_processor` FOREIGN KEY (`processed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `check_ins` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `member_id` INT NULL,
  `membership_id` INT NULL,
  `trial_booking_id` INT NULL,
  `check_type` ENUM('MEMBER', 'TRIAL_GUEST') NOT NULL DEFAULT 'MEMBER',
  `checkin_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status` ENUM('SUCCESS', 'DENIED') NOT NULL DEFAULT 'SUCCESS',
  `deny_reason` VARCHAR(255) NULL,
  `staff_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_check_ins_time` (`checkin_time`),
  CONSTRAINT `fk_checkins_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_checkins_membership` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`id`),
  CONSTRAINT `fk_checkins_trial` FOREIGN KEY (`trial_booking_id`) REFERENCES `trial_bookings` (`id`),
  CONSTRAINT `fk_checkins_staff` FOREIGN KEY (`staff_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pt_bookings` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `membership_id` INT NOT NULL,
  `member_id` INT NOT NULL,
  `pt_id` INT NOT NULL,
  `booking_date` DATE NOT NULL,
  `start_time` VARCHAR(10) NOT NULL,
  `end_time` VARCHAR(10) NOT NULL,
  `status` ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED_ON_TIME', 'CANCELLED_LATE', 'NO_SHOW') NOT NULL DEFAULT 'SCHEDULED',
  `pt_note` TEXT NULL,
  `completed_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pt_bookings_slot` (`pt_id`, `booking_date`, `start_time`),
  CONSTRAINT `fk_pt_bookings_membership` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_bookings_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_pt_bookings_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `group_classes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `class_name` VARCHAR(100) NOT NULL,
  `pt_id` INT NOT NULL,
  `room_name` VARCHAR(50) NOT NULL DEFAULT 'Studio 1',
  `class_date` DATE NOT NULL,
  `start_time` VARCHAR(10) NOT NULL,
  `end_time` VARCHAR(10) NOT NULL,
  `max_capacity` INT NOT NULL DEFAULT 25,
  `enrolled_count` INT NOT NULL DEFAULT 0,
  `status` VARCHAR(20) NOT NULL DEFAULT 'OPEN',
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_group_classes_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `class_enrollments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `class_id` INT NOT NULL,
  `membership_id` INT NOT NULL,
  `member_id` INT NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED',
  `enrolled_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_class_enrollments` (`class_id`, `member_id`),
  CONSTRAINT `fk_enrollments_class` FOREIGN KEY (`class_id`) REFERENCES `group_classes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_enrollments_membership` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_enrollments_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `body_metrics` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `member_id` INT NOT NULL,
  `pt_id` INT NULL,
  `weight` DECIMAL(5,2) NOT NULL,
  `height` DECIMAL(5,2) NOT NULL,
  `body_fat_pct` DECIMAL(4,1) NULL,
  `muscle_mass_kg` DECIMAL(5,2) NULL,
  `bmi` DECIMAL(4,1) NOT NULL,
  `bmr` INT NOT NULL,
  `tdee` INT NOT NULL,
  `recommendations` TEXT NULL,
  `measured_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_body_metrics_member_date` (`member_id`, `measured_at`),
  CONSTRAINT `fk_body_metrics_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_body_metrics_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `notifications` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `content` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
