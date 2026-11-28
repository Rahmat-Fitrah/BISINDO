<?php
/**
 * SignTo3D — Session Management
 * 
 * Pengelolaan session PHP dengan pengamanan.
 */

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 3600,
        'path'     => '/',
        'domain'   => '',
        'secure'   => false,    // Set true jika menggunakan HTTPS
        'httponly'  => true,
        'samesite'  => 'Lax',
    ]);
    session_start();
}

/**
 * Cek apakah user sudah login
 */
function isLoggedIn() {
    return isset($_SESSION['user_id']) && !empty($_SESSION['user_id']);
}

/**
 * Dapatkan ID user yang sedang login
 */
function getCurrentUserId() {
    return $_SESSION['user_id'] ?? null;
}

/**
 * Dapatkan data user yang sedang login
 */
function getCurrentUser() {
    if (!isLoggedIn()) return null;
    return [
        'id'        => $_SESSION['user_id'],
        'username'  => $_SESSION['username'] ?? '',
        'email'     => $_SESSION['email'] ?? '',
        'full_name' => $_SESSION['full_name'] ?? '',
    ];
}

/**
 * Set session setelah login berhasil
 */
function setUserSession($user) {
    session_regenerate_id(true);
    $_SESSION['user_id']    = $user['id'];
    $_SESSION['username']   = $user['username'];
    $_SESSION['email']      = $user['email'];
    $_SESSION['full_name']  = $user['full_name'];
    $_SESSION['login_time'] = time();
}

/**
 * Hapus session (logout)
 */
function destroySession() {
    $_SESSION = [];
    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000,
            $params["path"], $params["domain"],
            $params["secure"], $params["httponly"]
        );
    }
    session_destroy();
}

/**
 * Cek session timeout
 */
function checkSessionTimeout() {
    if (isLoggedIn() && isset($_SESSION['login_time'])) {
        if (time() - $_SESSION['login_time'] > 3600) {
            destroySession();
            return false;
        }
        // Refresh timeout
        $_SESSION['login_time'] = time();
    }
    return true;
}

/**
 * Wajibkan login — untuk halaman yang butuh autentikasi
 */
function requireLogin() {
    checkSessionTimeout();
    if (!isLoggedIn()) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'message' => 'Silakan login terlebih dahulu.'
        ]);
        exit;
    }
}
