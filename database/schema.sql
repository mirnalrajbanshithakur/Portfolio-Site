-- Mirnal Chaudhary Portfolio Database Schema (MySQL / MariaDB)
-- Import this file into MySQL/phpMyAdmin when using DB_DRIVER = 'mysql' in api/config.php.

CREATE DATABASE IF NOT EXISTS `mirnal_portfolio`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `mirnal_portfolio`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_code` VARCHAR(32) NOT NULL,
  `full_name` VARCHAR(100) NOT NULL,
  `username` VARCHAR(60) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'editor') NOT NULL DEFAULT 'editor',
  `status` ENUM('Active', 'Disabled') NOT NULL DEFAULT 'Active',
  `last_login_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_code` (`user_code`),
  UNIQUE KEY `uniq_users_username` (`username`),
  UNIQUE KEY `uniq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `project_records` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `record_code` VARCHAR(32) NOT NULL,
  `category` VARCHAR(50) NOT NULL DEFAULT 'detection',
  `type_label` VARCHAR(80) NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `description` TEXT NOT NULL,
  `tags` TEXT NOT NULL,
  `project_url` VARCHAR(255) NULL DEFAULT NULL,
  `status` ENUM('Active', 'Draft', 'Archived') NOT NULL DEFAULT 'Active',
  `created_by` INT UNSIGNED NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_projects_code` (`record_code`),
  KEY `idx_projects_status_cat` (`status`, `category`),
  CONSTRAINT `fk_projects_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `record_code` VARCHAR(32) NOT NULL,
  `sender_name` VARCHAR(100) NOT NULL,
  `sender_email` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('Pending', 'Reviewed', 'Archived') NOT NULL DEFAULT 'Pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_messages_code` (`record_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `activity_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NULL DEFAULT NULL,
  `actor_name` VARCHAR(100) NOT NULL,
  `action` VARCHAR(200) NOT NULL,
  `target_table` VARCHAR(60) NOT NULL,
  `target_code` VARCHAR(40) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_activity_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `app_meta` (
  `meta_key` VARCHAR(64) NOT NULL,
  `meta_value` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`meta_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial portfolio projects once
INSERT IGNORE INTO `project_records`
  (`record_code`, `category`, `type_label`, `title`, `description`, `tags`, `project_url`, `status`)
VALUES
  ('PRJ-1001', 'detection', 'Detection · Lab', 'Home SOC Lab',
   'A virtual network with a SIEM collecting logs from Windows and Linux hosts, with alert rules written for brute-force logins and suspicious PowerShell.',
   '["SIEM","Sysmon","Alert rules"]', 'Projects/Home%20SOC%20Lab/index.html', 'Active'),
  ('PRJ-1002', 'testing', 'Testing · Web', 'Web App Vulnerability Assessment',
   'A structured test of a deliberately vulnerable web app against the OWASP Top 10, ending in a ranked report with fixes a developer can act on.',
   '["OWASP","Burp Suite","Reporting"]', 'Projects/Web%20App%20Vulnerability%20Assessment/index.html', 'Active'),
  ('PRJ-1003', 'awareness', 'Awareness · People', 'Phishing Awareness Campaign',
   'A safe simulated phishing exercise with a short training session afterwards, so staff learn the warning signs from a harmless example.',
   '["Social engineering","Training"]', 'Projects/Phishing%20Awareness%20Campaign/index.html', 'Active'),
  ('PRJ-1004', 'defence', 'Defence · Network', 'Network Hardening Audit',
   'A review of firewall rules, open ports and default settings on a small office network, with a checklist to keep it secure over time.',
   '["Nmap","Firewall","CIS controls"]', 'Projects/Network%20Hardening%20Audit/index.html', 'Active'),
  ('PRJ-1005', 'design', 'Design · Interactive Web', 'Energie',
   'An interactive clean-energy concept site combining a rooftop solar estimator with 3D solar, wind and battery scenes.',
   '["WebGL2","Interactive 3D","Solar estimator"]', 'Projects/Energie/index.html', 'Active');

INSERT IGNORE INTO `app_meta` (`meta_key`, `meta_value`) VALUES ('projects_seeded', '1');
