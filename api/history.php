<?php
/**
 * SignTo3D — History API
 * 
 * Endpoints (memerlukan login):
 * GET    ?action=list              - Daftar riwayat user
 * GET    ?action=get&id=X          - Detail riwayat
 * DELETE ?action=delete&id=X       - Hapus riwayat
 * DELETE ?action=clear             - Hapus semua riwayat
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/../includes/session.php';
require_once __DIR__ . '/../includes/helpers.php';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'list':
        requireLogin();
        handleList();
        break;
    case 'get':
        requireLogin();
        handleGet();
        break;
    case 'delete':
        requireLogin();
        handleDelete();
        break;
    case 'clear':
        requireLogin();
        handleClear();
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Action tidak valid.'], 400);
}

function handleList() {
    $userId = getCurrentUserId();
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = min(50, max(5, (int)($_GET['limit'] ?? 15)));
    $offset = ($page - 1) * $limit;
    $status = sanitizeInput($_GET['status'] ?? '');

    try {
        $db = getDB();

        $where = "th.user_id = :user_id";
        $params = ['user_id' => $userId];
        
        if (!empty($status) && in_array($status, ['completed', 'partial', 'failed'])) {
            $where .= " AND th.status = :status";
            $params['status'] = $status;
        }

        // Total
        $stmt = $db->prepare("SELECT COUNT(*) as total FROM translation_history th WHERE $where");
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];

        // Get entries
        $sql = "
            SELECT th.*, sl.code as language_code, sl.name as language_name
            FROM translation_history th
            JOIN sign_languages sl ON th.sign_language_id = sl.id
            WHERE $where
            ORDER BY th.created_at DESC
            LIMIT :limit OFFSET :offset
        ";
        $stmt = $db->prepare($sql);
        $params['limit'] = $limit;
        $params['offset'] = $offset;
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value, is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR);
        }
        $stmt->execute();
        $entries = $stmt->fetchAll();

        // Format entries
        $formatted = array_map(function($entry) {
            return [
                'id'              => (int)$entry['id'],
                'input_text'      => $entry['input_text'],
                'language_code'   => $entry['language_code'],
                'language_name'   => $entry['language_name'],
                'status'          => $entry['status'],
                'total_words'     => (int)$entry['total_words'],
                'translated_words'=> (int)$entry['translated_words'],
                'processing_time_ms' => (int)$entry['processing_time_ms'],
                'created_at'      => $entry['created_at'],
                'created_at_formatted' => formatDateId($entry['created_at']),
            ];
        }, $entries);

        jsonResponse([
            'success' => true,
            'data' => $formatted,
            'pagination' => [
                'total' => (int)$total,
                'page'  => $page,
                'limit' => $limit,
                'pages' => ceil($total / $limit),
            ]
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleGet() {
    $userId = getCurrentUserId();
    $id = (int)($_GET['id'] ?? 0);

    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID tidak valid.'], 400);
    }

    try {
        $db = getDB();
        
        // Cek kepemilikan
        $stmt = $db->prepare("
            SELECT th.*, sl.code as language_code, sl.name as language_name
            FROM translation_history th
            JOIN sign_languages sl ON th.sign_language_id = sl.id
            WHERE th.id = :id AND th.user_id = :user_id
        ");
        $stmt->execute(['id' => $id, 'user_id' => $userId]);
        $history = $stmt->fetch();

        if (!$history) {
            jsonResponse(['success' => false, 'message' => 'Riwayat tidak ditemukan.'], 404);
        }

        // Ambil items
        $stmt = $db->prepare("
            SELECT ti.*, sd.description, sd.hand_shape, sd.movement_description, sd.non_manual_markers,
                   a.keyframe_data, a.duration_ms as anim_duration, a.filepath, a.is_procedural
            FROM translation_items ti
            LEFT JOIN sign_dictionary sd ON ti.sign_dictionary_id = sd.id
            LEFT JOIN animations a ON ti.animation_id = a.id
            WHERE ti.history_id = :history_id
            ORDER BY ti.sequence_order
        ");
        $stmt->execute(['history_id' => $id]);
        $items = $stmt->fetchAll();

        $animationSequence = [];
        foreach ($items as $item) {
            $seqItem = [
                'order'  => (int)$item['sequence_order'],
                'word'   => $item['word'],
                'status' => $item['status'],
            ];
            if ($item['status'] === 'mapped') {
                $seqItem['animation'] = [
                    'id'            => (int)$item['animation_id'],
                    'duration_ms'   => (int)$item['anim_duration'],
                    'filepath'      => $item['filepath'],
                    'is_procedural' => (bool)$item['is_procedural'],
                    'keyframe_data' => $item['keyframe_data'] ? json_decode($item['keyframe_data'], true) : null,
                ];
                $seqItem['description'] = $item['movement_description'] ?? $item['description'];
                $seqItem['hand_shape']  = $item['hand_shape'] ?? '';
                $seqItem['non_manual']  = $item['non_manual_markers'] ?? '';
            }
            $animationSequence[] = $seqItem;
        }

        jsonResponse([
            'success' => true,
            'data' => [
                'id'              => (int)$history['id'],
                'input_text'      => $history['input_text'],
                'language'        => ['code' => $history['language_code'], 'name' => $history['language_name']],
                'status'          => $history['status'],
                'total_words'     => (int)$history['total_words'],
                'translated_words'=> (int)$history['translated_words'],
                'processing_time_ms' => (int)$history['processing_time_ms'],
                'created_at'      => $history['created_at'],
                'animation_sequence' => $animationSequence,
            ]
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleDelete() {
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(['success' => false, 'message' => 'Method tidak diizinkan.'], 405);
    }

    $userId = getCurrentUserId();
    $id = (int)($_GET['id'] ?? 0);

    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID tidak valid.'], 400);
    }

    try {
        $db = getDB();
        $stmt = $db->prepare("DELETE FROM translation_history WHERE id = :id AND user_id = :user_id");
        $stmt->execute(['id' => $id, 'user_id' => $userId]);

        if ($stmt->rowCount() === 0) {
            jsonResponse(['success' => false, 'message' => 'Riwayat tidak ditemukan.'], 404);
        }

        jsonResponse(['success' => true, 'message' => 'Riwayat berhasil dihapus.']);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleClear() {
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(['success' => false, 'message' => 'Method tidak diizinkan.'], 405);
    }

    $userId = getCurrentUserId();

    try {
        $db = getDB();
        $stmt = $db->prepare("DELETE FROM translation_history WHERE user_id = :user_id");
        $stmt->execute(['user_id' => $userId]);

        jsonResponse([
            'success' => true,
            'message' => 'Semua riwayat berhasil dihapus.',
            'deleted' => $stmt->rowCount()
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}
