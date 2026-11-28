-- =====================================================
-- SignTo3D Database Schema
-- AI-Powered Sign Language to 3D Avatar Animator
-- =====================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET AUTOCOMMIT = 0;
START TRANSACTION;
SET time_zone = "+07:00";

-- Create database
CREATE DATABASE IF NOT EXISTS `signto3d` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `signto3d`;

-- =====================================================
-- Table: users
-- =====================================================
CREATE TABLE IF NOT EXISTS `users` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `full_name` VARCHAR(100) DEFAULT NULL,
    `avatar_url` VARCHAR(255) DEFAULT NULL,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_users_email` (`email`),
    INDEX `idx_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: sign_languages
-- =====================================================
CREATE TABLE IF NOT EXISTS `sign_languages` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(20) NOT NULL UNIQUE,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT DEFAULT NULL,
    `region` VARCHAR(100) DEFAULT NULL,
    `is_active` TINYINT(1) NOT NULL DEFAULT 1,
    `word_order_rules` JSON DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_sign_languages_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: animations
-- =====================================================
CREATE TABLE IF NOT EXISTS `animations` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `filename` VARCHAR(255) NOT NULL,
    `filepath` VARCHAR(500) NOT NULL,
    `duration_ms` INT UNSIGNED NOT NULL DEFAULT 1000,
    `description` TEXT DEFAULT NULL,
    `animation_type` ENUM('word', 'phrase', 'letter', 'expression', 'transition') NOT NULL DEFAULT 'word',
    `keyframe_data` JSON DEFAULT NULL,
    `is_procedural` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_animations_type` (`animation_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: sign_dictionary
