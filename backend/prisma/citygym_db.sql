-- =========================================================
-- CITYGYM STU Hoan_Chinh-v3 - MySQL 8.0 Database Schema (21 Core Tables, 3NF)
-- Importable directly into phpMyAdmin / MySQL Workbench
-- =========================================================

CREATE DATABASE IF NOT EXISTS `citygym_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `citygym_db`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `pt_payrolls`;
DROP TABLE IF EXISTS `pt_reviews`;
DROP TABLE IF EXISTS `pt_schedules`;
DROP TABLE IF EXISTS `workout_plan_items`;
DROP TABLE IF EXISTS `workout_plans`;
DROP TABLE IF EXISTS `exercises`;
DROP TABLE IF EXISTS `nutrition_logs`;
DROP TABLE IF EXISTS `food_items`;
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

-- 1. USERS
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

-- 2. MEMBER_PROFILES
CREATE TABLE `member_profiles` (
  `user_id` INT NOT NULL,
  `gender` VARCHAR(10) NULL,
  `date_of_birth` DATE NULL,
  `address` VARCHAR(255) NULL,
  `emergency_contact` VARCHAR(100) NULL,
  `qr_secret` VARCHAR(100) NOT NULL,
  `fitness_goal` ENUM('LOSE_FAT', 'GAIN_MUSCLE', 'MAINTAIN') NOT NULL DEFAULT 'MAINTAIN',
  `notes` TEXT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_member_profiles_qr_secret` (`qr_secret`),
  CONSTRAINT `fk_member_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. PT_PROFILES
CREATE TABLE `pt_profiles` (
  `user_id` INT NOT NULL,
  `specialty` VARCHAR(150) NOT NULL,
  `bio` TEXT NULL,
  `experience_years` INT NOT NULL DEFAULT 1,
  `cert_names` VARCHAR(255) NULL,
  `base_salary` DECIMAL(12,2) NOT NULL DEFAULT 6000000.00,
  `commission_rate` DECIMAL(12,2) NOT NULL DEFAULT 150000.00,
  `rating_avg` DECIMAL(3,2) NOT NULL DEFAULT 5.00,
  `total_reviews` INT NOT NULL DEFAULT 0,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_pt_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. LEADS
CREATE TABLE `leads` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(15) NOT NULL,
  `email` VARCHAR(120) NULL,
  `interest_service` VARCHAR(120) NOT NULL DEFAULT 'gym',
  `goal` VARCHAR(100) NULL,
  `initial_bmi` DECIMAL(5,2) NULL,
  `initial_tdee` INT NULL,
  `source` VARCHAR(50) NOT NULL DEFAULT 'LANDING_PAGE',
  `status` ENUM('NEW', 'CONTACTED', 'TRIAL_BOOKED', 'TRIAL_CHECKED_IN', 'CONVERTED', 'LOST') NOT NULL DEFAULT 'NEW',
  `assigned_staff_id` INT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_leads_phone` (`phone`),
  CONSTRAINT `fk_leads_staff` FOREIGN KEY (`assigned_staff_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. TRIAL_BOOKINGS
CREATE TABLE `trial_bookings` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `lead_id` INT NOT NULL,
  `ticket_code` VARCHAR(30) NOT NULL,
  `scheduled_date` DATE NOT NULL,
  `time_slot` VARCHAR(30) NOT NULL DEFAULT 'evening',
  `status` VARCHAR(30) NOT NULL DEFAULT 'ISSUED',
  `checked_in_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_trial_bookings_ticket_code` (`ticket_code`),
  CONSTRAINT `fk_trial_bookings_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. PACKAGES
CREATE TABLE `packages` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `package_type` ENUM('TIME_BASED', 'PT_SESSION', 'COMBO') NOT NULL DEFAULT 'TIME_BASED',
  `duration_days` INT NOT NULL DEFAULT 30,
  `pt_sessions` INT NOT NULL DEFAULT 0,
  `price` DECIMAL(12,2) NOT NULL,
  `max_freeze_days` INT NOT NULL DEFAULT 0,
  `has_ai_nutrition` TINYINT(1) NOT NULL DEFAULT 0,
  `description` TEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_packages_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. MEMBERSHIPS
CREATE TABLE `memberships` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `contract_code` VARCHAR(50) NOT NULL,
  `member_id` INT NOT NULL,
  `package_id` INT NOT NULL,
  `assigned_pt_id` INT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `remaining_sessions` INT NOT NULL DEFAULT 0,
  `status` ENUM('ACTIVE', 'FROZEN', 'EXPIRED', 'TRANSFERRED', 'ARCHIVED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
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

-- 8. MEMBERSHIP_FREEZES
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

-- 9. PAYMENTS
CREATE TABLE `payments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `membership_id` INT NOT NULL,
  `payment_code` VARCHAR(50) NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `payment_method` ENUM('CASH', 'VIETQR', 'BANK_TRANSFER', 'VNPAY_SANDBOX') NOT NULL DEFAULT 'VIETQR',
  `gateway_trans_id` VARCHAR(100) NULL,
  `status` ENUM('PENDING', 'PAID', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
  `paid_at` DATETIME NULL,
  `note` VARCHAR(255) NULL,
  `processed_by` INT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_payment_code` (`payment_code`),
  CONSTRAINT `fk_payments_membership` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_processor` FOREIGN KEY (`processed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. CHECK_INS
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

-- 11. PT_BOOKINGS
CREATE TABLE `pt_bookings` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `membership_id` INT NOT NULL,
  `member_id` INT NOT NULL,
  `pt_id` INT NOT NULL,
  `booking_date` DATE NOT NULL,
  `start_time` VARCHAR(10) NOT NULL,
  `end_time` VARCHAR(10) NOT NULL,
  `status` ENUM('PENDING_CONFIRM', 'CONFIRMED', 'SCHEDULED', 'COMPLETED', 'CANCELLED_ON_TIME', 'CANCELLED_LATE', 'NO_SHOW') NOT NULL DEFAULT 'PENDING_CONFIRM',
  `pt_note` TEXT NULL,
  `completed_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pt_bookings_slot` (`pt_id`, `booking_date`, `start_time`),
  CONSTRAINT `fk_pt_bookings_membership` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_bookings_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_pt_bookings_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. GROUP_CLASSES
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
  `status` VARCHAR(30) NOT NULL DEFAULT 'OPEN',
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

-- 13. BODY_METRICS
CREATE TABLE `body_metrics` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `member_id` INT NOT NULL,
  `pt_id` INT NULL,
  `weight` DECIMAL(5,2) NOT NULL,
  `height` DECIMAL(5,2) NOT NULL,
  `body_fat_pct` DECIMAL(5,2) NULL,
  `muscle_mass_kg` DECIMAL(5,2) NULL,
  `bmi` DECIMAL(5,2) NOT NULL,
  `bmr` INT NOT NULL,
  `tdee` INT NOT NULL,
  `recommendations` TEXT NULL,
  `measured_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_body_metrics_member_date` (`member_id`, `measured_at`),
  CONSTRAINT `fk_body_metrics_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_body_metrics_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. FOOD_ITEMS (Kho thực phẩm & món ăn chuẩn - Viện Dinh dưỡng QG & USDA)
CREATE TABLE `food_items` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `serving_unit` VARCHAR(50) NOT NULL DEFAULT '100g',
  `calories` DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  `protein_g` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `carbs_g` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `fat_g` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `meal_tag` VARCHAR(60) NULL,
  `source` VARCHAR(80) NOT NULL DEFAULT 'VDD_VN',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `idx_food_items_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. NUTRITION_LOGS (Nhật ký dinh dưỡng AI Camera Gemini Vision & Kho chuẩn)
CREATE TABLE `nutrition_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `member_id` INT NOT NULL,
  `food_item_id` INT NULL,
  `meal_type` ENUM('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK') NOT NULL DEFAULT 'LUNCH',
  `food_name` VARCHAR(150) NOT NULL,
  `detected_ingredients` TEXT NULL,
  `image_url` VARCHAR(255) NULL,
  `calories` DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  `protein_g` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `carbs_g` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `fat_g` DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  `ai_feedback` TEXT NULL,
  `reviewed_by_pt_id` INT NULL,
  `pt_feedback` TEXT NULL,
  `reviewed_at` DATETIME NULL,
  `source_type` ENUM('AI_CAMERA', 'MANUAL_DB') NOT NULL DEFAULT 'AI_CAMERA',
  `logged_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_nutrition_logs_member_date` (`member_id`, `logged_at`),
  CONSTRAINT `fk_nutrition_logs_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_nutrition_logs_pt` FOREIGN KEY (`reviewed_by_pt_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_nutrition_logs_food` FOREIGN KEY (`food_item_id`) REFERENCES `food_items` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. EXERCISES (Kho bài tập chuẩn từ Free Exercise DB GitHub & Nội bộ)
CREATE TABLE `exercises` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `external_id` VARCHAR(100) NULL,
  `name` VARCHAR(150) NOT NULL,
  `muscle_group` ENUM('CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE_CARDIO') NOT NULL DEFAULT 'CHEST',
  `equipment` VARCHAR(80) NULL,
  `difficulty` ENUM('BEGINNER', 'INTERMEDIATE', 'ADVANCED') NOT NULL DEFAULT 'BEGINNER',
  `instructions` TEXT NULL,
  `image_url` VARCHAR(255) NULL,
  `video_url` VARCHAR(255) NULL,
  `created_by` INT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_exercises_external_id` (`external_id`),
  KEY `idx_exercises_muscle_group` (`muscle_group`),
  CONSTRAINT `fk_exercises_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. WORKOUT_PLANS (Giáo án luyện tập cá nhân hóa do PT giao)
CREATE TABLE `workout_plans` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `member_id` INT NOT NULL,
  `pt_id` INT NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `goal` VARCHAR(100) NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NULL,
  `status` ENUM('ACTIVE', 'COMPLETED', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
  `notes` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_workout_plans_member_status` (`member_id`, `status`),
  KEY `idx_workout_plans_pt` (`pt_id`),
  CONSTRAINT `fk_workout_plans_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_workout_plans_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. WORKOUT_PLAN_ITEMS (Chi tiết bài tập theo ngày & thông số cá nhân hóa)
CREATE TABLE `workout_plan_items` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `plan_id` INT NOT NULL,
  `exercise_id` INT NOT NULL,
  `day_of_week` TINYINT NOT NULL DEFAULT 2,
  `order_index` INT NOT NULL DEFAULT 1,
  `sets` INT NOT NULL DEFAULT 3,
  `reps` VARCHAR(30) NOT NULL DEFAULT '10-12',
  `target_weight_kg` DECIMAL(5,2) NULL,
  `rest_seconds` INT NOT NULL DEFAULT 60,
  `pt_instruction` VARCHAR(255) NULL,
  `is_completed` TINYINT(1) NOT NULL DEFAULT 0,
  `completed_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  KEY `idx_workout_plan_items_day` (`plan_id`, `day_of_week`),
  CONSTRAINT `fk_workout_items_plan` FOREIGN KEY (`plan_id`) REFERENCES `workout_plans` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_workout_items_exercise` FOREIGN KEY (`exercise_id`) REFERENCES `exercises` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. PT_SCHEDULES (Ca làm việc tuần, Báo bận & Đơn xin nghỉ phép PT - UC-13)
CREATE TABLE `pt_schedules` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `pt_id` INT NOT NULL,
  `schedule_type` ENUM('WORK_SHIFT', 'BUSY_BLOCK', 'LEAVE_REQUEST') NOT NULL DEFAULT 'WORK_SHIFT',
  `day_of_week` TINYINT NULL,
  `specific_date` DATE NULL,
  `start_time` VARCHAR(10) NOT NULL,
  `end_time` VARCHAR(10) NOT NULL,
  `reason` VARCHAR(255) NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `approved_by` INT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pt_schedules_pt_type_status` (`pt_id`, `schedule_type`, `status`),
  KEY `idx_pt_schedules_pt_date` (`pt_id`, `specific_date`),
  CONSTRAINT `fk_pt_schedules_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_schedules_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. PT_REVIEWS (Đánh giá chất lượng PT 1-5 sao sau buổi tập COMPLETED - UC-14)
CREATE TABLE `pt_reviews` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `booking_id` INT NOT NULL,
  `member_id` INT NOT NULL,
  `pt_id` INT NOT NULL,
  `rating` TINYINT NOT NULL DEFAULT 5 CHECK (`rating` BETWEEN 1 AND 5),
  `comment` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pt_reviews_booking_id` (`booking_id`),
  KEY `idx_pt_reviews_pt_created` (`pt_id`, `created_at`),
  CONSTRAINT `fk_pt_reviews_booking` FOREIGN KEY (`booking_id`) REFERENCES `pt_bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_reviews_member` FOREIGN KEY (`member_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_reviews_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. PT_PAYROLLS (Tổng hợp công dạy, Hoa hồng & Chốt bảng lương tháng PT - UC-15)
CREATE TABLE `pt_payrolls` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `pt_id` INT NOT NULL,
  `month_year` VARCHAR(7) NOT NULL,
  `completed_sessions` INT NOT NULL DEFAULT 0,
  `base_salary` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `commission_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `bonus_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `deduction_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_pay` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('DRAFT', 'APPROVED', 'PAID') NOT NULL DEFAULT 'DRAFT',
  `approved_by` INT NULL,
  `paid_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pt_payrolls_pt_month` (`pt_id`, `month_year`),
  KEY `idx_pt_payrolls_month_status` (`month_year`, `status`),
  CONSTRAINT `fk_pt_payrolls_pt` FOREIGN KEY (`pt_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_payrolls_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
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
