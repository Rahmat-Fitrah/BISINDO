<?php
/**
 * SignTo3D — Authentication API
 * 
 * Endpoints:
 * POST ?action=login     - Login
 * POST ?action=register  - Registrasi
 * GET  ?action=check     - Cek status login
 * POST ?action=logout    - Logout
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/../includes/session.php';
require_once __DIR__ . '/../includes/helpers.php';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'login':
        handleLogin();
        break;
    case 'register':
        handleRegister();
        break;
    case 'check':
        handleCheck();
        break;
    case 'logout':
        handleLogout();
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Action tidak valid.'], 400);
}

function handleLogin() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(['success' => false, 'message' => 'Method tidak diizinkan.'], 405);
    }
    
    $input = getJsonInput();
    $username = sanitizeInput($input['username'] ?? '');
    $password = $input['password'] ?? '';

    if (empty($username) || empty($password)) {
        jsonResponse(['success' => false, 'message' => 'Username dan password wajib diisi.'], 400);
    }

    try {
        $db = getDB();
        $stmt = $db->prepare("SELECT * FROM users WHERE (username = :login OR email = :login) AND is_active = 1");
        $stmt->execute(['login' => $username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            jsonResponse(['success' => false, 'message' => 'Username atau password salah.'], 401);
        }

        setUserSession($user);

        jsonResponse([
            'success' => true,
            'message' => 'Login berhasil!',
            'user' => [
                'id'        => $user['id'],
                'username'  => $user['username'],
                'email'     => $user['email'],
                'full_name' => $user['full_name'],
            ]
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleRegister() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(['success' => false, 'message' => 'Method tidak diizinkan.'], 405);
    }
    
    $input = getJsonInput();
    $username  = sanitizeInput($input['username'] ?? '');
    $email     = sanitizeInput($input['email'] ?? '');
    $password  = $input['password'] ?? '';
    $fullName  = sanitizeInput($input['full_name'] ?? '');

    // Validasi
    $errors = [];
    if (empty($username) || strlen($username) < 3) {
        $errors[] = 'Username minimal 3 karakter.';
    }
    if (!preg_match('/^[a-zA-Z0-9_]+$/', $username)) {
        $errors[] = 'Username hanya boleh huruf, angka, dan underscore.';
    }
    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'Email tidak valid.';
    }
    if (empty($password) || strlen($password) < 6) {
        $errors[] = 'Password minimal 6 karakter.';
    }
    if (empty($fullName)) {
        $errors[] = 'Nama lengkap wajib diisi.';
    }

    if (!empty($errors)) {
        jsonResponse(['success' => false, 'message' => implode(' ', $errors), 'errors' => $errors], 400);
    }

    try {
        $db = getDB();
        
        // Cek duplikat username
        $stmt = $db->prepare("SELECT id FROM users WHERE username = :username");
        $stmt->execute(['username' => $username]);
        if ($stmt->fetch()) {
            jsonResponse(['success' => false, 'message' => 'Username sudah digunakan.'], 409);
        }

        // Cek duplikat email
        $stmt = $db->prepare("SELECT id FROM users WHERE email = :email");
        $stmt->execute(['email' => $email]);
        if ($stmt->fetch()) {
            jsonResponse(['success' => false, 'message' => 'Email sudah terdaftar.'], 409);
        }

        // Hash password
        $passwordHash = password_hash($password, PASSWORD_BCRYPT, ['cost' => PASSWORD_COST]);

        // Simpan user
        $stmt = $db->prepare("INSERT INTO users (username, email, password_hash, full_name) VALUES (:username, :email, :password_hash, :full_name)");
        $stmt->execute([
            'username'      => $username,
            'email'         => $email,
            'password_hash' => $passwordHash,
            'full_name'     => $fullName,
        ]);

        $userId = $db->lastInsertId();

        // Auto login setelah registrasi
        setUserSession([
            'id'        => $userId,
            'username'  => $username,
            'email'     => $email,
            'full_name' => $fullName,
        ]);

        jsonResponse([
            'success' => true,
            'message' => 'Registrasi berhasil! Anda sudah login.',
            'user' => [
                'id'        => $userId,
                'username'  => $username,
                'email'     => $email,
                'full_name' => $fullName,
            ]
        ], 201);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleCheck() {
    checkSessionTimeout();
    if (isLoggedIn()) {
        jsonResponse([
            'success' => true,
            'logged_in' => true,
            'user' => getCurrentUser()
        ]);
    } else {
        jsonResponse([
            'success' => true,
            'logged_in' => false,
            'user' => null
        ]);
    }
}

function handleLogout() {
    destroySession();
    jsonResponse([
        'success' => true,
        'message' => 'Berhasil logout.'
    ]);
}
