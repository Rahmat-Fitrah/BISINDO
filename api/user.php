<?php
/**
 * SignTo3D — User API
 * 
 * Endpoints (memerlukan login):
 * GET  ?action=profile           - Profil user
 * POST ?action=update            - Update profil
 * POST ?action=change_password   - Ganti password
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/../includes/session.php';
require_once __DIR__ . '/../includes/helpers.php';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'profile':
        requireLogin();
        handleProfile();
        break;
    case 'update':
        requireLogin();
        handleUpdate();
        break;
    case 'change_password':
        requireLogin();
        handleChangePassword();
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Action tidak valid.'], 400);
}

function handleProfile() {
    $userId = getCurrentUserId();
    try {
        $db = getDB();
        $stmt = $db->prepare("SELECT id, username, email, full_name, created_at FROM users WHERE id = :id");
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch();

        // Stats
        $stmt = $db->prepare("SELECT COUNT(*) as total_translations, SUM(translated_words) as total_words FROM translation_history WHERE user_id = :id");
        $stmt->execute(['id' => $userId]);
        $stats = $stmt->fetch();

        jsonResponse([
            'success' => true,
            'user' => $user,
            'stats' => [
                'total_translations' => (int)($stats['total_translations'] ?? 0),
                'total_words_translated' => (int)($stats['total_words'] ?? 0),
            ]
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleUpdate() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(['success' => false, 'message' => 'Method tidak diizinkan.'], 405);
    }

    $userId = getCurrentUserId();
    $input = getJsonInput();
    $fullName = sanitizeInput($input['full_name'] ?? '');
    $email = sanitizeInput($input['email'] ?? '');

    if (empty($fullName)) {
        jsonResponse(['success' => false, 'message' => 'Nama lengkap wajib diisi.'], 400);
    }
    if (!empty($email) && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['success' => false, 'message' => 'Email tidak valid.'], 400);
    }

    try {
        $db = getDB();
        
        // Cek email unik
        if (!empty($email)) {
            $stmt = $db->prepare("SELECT id FROM users WHERE email = :email AND id != :id");
            $stmt->execute(['email' => $email, 'id' => $userId]);
            if ($stmt->fetch()) {
                jsonResponse(['success' => false, 'message' => 'Email sudah digunakan akun lain.'], 409);
            }
        }

        $stmt = $db->prepare("UPDATE users SET full_name = :name, email = :email WHERE id = :id");
        $stmt->execute(['name' => $fullName, 'email' => $email, 'id' => $userId]);

        $_SESSION['full_name'] = $fullName;
        $_SESSION['email'] = $email;

        jsonResponse(['success' => true, 'message' => 'Profil berhasil diperbarui.']);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleChangePassword() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(['success' => false, 'message' => 'Method tidak diizinkan.'], 405);
    }

    $userId = getCurrentUserId();
    $input = getJsonInput();
    $currentPassword = $input['current_password'] ?? '';
    $newPassword = $input['new_password'] ?? '';

    if (empty($currentPassword) || empty($newPassword)) {
        jsonResponse(['success' => false, 'message' => 'Password lama dan baru wajib diisi.'], 400);
    }
    if (strlen($newPassword) < 6) {
        jsonResponse(['success' => false, 'message' => 'Password baru minimal 6 karakter.'], 400);
    }

    try {
        $db = getDB();
        $stmt = $db->prepare("SELECT password_hash FROM users WHERE id = :id");
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch();

        if (!password_verify($currentPassword, $user['password_hash'])) {
            jsonResponse(['success' => false, 'message' => 'Password lama salah.'], 401);
        }

        $newHash = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => PASSWORD_COST]);
        $stmt = $db->prepare("UPDATE users SET password_hash = :hash WHERE id = :id");
        $stmt->execute(['hash' => $newHash, 'id' => $userId]);

        jsonResponse(['success' => true, 'message' => 'Password berhasil diubah.']);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}
