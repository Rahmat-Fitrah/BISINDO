<?php
/**
 * SignTo3D — Configuration File
 * 
 * Konfigurasi database dan pengaturan aplikasi.
 * Sesuaikan nilai-nilai di bawah ini dengan pengaturan XAMPP Anda.
 */

// =====================================================
// Database Configuration
// =====================================================
define('DB_HOST', 'localhost');
define('DB_NAME', 'signto3d');
define('DB_USER', 'root');
define('DB_PASS', '');           // Default XAMPP: kosong
define('DB_CHARSET', 'utf8mb4');

// =====================================================
// Application Configuration
// =====================================================
define('APP_NAME', 'SignTo3D');
define('APP_VERSION', '1.0.0');
define('APP_URL', 'http://localhost/signto3d');

// =====================================================
// Security Configuration
// =====================================================
define('SESSION_LIFETIME', 3600);        // 1 jam
define('PASSWORD_COST', 12);             // bcrypt cost
define('CSRF_TOKEN_NAME', 'csrf_token');

// =====================================================
// Path Configuration
// =====================================================
define('BASE_PATH', dirname(__DIR__));
define('API_PATH', __DIR__);
define('MODELS_PATH', BASE_PATH . '/models');
define('ANIMATIONS_PATH', MODELS_PATH . '/animations');

// =====================================================
// CORS Headers (untuk development)
// =====================================================
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// =====================================================
// Error Reporting (nonaktifkan di production)
// =====================================================
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