-- =====================================================
CREATE TABLE IF NOT EXISTS `sign_dictionary` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `sign_language_id` INT UNSIGNED NOT NULL,
    `word` VARCHAR(100) NOT NULL,
    `animation_id` INT UNSIGNED DEFAULT NULL,
    `category` VARCHAR(50) DEFAULT NULL,
    `description` TEXT DEFAULT NULL,
    `hand_shape` VARCHAR(200) DEFAULT NULL,
    `movement_description` TEXT DEFAULT NULL,
    `non_manual_markers` TEXT DEFAULT NULL,
    `is_phrase` TINYINT(1) NOT NULL DEFAULT 0,
    `order_priority` INT NOT NULL DEFAULT 0,
    `synonyms` VARCHAR(255) DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`sign_language_id`) REFERENCES `sign_languages`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`animation_id`) REFERENCES `animations`(`id`) ON DELETE SET NULL,
    INDEX `idx_dict_word` (`word`),
    INDEX `idx_dict_language` (`sign_language_id`),
    INDEX `idx_dict_category` (`category`),
    UNIQUE KEY `uk_dict_word_lang` (`word`, `sign_language_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: translation_history
-- =====================================================
CREATE TABLE IF NOT EXISTS `translation_history` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT UNSIGNED NOT NULL,
    `input_text` TEXT NOT NULL,
    `sign_language_id` INT UNSIGNED NOT NULL,
    `status` ENUM('pending', 'processing', 'completed', 'partial', 'failed') NOT NULL DEFAULT 'pending',
    `total_words` INT UNSIGNED NOT NULL DEFAULT 0,
    `translated_words` INT UNSIGNED NOT NULL DEFAULT 0,
    `processing_time_ms` INT UNSIGNED DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`sign_language_id`) REFERENCES `sign_languages`(`id`) ON DELETE CASCADE,
    INDEX `idx_history_user` (`user_id`),
    INDEX `idx_history_status` (`status`),
    INDEX `idx_history_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: translation_items
-- =====================================================
CREATE TABLE IF NOT EXISTS `translation_items` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `history_id` INT UNSIGNED NOT NULL,
    `word` VARCHAR(100) NOT NULL,
    `sequence_order` INT UNSIGNED NOT NULL,
    `sign_dictionary_id` INT UNSIGNED DEFAULT NULL,
    `animation_id` INT UNSIGNED DEFAULT NULL,
    `status` ENUM('mapped', 'unmapped', 'skipped') NOT NULL DEFAULT 'unmapped',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`history_id`) REFERENCES `translation_history`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`sign_dictionary_id`) REFERENCES `sign_dictionary`(`id`) ON DELETE SET NULL,
    FOREIGN KEY (`animation_id`) REFERENCES `animations`(`id`) ON DELETE SET NULL,
    INDEX `idx_items_history` (`history_id`),
    INDEX `idx_items_order` (`sequence_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- SEED DATA
-- =====================================================

-- Sign Languages
INSERT INTO `sign_languages` (`code`, `name`, `description`, `region`, `is_active`, `word_order_rules`) VALUES
('BISINDO', 'Bahasa Isyarat Indonesia', 'Bahasa isyarat alami yang digunakan oleh komunitas Tuli di Indonesia. BISINDO berkembang secara alami dalam komunitas dan memiliki tata bahasa sendiri yang berbeda dari bahasa Indonesia lisan.', 'Indonesia', 1, '{"order": "topic-comment", "notes": "BISINDO menggunakan urutan topik-komentar, bukan subjek-predikat-objek seperti bahasa Indonesia."}'),
('SIBI', 'Sistem Isyarat Bahasa Indonesia', 'Sistem isyarat yang dikembangkan berdasarkan struktur bahasa Indonesia lisan. SIBI mengikuti tata bahasa bahasa Indonesia dan sering digunakan dalam pendidikan formal.', 'Indonesia', 0, '{"order": "SVO", "notes": "SIBI mengikuti urutan Subjek-Verba-Objek sesuai bahasa Indonesia lisan."}');

-- Animations (procedural keyframe data for BISINDO dataset with NMM & Head/Mouth reached)
INSERT INTO `animations` (`id`, `filename`, `filepath`, `duration_ms`, `description`, `animation_type`, `is_procedural`, `keyframe_data`) VALUES
(1, 'halo.json', 'animations/halo.json', 1300, 'Lambaian tangan di samping dahi/pelipis lalu membuka ramah ke depan.', 'word', 1, 
'{"keyframes":[{"t":0,"rArm":{"sx":0.1,"sy":0.1,"sz":-0.25,"ex":-0.35,"ey":0.2},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0},"face":{"eyebrows":0,"smile":0.5}},{"t":0.25,"rArm":{"sx":-1.35,"sy":0.42,"sz":-0.42,"ex":-2.25,"ey":0.28},"rHand":{"shape":"open","ry":0.35},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":-0.05,"ry":0.05},"face":{"eyebrows":0.4,"smile":0.85}},{"t":0.5,"rArm":{"sx":-1.05,"sy":0.25,"sz":-0.65,"ex":-1.55,"ey":0.2},"rHand":{"shape":"open","ry":-0.25},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":-0.04},"face":{"eyebrows":0.5,"smile":0.95}},{"t":0.75,"rArm":{"sx":-1.05,"sy":0.25,"sz":-0.65,"ex":-1.55,"ey":0.2},"rHand":{"shape":"open","ry":0.3},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0.04},"face":{"eyebrows":0.5,"smile":0.95}},{"t":1,"rArm":{"sx":0.1,"sy":0.1,"sz":-0.25,"ex":-0.35,"ey":0.2},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0},"face":{"eyebrows":0,"smile":0.5}}]}'),

(2, 'terima_kasih.json', 'animations/terima_kasih.json', 1600, 'Letakkan telapak tangan dominan menyentuh dagu, kemudian gerakkan tangan tersebut ke arah depan dan bawah menuju lawan bicara sambil mengangguk tulus.', 'phrase', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0.1,"sy":0.1,"sz":-0.25,"ex":-0.35,"ey":0.2},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0},"face":{"eyebrows":0,"smile":0.5}},{"t":0.32,"rArm":{"sx":-0.52,"sy":0.35,"sz":0.9,"ex":-2.2,"ey":0.5,"ez":0.35},"rHand":{"shape":"flat","ry":-0.15,"rx":0.15,"rz":0.1},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":-0.04,"ry":0},"face":{"eyebrows":0.35,"smile":0.85}},{"t":0.68,"rArm":{"sx":-0.45,"sy":0.15,"sz":0.45,"ex":-0.85,"ey":0.2,"ez":0.15},"rHand":{"shape":"flat","ry":0,"rx":0.25,"rz":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.15,"ry":0},"face":{"eyebrows":0.45,"smile":0.95}},{"t":0.82,"rArm":{"sx":-0.45,"sy":0.15,"sz":0.45,"ex":-0.85,"ey":0.2,"ez":0.15},"rHand":{"shape":"flat","ry":0,"rx":0.25,"rz":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.15,"ry":0},"face":{"eyebrows":0.45,"smile":0.95}},{"t":1,"rArm":{"sx":0.1,"sy":0.1,"sz":-0.25,"ex":-0.35,"ey":0.2},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0},"face":{"eyebrows":0,"smile":0.5}}]}'),

(3, 'maaf.json', 'animations/maaf.json', 1300, 'Gerakan tangan di depan dada memutar perlahan.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"fist","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.3,"sy":0.5,"sz":-0.6,"ex":-1.6},"rHand":{"shape":"fist","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.15,"ry":0}},{"t":0.55,"rArm":{"sx":-0.4,"sy":0.6,"sz":-0.5,"ex":-1.5},"rHand":{"shape":"fist","ry":0.4},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.12,"ry":0}},{"t":0.75,"rArm":{"sx":-0.2,"sy":0.5,"sz":-0.7,"ex":-1.7},"rHand":{"shape":"fist","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.1,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(4, 'tolong.json', 'animations/tolong.json', 1200, 'Gerakan meminta bantuan dengan tangan terbuka.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"flat","ry":0},"head":{"rx":0,"ry":0}},{"t":0.35,"rArm":{"sx":-0.4,"sy":0.4,"sz":-0.7,"ex":-1.4},"rHand":{"shape":"flat","ry":0.2},"lArm":{"sx":-0.4,"sy":-0.4,"sz":0.7,"ex":-1.4},"lHand":{"shape":"flat","ry":-0.2},"head":{"rx":-0.15,"ry":0}},{"t":0.7,"rArm":{"sx":-0.5,"sy":0.4,"sz":-0.6,"ex":-1.2},"rHand":{"shape":"open","ry":0.3},"lArm":{"sx":-0.5,"sy":-0.4,"sz":0.6,"ex":-1.2},"lHand":{"shape":"open","ry":-0.3},"head":{"rx":-0.2,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}}]}'),

(5, 'selamat_pagi.json', 'animations/selamat_pagi.json', 1800, 'Isyarat SELAMAT + PAGI.', 'phrase', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}},{"t":0.25,"rArm":{"sx":-0.3,"sy":0.5,"sz":-0.8,"ex":-1.2},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":-0.3,"sy":-0.5,"sz":0.8,"ex":-1.2},"lHand":{"shape":"flat","ry":0},"head":{"rx":-0.05,"ry":0}},{"t":0.5,"rArm":{"sx":-0.5,"sy":0.2,"sz":-1.2,"ex":-0.6},"rHand":{"shape":"open","ry":0.2},"lArm":{"sx":-0.5,"sy":-0.2,"sz":1.2,"ex":-0.6},"lHand":{"shape":"open","ry":-0.2},"head":{"rx":0,"ry":0}},{"t":0.75,"rArm":{"sx":-1.0,"sy":0.3,"sz":-1.4,"ex":-0.2},"rHand":{"shape":"spread","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.08,"ry":0.05}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(6, 'saya.json', 'animations/saya.json', 900, 'Menunjuk dada sendiri.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.4,"rArm":{"sx":-0.2,"sy":0.6,"sz":-0.6,"ex":-1.5},"rHand":{"shape":"point","ry":0.5},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.1,"ry":0}},{"t":0.7,"rArm":{"sx":-0.2,"sy":0.6,"sz":-0.6,"ex":-1.5},"rHand":{"shape":"point","ry":0.5},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.1,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(7, 'kamu.json', 'animations/kamu.json', 900, 'Menunjuk lawan bicara.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.35,"rArm":{"sx":-0.5,"sy":0.2,"sz":-1.0,"ex":-0.7},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0.05,"ry":0}},{"t":0.7,"rArm":{"sx":-0.5,"sy":0.2,"sz":-1.0,"ex":-0.5},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0.05,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(8, 'siapa.json', 'animations/siapa.json', 1200, 'Isyarat tanya, alis dinaikkan/dikerutkan.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.5,"sy":0.3,"sz":-1.0,"ex":-0.9},"rHand":{"shape":"point","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0.1,"ry":0.1}},{"t":0.55,"rArm":{"sx":-0.5,"sy":0.3,"sz":-1.0,"ex":-0.9},"rHand":{"shape":"point","ry":-0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0.1,"ry":-0.05}},{"t":0.75,"rArm":{"sx":-0.5,"sy":0.3,"sz":-1.0,"ex":-0.9},"rHand":{"shape":"point","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0.1,"ry":0.05}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(9, 'apa.json', 'animations/apa.json', 1100, 'Kedua telapak tangan terbuka menghadap atas.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}},{"t":0.35,"rArm":{"sx":-0.4,"sy":0.3,"sz":-0.9,"ex":-1.1},"rHand":{"shape":"open","ry":0.3},"lArm":{"sx":-0.4,"sy":-0.3,"sz":0.9,"ex":-1.1},"lHand":{"shape":"open","ry":-0.3},"head":{"rx":0.08,"ry":0}},{"t":0.7,"rArm":{"sx":-0.4,"sy":0.4,"sz":-1.1,"ex":-1.0},"rHand":{"shape":"open","ry":0.4},"lArm":{"sx":-0.4,"sy":-0.4,"sz":1.1,"ex":-1.0},"lHand":{"shape":"open","ry":-0.4},"head":{"rx":0.1,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}}]}'),

(10, 'di_mana.json', 'animations/di_mana.json', 1300, 'Gerakan mencari dengan tangan.', 'phrase', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.4,"sy":0.5,"sz":-1.0,"ex":-1.0},"rHand":{"shape":"flat","ry":-0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0.2}},{"t":0.65,"rArm":{"sx":-0.4,"sy":-0.1,"sz":-0.8,"ex":-1.0},"rHand":{"shape":"flat","ry":0.4},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":-0.2}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(11, 'kapan.json', 'animations/kapan.json', 1200, 'Isyarat tanya waktu.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"flat","ry":0},"head":{"rx":0,"ry":0}},{"t":0.35,"rArm":{"sx":-0.3,"sy":0.5,"sz":-0.8,"ex":-1.4},"rHand":{"shape":"point","ry":0.3},"lArm":{"sx":-0.2,"sy":-0.3,"sz":0.8,"ex":-1.2},"lHand":{"shape":"flat","ry":-0.2},"head":{"rx":-0.05,"ry":0.1}},{"t":0.65,"rArm":{"sx":-0.3,"sy":0.5,"sz":-0.8,"ex":-1.3},"rHand":{"shape":"point","ry":0.3},"lArm":{"sx":-0.2,"sy":-0.3,"sz":0.8,"ex":-1.2},"lHand":{"shape":"flat","ry":-0.2},"head":{"rx":0.05,"ry":-0.05}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}}]}'),

(12, 'ibu.json', 'animations/ibu.json', 1200, 'Sentuhan jari di pipi atau dagu melambangkan kelembutan seorang ibu.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.35,"rArm":{"sx":-0.7,"sy":0.5,"sz":-0.6,"ex":-1.8},"rHand":{"shape":"open","ry":0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.05,"ry":0.05}},{"t":0.7,"rArm":{"sx":-0.7,"sy":0.5,"sz":-0.6,"ex":-1.8},"rHand":{"shape":"open","ry":0.4},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.05,"ry":0.08}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(13, 'ayah.json', 'animations/ayah.json', 1200, 'Isyarat bentuk kumis di atas bibir bergerak ke samping.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"pinch","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.8,"sy":0.4,"sz":-0.5,"ex":-1.9},"rHand":{"shape":"pinch","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.65,"rArm":{"sx":-0.8,"sy":0.2,"sz":-0.9,"ex":-1.7},"rHand":{"shape":"pinch","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(14, 'kakak.json', 'animations/kakak.json', 1100, 'Telapak tangan mendatar digerakkan ke atas tanda orang yang lebih tinggi/tua.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.4,"sy":0.3,"sz":-1.0,"ex":-1.0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.65,"rArm":{"sx":-0.9,"sy":0.3,"sz":-1.1,"ex":-0.6},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0.08,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(15, 'adik.json', 'animations/adik.json', 1100, 'Telapak tangan mendatar digerakkan ke bawah tanda lebih muda/kecil.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.5,"sy":0.3,"sz":-1.0,"ex":-0.8},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.65,"rArm":{"sx":-0.1,"sy":0.3,"sz":-0.9,"ex":-1.1},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.1,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(16, 'teman.json', 'animations/teman.json', 1300, 'Kedua jari telunjuk saling mengait bergandengan di depan dada.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"point","ry":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.3,"sy":0.4,"sz":-0.8,"ex":-1.4},"rHand":{"shape":"point","ry":0.3},"lArm":{"sx":-0.3,"sy":-0.4,"sz":0.8,"ex":-1.4},"lHand":{"shape":"point","ry":-0.3},"head":{"rx":-0.05,"ry":0}},{"t":0.65,"rArm":{"sx":-0.35,"sy":0.5,"sz":-0.6,"ex":-1.5},"rHand":{"shape":"point","ry":0.5},"lArm":{"sx":-0.35,"sy":-0.5,"sz":0.6,"ex":-1.5},"lHand":{"shape":"point","ry":-0.5},"head":{"rx":-0.08,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}}]}'),

(17, 'makan.json', 'animations/makan.json', 1800, 'Tangan bentuk menjepit (PINCH) di depan mulut menyuap 2 kali secara ritmis sambil mulut mengunyah nikmat.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0.1,"sy":0.1,"sz":-0.25,"ex":-0.35},"rHand":{"shape":"pinch","ry":0,"rx":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0},"face":{"mouthOpen":0,"smile":0.45}},{"t":0.2,"rArm":{"sx":-0.55,"sy":0.35,"sz":0.88,"ex":-2.25,"ey":0.48,"ez":0.32},"rHand":{"shape":"pinch","ry":-0.15,"rx":0.2,"rz":0.1},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.02,"ry":0},"face":{"mouth":"open","mouthOpen":0.55,"smile":0.4}},{"t":0.34,"rArm":{"sx":-0.45,"sy":0.25,"sz":0.65,"ex":-1.85,"ey":0.35,"ez":0.2},"rHand":{"shape":"pinch","ry":-0.1,"rx":0.15,"rz":0.05},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.04,"ry":0},"face":{"mouthOpen":0.05,"smile":0.55}},{"t":0.46,"rArm":{"sx":-0.46,"sy":0.26,"sz":0.68,"ex":-1.9,"ey":0.36,"ez":0.22},"rHand":{"shape":"pinch","ry":-0.12,"rx":0.16,"rz":0.06},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.01,"ry":0},"face":{"mouthOpen":0.35,"smile":0.5}},{"t":0.58,"rArm":{"sx":-0.48,"sy":0.28,"sz":0.72,"ex":-1.95,"ey":0.38,"ez":0.24},"rHand":{"shape":"pinch","ry":-0.13,"rx":0.17,"rz":0.07},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.03,"ry":0},"face":{"mouthOpen":0.05,"smile":0.6}},{"t":0.7,"rArm":{"sx":-0.55,"sy":0.35,"sz":0.88,"ex":-2.25,"ey":0.48,"ez":0.32},"rHand":{"shape":"pinch","ry":-0.15,"rx":0.2,"rz":0.1},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.02,"ry":0},"face":{"mouth":"open","mouthOpen":0.55,"smile":0.4}},{"t":0.82,"rArm":{"sx":-0.4,"sy":0.2,"sz":0.5,"ex":-1.5,"ey":0.3,"ez":0.15},"rHand":{"shape":"pinch","ry":0,"rx":0.1,"rz":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.04,"ry":0},"face":{"mouthOpen":0.08,"smile":0.65}},{"t":0.9,"rArm":{"sx":-0.2,"sy":0.15,"sz":0.3,"ex":-0.9,"ey":0.25,"ez":0.1},"rHand":{"shape":"open","ry":0,"rx":0,"rz":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0.01,"ry":0},"face":{"mouthOpen":0.25,"smile":0.7}},{"t":1,"rArm":{"sx":0.1,"sy":0.1,"sz":-0.25,"ex":-0.35},"rHand":{"shape":"open","ry":0,"rx":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0},"face":{"mouthOpen":0,"smile":0.55,"eyebrows":0}}]}'),

(18, 'minum.json', 'animations/minum.json', 1400, 'Tangan bentuk CUP (memegang gelas) tepat ke depan mulut, kepala sedikit mendongak ke belakang.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0.1,"sy":0.1,"sz":-0.25,"ex":-0.35},"rHand":{"shape":"cup","ry":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0},"face":{"mouthOpen":0,"smile":0.4}},{"t":0.35,"rArm":{"sx":-0.55,"sy":0.35,"sz":0.88,"ex":-2.2,"ey":0.48,"ez":0.32},"rHand":{"shape":"cup","ry":-0.15,"rx":0.2,"rz":0.1},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":-0.14,"ry":0},"face":{"mouth":"o","mouthOpen":0.3,"smile":0.2}},{"t":0.7,"rArm":{"sx":-0.55,"sy":0.35,"sz":0.88,"ex":-2.25,"ey":0.52,"ez":0.35},"rHand":{"shape":"cup","ry":-0.15,"rx":0.35,"rz":0.1},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":-0.22,"ry":0},"face":{"mouth":"o","mouthOpen":0.3,"smile":0.2}},{"t":1,"rArm":{"sx":0.1,"sy":0.1,"sz":-0.25,"ex":-0.35},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":0.25,"ex":-0.35},"head":{"rx":0,"ry":0},"face":{"eyebrows":0,"smile":0.5}}]}'),

(19, 'tidur.json', 'animations/tidur.json', 1300, 'Telapak tangan di pipi, kepala miring santai.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.35,"rArm":{"sx":-0.6,"sy":0.6,"sz":-0.5,"ex":-1.8},"rHand":{"shape":"flat","ry":0.4},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.1,"ry":-0.2}},{"t":0.7,"rArm":{"sx":-0.6,"sy":0.6,"sz":-0.5,"ex":-1.8},"rHand":{"shape":"flat","ry":0.4},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.15,"ry":-0.25}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(20, 'mandi.json', 'animations/mandi.json', 1300, 'Tangan menggosok badan bergantian.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"flat","ry":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.2,"sy":0.5,"sz":-0.7,"ex":-1.6},"rHand":{"shape":"flat","ry":0.2},"lArm":{"sx":-0.1,"sy":-0.4,"sz":0.8,"ex":-1.4},"lHand":{"shape":"flat","ry":-0.2},"head":{"rx":-0.05,"ry":0}},{"t":0.6,"rArm":{"sx":-0.1,"sy":0.4,"sz":-0.8,"ex":-1.4},"rHand":{"shape":"flat","ry":0.2},"lArm":{"sx":-0.2,"sy":-0.5,"sz":0.7,"ex":-1.6},"lHand":{"shape":"flat","ry":-0.2},"head":{"rx":-0.05,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}}]}'),

(21, 'belajar.json', 'animations/belajar.json', 1300, 'Gerakan mengambil ilmu ke kepala.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.4,"sy":0.3,"sz":-0.9,"ex":-1.1},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.05,"ry":0}},{"t":0.65,"rArm":{"sx":-0.8,"sy":0.4,"sz":-0.6,"ex":-1.9},"rHand":{"shape":"pinch","ry":0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.05,"ry":0.05}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(22, 'kerja.json', 'animations/kerja.json', 1300, 'Gerakan kedua tangan bergantian.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"fist","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"fist","ry":0},"head":{"rx":0,"ry":0}},{"t":0.25,"rArm":{"sx":-0.4,"sy":0.3,"sz":-0.8,"ex":-1.2},"rHand":{"shape":"fist","ry":0},"lArm":{"sx":-0.2,"sy":-0.3,"sz":0.9,"ex":-1.0},"lHand":{"shape":"fist","ry":0},"head":{"rx":-0.05,"ry":0}},{"t":0.55,"rArm":{"sx":-0.2,"sy":0.3,"sz":-0.9,"ex":-1.0},"rHand":{"shape":"fist","ry":0},"lArm":{"sx":-0.4,"sy":-0.3,"sz":0.8,"ex":-1.2},"lHand":{"shape":"fist","ry":0},"head":{"rx":-0.05,"ry":0}},{"t":0.8,"rArm":{"sx":-0.4,"sy":0.3,"sz":-0.8,"ex":-1.2},"rHand":{"shape":"fist","ry":0},"lArm":{"sx":-0.2,"sy":-0.3,"sz":0.9,"ex":-1.0},"lHand":{"shape":"fist","ry":0},"head":{"rx":-0.05,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}}]}'),

(23, 'pergi.json', 'animations/pergi.json', 1100, 'Tangan bergerak menjauh.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.2,"sy":0.4,"sz":-0.8,"ex":-1.3},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.7,"rArm":{"sx":-0.7,"sy":0.2,"sz":-1.0,"ex":-0.3},"rHand":{"shape":"flat","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0.1}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(24, 'pulang.json', 'animations/pulang.json', 1200, 'Tangan bergerak mendekat ke badan.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.6,"sy":0.2,"sz":-1.0,"ex":-0.4},"rHand":{"shape":"flat","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.7,"rArm":{"sx":-0.2,"sy":0.5,"sz":-0.7,"ex":-1.5},"rHand":{"shape":"flat","ry":0.5},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.05,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(25, 'senang.json', 'animations/senang.json', 1200, 'Telapak tangan memutar lembut di depan dada.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.3,"sy":0.5,"sz":-0.6,"ex":-1.4},"rHand":{"shape":"flat","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.1,"ry":0}},{"t":0.7,"rArm":{"sx":-0.4,"sy":0.5,"sz":-0.7,"ex":-1.2},"rHand":{"shape":"flat","ry":0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0.05,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(26, 'sedih.json', 'animations/sedih.json', 1300, 'Jari mengusap pipi ke bawah melambangkan air mata.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.8,"sy":0.4,"sz":-0.6,"ex":-1.8},"rHand":{"shape":"point","ry":0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.15,"ry":0.05}},{"t":0.7,"rArm":{"sx":-0.5,"sy":0.4,"sz":-0.6,"ex":-1.7},"rHand":{"shape":"point","ry":0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.2,"ry":0.05}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(27, 'lapar.json', 'animations/lapar.json', 1200, 'Telapak tangan mengusap perut.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"flat","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":0.1,"sy":0.5,"sz":-0.7,"ex":-1.6},"rHand":{"shape":"flat","ry":0.4},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.1,"ry":0}},{"t":0.7,"rArm":{"sx":0.1,"sy":0.6,"sz":-0.6,"ex":-1.7},"rHand":{"shape":"flat","ry":0.5},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.12,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(28, 'capek.json', 'animations/capek.json', 1300, 'Kedua tangan turun lemas / mengusap dahi lelah.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}},{"t":0.3,"rArm":{"sx":-0.6,"sy":0.3,"sz":-0.9,"ex":-1.0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":-0.6,"sy":-0.3,"sz":0.9,"ex":-1.0},"lHand":{"shape":"open","ry":0},"head":{"rx":-0.1,"ry":0}},{"t":0.7,"rArm":{"sx":0.1,"sy":0.1,"sz":-1.1,"ex":-0.3},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0.1,"sy":-0.1,"sz":1.1,"ex":-0.3},"lHand":{"shape":"open","ry":0},"head":{"rx":-0.2,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"lHand":{"shape":"open","ry":0},"head":{"rx":0,"ry":0}}]}'),

(29, 'paham.json', 'animations/paham.json', 1200, 'Jari telunjuk mengetuk pelipis tanda mengerti.', 'word', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.35,"rArm":{"sx":-0.9,"sy":0.4,"sz":-0.7,"ex":-1.9},"rHand":{"shape":"point","ry":0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.05,"ry":0.05}},{"t":0.65,"rArm":{"sx":-0.5,"sy":0.3,"sz":-0.9,"ex":-1.0},"rHand":{"shape":"open","ry":0.2},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":-0.15,"ry":0}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}'),

(30, 'tidak_paham.json', 'animations/tidak_paham.json', 1400, 'Isyarat paham lalu tangan mengibas ke samping sambil menggeleng.', 'phrase', 1,
'{"keyframes":[{"t":0,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"point","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.25,"rArm":{"sx":-0.9,"sy":0.4,"sz":-0.7,"ex":-1.9},"rHand":{"shape":"point","ry":0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}},{"t":0.55,"rArm":{"sx":-0.5,"sy":0.2,"sz":-1.3,"ex":-0.6},"rHand":{"shape":"open","ry":-0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":-0.15}},{"t":0.8,"rArm":{"sx":-0.5,"sy":0.2,"sz":-1.3,"ex":-0.6},"rHand":{"shape":"open","ry":0.3},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0.15}},{"t":1,"rArm":{"sx":0,"sy":0,"sz":-1.2,"ex":0},"rHand":{"shape":"open","ry":0},"lArm":{"sx":0,"sy":0,"sz":1.2,"ex":0},"head":{"rx":0,"ry":0}}]}');

-- Sign Dictionary entries (BISINDO - 30 kosakata terstandarisasi)
INSERT INTO `sign_dictionary` (`id`, `sign_language_id`, `word`, `animation_id`, `category`, `description`, `hand_shape`, `movement_description`, `non_manual_markers`, `is_phrase`, `order_priority`, `synonyms`) VALUES
-- 1. Salam dan sopan santun
(1, 1, 'halo', 1, 'salam', 'Lambaian tangan atau sentuhan ringan di dahi lalu ke depan', 'Telapak terbuka', 'Lambaian tangan atau dahi ke depan', 'Senyum, kontak mata', 0, 10, 'hai,hei'),
(2, 1, 'terima kasih', 2, 'salam', 'Letakkan telapak tangan dominan menyentuh dagu, kemudian gerakkan tangan tersebut ke arah depan dan bawah menuju lawan bicara', 'Telapak rata', 'Dagu ke depan-bawah lawan bicara', 'Senyum tulus, anggukan santun', 1, 15, 'makasih,terimakasih'),
(3, 1, 'maaf', 3, 'salam', 'Gerakan tangan di depan dada memutar perlahan', 'Kepalan tangan / telapak rata', 'Gerakan melingkar di depan dada', 'Ekspresi menyesal, sopan', 0, 10, 'ampun,permisi'),
(4, 1, 'tolong', 4, 'salam', 'Gerakan meminta bantuan dengan tangan terbuka', 'Kedua telapak terbuka', 'Kedua tangan menengadah memohon', 'Ekspresi meminta bantuan', 0, 10, 'bantu,mohon'),
(5, 1, 'selamat pagi', 5, 'salam', 'Isyarat SELAMAT + PAGI', 'Kedua telapak terbuka lalu satu tangan terbit', 'Tangan terbuka di dada lalu tangan kanan naik', 'Ekspresi cerah, senyum', 1, 15, 'pagi'),

-- 2. Kata ganti dan pertanyaan
(6, 1, 'saya', 6, 'kata_ganti', 'Menunjuk dada sendiri', 'Jari telunjuk', 'Menunjuk ke dada sendiri', 'Netral', 0, 10, 'aku,kami'),
(7, 1, 'kamu', 7, 'kata_ganti', 'Menunjuk lawan bicara', 'Jari telunjuk', 'Menunjuk ke arah lawan bicara', 'Kontak mata', 0, 10, 'anda,engkau,kalian'),
(8, 1, 'siapa', 8, 'kata_ganti', 'Isyarat tanya, alis dinaikkan/dikerutkan', 'Jari telunjuk bergetar', 'Tangan diangkat dengan getaran bertanya', 'Alis dinaikkan/dikerutkan', 0, 10, NULL),
(9, 1, 'apa', 9, 'kata_ganti', 'Kedua telapak tangan terbuka menghadap atas', 'Kedua telapak terbuka', 'Kedua tangan diayunkan kecil ke samping', 'Alis terangkat, ekspresi bertanya', 0, 10, 'apakah'),
(10, 1, 'di mana', 10, 'kata_ganti', 'Gerakan mencari dengan tangan', 'Telapak tangan terbuka membolak-balik', 'Gerakan mencari kiri-kanan dengan tangan', 'Ekspresi mencari/bertanya', 1, 15, 'dimana,mana'),
(11, 1, 'kapan', 11, 'kata_ganti', 'Isyarat tanya waktu', 'Jari telunjuk dan telapak mendatar', 'Jari bergerak menanyakan waktu', 'Alis dikerutkan, ekspresi tanya', 0, 10, 'bilamana'),

-- 3. Keluarga
(12, 1, 'ibu', 12, 'keluarga', 'Sentuhan jari di pipi atau dagu melambangkan kelembutan seorang ibu', 'Jari terbuka / telunjuk sentuh pipi', 'Sentuhan lembut di pipi/dagu', 'Senyum hangat', 0, 10, 'mama,bunda,umi'),
(13, 1, 'ayah', 13, 'keluarga', 'Isyarat bentuk kumis di atas bibir bergerak ke samping', 'Ibu jari dan telunjuk membentuk kumis', 'Tangan mengusap area atas bibir ke samping', 'Netral', 0, 10, 'bapak,papa,abi'),
(14, 1, 'kakak', 14, 'keluarga', 'Telapak tangan mendatar digerakkan ke atas tanda orang yang lebih tinggi/tua', 'Telapak mendatar menghadap bawah', 'Tangan diangkat naik ke atas', 'Netral', 0, 10, 'abang,mas,mbak'),
(15, 1, 'adik', 15, 'keluarga', 'Telapak tangan mendatar digerakkan ke bawah tanda lebih muda/kecil', 'Telapak mendatar menghadap bawah', 'Tangan diturunkan ke bawah', 'Netral', 0, 10, NULL),
(16, 1, 'teman', 16, 'keluarga', 'Kedua jari telunjuk saling mengait / bergandengan di depan dada', 'Kedua jari telunjuk mengait', 'Kedua tangan dipertemukan saling mengait', 'Senyum ramah', 0, 10, 'kawan,sahabat'),

-- 4. Kegiatan sehari-hari
(17, 1, 'makan', 17, 'kegiatan', 'Tangan bentuk menjepit di depan mulut menyuap 2 kali sambil mengunyah', 'Jari menguncup (pinch)', 'Tangan bergerak tepat di depan mulut menyuap 2 kali sambil mengunyah', 'Senyum nikmat', 0, 10, 'santap'),
(18, 1, 'minum', 18, 'kegiatan', 'Tangan seperti memegang gelas tepat di depan mulut', 'Genggaman bentuk gelas (C-shape)', 'Tangan bergerak tepat di depan mulut memiringkan gelas', 'Kepala sedikit mendongak', 0, 10, NULL),
(19, 1, 'tidur', 19, 'kegiatan', 'Telapak tangan di pipi, kepala miring santai', 'Telapak mendatar di pipi', 'Kepala dimiringkan menempel pada telapak tangan', 'Mata menyipit/santai', 0, 10, 'istirahat,lelap'),
(20, 1, 'mandi', 20, 'kegiatan', 'Tangan menggosok badan bergantian', 'Kedua telapak terbuka atau mengepal', 'Kedua tangan menggosok dada/lengan bergantian', 'Netral', 0, 10, NULL),
(21, 1, 'belajar', 21, 'kegiatan', 'Gerakan mengambil ilmu ke kepala', 'Telapak tangan menguncup ke dahi/pelipis', 'Tangan dari depan bergerak menguncup ke dahi', 'Ekspresi fokus', 0, 10, 'studi'),
(22, 1, 'kerja', 22, 'kegiatan', 'Gerakan kedua tangan bergantian', 'Kedua tangan mengepal', 'Kedua tangan bergerak mengetuk bergantian', 'Fokus dan tegas', 0, 10, 'bekerja'),
(23, 1, 'pergi', 23, 'kegiatan', 'Tangan bergerak menjauh', 'Telapak tangan mendatar', 'Tangan didorong menjauh dari tubuh', 'Arah pandang mengikuti tangan', 0, 10, 'berangkat'),
(24, 1, 'pulang', 24, 'kegiatan', 'Tangan bergerak mendekat ke badan', 'Telapak tangan menghadap badan', 'Tangan ditarik dari depan mendekati dada', 'Ekspresi lega / netral', 0, 10, 'kembali'),

-- 5. Perasaan dan keadaan
(25, 1, 'senang', 25, 'perasaan', 'Telapak tangan melingkar lembut di depan dada sambil tersenyum', 'Telapak tangan terbuka di dada', 'Gerakan melingkar lembut di depan dada', 'Senyum lebar, bahagia', 0, 10, 'bahagia,gembira,suka'),
(26, 1, 'sedih', 26, 'perasaan', 'Jari telunjuk mengusap pipi ke bawah melambangkan air mata', 'Jari telunjuk di pipi', 'Jari ditarik perlahan turun dari mata ke pipi', 'Wajah murung', 0, 10, 'duka,murung'),
(27, 1, 'lapar', 27, 'perasaan', 'Telapak tangan mengusap perut berputar', 'Telapak mendatar di perut', 'Gerakan memutar di bagian perut', 'Ekspresi lemas menahan lapar', 0, 10, NULL),
(28, 1, 'capek', 28, 'perasaan', 'Kedua tangan turun lemas / mengusap dahi lelah', 'Kedua tangan terbuka lemas', 'Tangan diangkat lalu jatuh lemas ke bawah', 'Menghela napas, lelah', 0, 10, 'lelah,letih'),
(29, 1, 'paham', 29, 'perasaan', 'Jari telunjuk mengetuk pelipis tanda mengerti', 'Jari telunjuk menyentuh pelipis', 'Mengetuk pelipis lalu membuka tangan ke depan', 'Anggukan kepala mantap', 0, 10, 'mengerti,tahu,jelas'),
(30, 1, 'tidak paham', 30, 'perasaan', 'Isyarat paham lalu tangan mengibas ke samping sambil menggeleng', 'Telapak tangan mengibas ke samping', 'Tangan dari pelipis mengibas ke luar / depan', 'Gelengan kepala, bingung', 1, 15, 'tidak mengerti,bingung');

-- Demo user (password: demo123)
INSERT INTO `users` (`username`, `email`, `password_hash`, `full_name`) VALUES
('demo', 'demo@signto3d.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Demo User');

COMMIT;
