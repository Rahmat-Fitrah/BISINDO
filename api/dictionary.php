<?php
/**
 * SignTo3D — Dictionary API
 * 
 * Endpoints:
 * GET ?action=list                         - Daftar semua entri
 * GET ?action=search&q=X                   - Cari entri
 * GET ?action=get&id=X                     - Ambil entri spesifik
 * GET ?action=categories                   - Daftar kategori
 * GET ?action=languages                    - Daftar bahasa isyarat
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/../includes/session.php';
require_once __DIR__ . '/../includes/helpers.php';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'list':
        handleList();
        break;
    case 'search':
        handleSearch();
        break;
    case 'get':
        handleGet();
        break;
    case 'categories':
        handleCategories();
        break;
    case 'languages':
        handleLanguages();
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Action tidak valid.'], 400);
}

function handleList() {
    $languageCode = sanitizeInput($_GET['language'] ?? 'BISINDO');
    $category = sanitizeInput($_GET['category'] ?? '');
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = min(50, max(10, (int)($_GET['limit'] ?? 20)));
    $offset = ($page - 1) * $limit;

    try {
        $db = getDB();

        $where = "sl.code = :code";
        $params = ['code' => $languageCode];

        if (!empty($category)) {
            $where .= " AND sd.category = :category";
            $params['category'] = $category;
        }

        // Total count
        $stmt = $db->prepare("
            SELECT COUNT(*) as total 
            FROM sign_dictionary sd 
            JOIN sign_languages sl ON sd.sign_language_id = sl.id 
            WHERE $where
        ");
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];

        // Get entries
        $stmt = $db->prepare("
            SELECT sd.*, sl.code as language_code, sl.name as language_name,
                   a.duration_ms as anim_duration, a.is_procedural,
                   CASE WHEN sd.animation_id IS NOT NULL THEN 1 ELSE 0 END as has_animation
            FROM sign_dictionary sd
            JOIN sign_languages sl ON sd.sign_language_id = sl.id
            LEFT JOIN animations a ON sd.animation_id = a.id
            WHERE $where
            ORDER BY sd.category, sd.word
            LIMIT :limit OFFSET :offset
        ");
        $params['limit'] = $limit;
        $params['offset'] = $offset;
        
        // Bind params
        foreach ($params as $key => $value) {
            $type = is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR;
            $stmt->bindValue($key, $value, $type);
        }
        $stmt->execute();
        $entries = $stmt->fetchAll();

        jsonResponse([
            'success' => true,
            'data' => $entries,
            'pagination' => [
                'total'  => (int)$total,
                'page'   => $page,
                'limit'  => $limit,
                'pages'  => ceil($total / $limit),
            ]
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleSearch() {
    $query = sanitizeInput($_GET['q'] ?? '');
    $languageCode = sanitizeInput($_GET['language'] ?? 'BISINDO');

    if (empty($query)) {
        jsonResponse(['success' => false, 'message' => 'Query pencarian kosong.'], 400);
    }

    try {
        $db = getDB();
        $stmt = $db->prepare("
            SELECT sd.*, sl.code as language_code, sl.name as language_name,
                   a.duration_ms as anim_duration, a.is_procedural,
                   CASE WHEN sd.animation_id IS NOT NULL THEN 1 ELSE 0 END as has_animation
            FROM sign_dictionary sd
            JOIN sign_languages sl ON sd.sign_language_id = sl.id
            LEFT JOIN animations a ON sd.animation_id = a.id
            WHERE sl.code = :code 
              AND (sd.word LIKE :query 
                   OR sd.description LIKE :query2 
                   OR sd.category LIKE :query3
                   OR FIND_IN_SET(:exact, sd.synonyms) > 0)
            ORDER BY 
                CASE WHEN sd.word = :exact2 THEN 0
                     WHEN sd.word LIKE :prefix THEN 1
                     ELSE 2
                END,
                sd.word
            LIMIT 30
        ");
        $stmt->execute([
            'code'    => $languageCode,
            'query'   => "%$query%",
            'query2'  => "%$query%",
            'query3'  => "%$query%",
            'exact'   => $query,
            'exact2'  => $query,
            'prefix'  => "$query%",
        ]);
        $results = $stmt->fetchAll();

        jsonResponse([
            'success' => true,
            'data' => $results,
            'query' => $query,
            'count' => count($results),
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleGet() {
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID tidak valid.'], 400);
    }

    try {
        $db = getDB();
        $stmt = $db->prepare("
            SELECT sd.*, sl.code as language_code, sl.name as language_name,
                   a.keyframe_data, a.duration_ms as anim_duration, a.filepath, a.is_procedural, a.description as anim_description
            FROM sign_dictionary sd
            JOIN sign_languages sl ON sd.sign_language_id = sl.id
            LEFT JOIN animations a ON sd.animation_id = a.id
            WHERE sd.id = :id
        ");
        $stmt->execute(['id' => $id]);
        $entry = $stmt->fetch();

        if (!$entry) {
            jsonResponse(['success' => false, 'message' => 'Entri tidak ditemukan.'], 404);
        }

        if ($entry['keyframe_data']) {
            $entry['keyframe_data'] = json_decode($entry['keyframe_data'], true);
        }

        jsonResponse([
            'success' => true,
            'data' => $entry,
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleCategories() {
    $languageCode = sanitizeInput($_GET['language'] ?? 'BISINDO');
    
    try {
        $db = getDB();
        $stmt = $db->prepare("
            SELECT sd.category, COUNT(*) as count
            FROM sign_dictionary sd
            JOIN sign_languages sl ON sd.sign_language_id = sl.id
            WHERE sl.code = :code AND sd.category IS NOT NULL
            GROUP BY sd.category
            ORDER BY sd.category
        ");
        $stmt->execute(['code' => $languageCode]);
        $categories = $stmt->fetchAll();

        jsonResponse([
            'success' => true,
            'data' => $categories,
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}

function handleLanguages() {
    try {
        $db = getDB();
        $stmt = $db->query("SELECT id, code, name, description, region, is_active FROM sign_languages ORDER BY is_active DESC, name");
        $languages = $stmt->fetchAll();

        jsonResponse([
            'success' => true,
            'data' => $languages,
        ]);
    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan server.'], 500);
    }
}
