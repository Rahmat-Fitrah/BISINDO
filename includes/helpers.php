<?php
/**
 * SignTo3D — Helper Functions
 */

/**
 * Kirim response JSON
 */
function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Validasi input teks
 */
function sanitizeInput($input) {
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

/**
 * Ambil input JSON dari request body
 */
function getJsonInput() {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        return $_POST;
    }
    return $data ?: [];
}

/**
 * Pecah teks menjadi kata-kata dan bersihkan tanda baca
 */
function tokenizeText($text) {
    // Lowercase
    $text = mb_strtolower(trim($text), 'UTF-8');
    // Hapus tanda baca kecuali apostrof
    $text = preg_replace('/[^\p{L}\p{N}\s\']/u', ' ', $text);
    // Pecah jadi array kata
    $words = preg_split('/\s+/', $text, -1, PREG_SPLIT_NO_EMPTY);
    return $words;
}

/**
 * Format tanggal ke bahasa Indonesia
 */
function formatDateId($datetime) {
    $months = [
        1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
        5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
        9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember'
    ];
    $dt = new DateTime($datetime);
    $day = $dt->format('j');
    $month = $months[(int)$dt->format('n')];
    $year = $dt->format('Y');
    $time = $dt->format('H:i');
    return "$day $month $year, $time";
}

/**
 * Cek rate limiting sederhana
 */
function checkRateLimit($key, $maxRequests = 30, $windowSeconds = 60) {
    if (!isset($_SESSION['rate_limit'])) {
        $_SESSION['rate_limit'] = [];
    }
    $now = time();
    $windowKey = $key . '_' . floor($now / $windowSeconds);
    
    if (!isset($_SESSION['rate_limit'][$windowKey])) {
        $_SESSION['rate_limit'][$windowKey] = 0;
        // Bersihkan window lama
        foreach ($_SESSION['rate_limit'] as $k => $v) {
            if (strpos($k, $key) === 0 && $k !== $windowKey) {
                unset($_SESSION['rate_limit'][$k]);
            }
        }
    }
    
    $_SESSION['rate_limit'][$windowKey]++;
    return $_SESSION['rate_limit'][$windowKey] <= $maxRequests;
}
