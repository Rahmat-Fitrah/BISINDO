<?php
/**
 * SignTo3D — Translation API
 * 
 * Endpoints:
 * POST ?action=translate - Terjemahkan teks ke bahasa isyarat
 * GET  ?action=get&id=X  - Ambil hasil terjemahan
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/../includes/session.php';
require_once __DIR__ . '/../includes/helpers.php';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'translate':
        handleTranslate();
        break;
    case 'get':
        handleGetTranslation();
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Action tidak valid.'], 400);
}

function handleTranslate() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(['success' => false, 'message' => 'Method tidak diizinkan.'], 405);
    }

    $input = getJsonInput();
    $text = trim($input['text'] ?? '');
    $languageCode = sanitizeInput($input['language'] ?? 'BISINDO');

    // Validasi teks
    if (empty($text)) {
        jsonResponse(['success' => false, 'message' => 'Teks tidak boleh kosong.'], 400);
    }
    if (mb_strlen($text) > 500) {
        jsonResponse(['success' => false, 'message' => 'Teks terlalu panjang (maks 500 karakter).'], 400);
    }

    try {
        $db = getDB();
        $startTime = microtime(true);

        // Dapatkan bahasa isyarat
        $stmt = $db->prepare("SELECT id, code, name, word_order_rules FROM sign_languages WHERE code = :code AND is_active = 1");
        $stmt->execute(['code' => $languageCode]);
        $language = $stmt->fetch();

        if (!$language) {
            jsonResponse(['success' => false, 'message' => 'Bahasa isyarat tidak ditemukan atau belum aktif.'], 404);
        }

        // Tokenisasi teks
        $words = tokenizeText($text);
        if (empty($words)) {
            jsonResponse(['success' => false, 'message' => 'Teks tidak mengandung kata yang dapat diproses.'], 400);
        }

        // Fase 1: Cek frasa dulu (pencocokan multi-kata)
        $translationItems = [];
        $processedIndices = [];
        
        // Cari frasa (2-3 kata berurutan)
        for ($len = 3; $len >= 2; $len--) {
            for ($i = 0; $i <= count($words) - $len; $i++) {
                // Skip jika sudah diproses
                $skip = false;
                for ($j = $i; $j < $i + $len; $j++) {
                    if (in_array($j, $processedIndices)) {
                        $skip = true;
                        break;
                    }
                }
                if ($skip) continue;

                $phrase = implode(' ', array_slice($words, $i, $len));
                
                $stmt = $db->prepare("
                    SELECT sd.*, a.keyframe_data, a.duration_ms as anim_duration, a.filepath, a.is_procedural
                    FROM sign_dictionary sd 
                    LEFT JOIN animations a ON sd.animation_id = a.id
                    WHERE sd.word = :word AND sd.sign_language_id = :lang_id AND sd.is_phrase = 1
                ");
                $stmt->execute(['word' => $phrase, 'lang_id' => $language['id']]);
                $entry = $stmt->fetch();

                if ($entry) {
                    $translationItems[] = [
                        'indices' => range($i, $i + $len - 1),
                        'word' => $phrase,
                        'dictionary_entry' => $entry,
                        'status' => $entry['animation_id'] ? 'mapped' : 'unmapped'
                    ];
                    for ($j = $i; $j < $i + $len; $j++) {
                        $processedIndices[] = $j;
                    }
                }
            }
        }

        // Fase 2: Kata per kata untuk yang belum diproses
        foreach ($words as $i => $word) {
            if (in_array($i, $processedIndices)) continue;

            // Cari kata langsung
            $stmt = $db->prepare("
                SELECT sd.*, a.keyframe_data, a.duration_ms as anim_duration, a.filepath, a.is_procedural
                FROM sign_dictionary sd 
                LEFT JOIN animations a ON sd.animation_id = a.id
                WHERE (sd.word = :word OR FIND_IN_SET(:word, sd.synonyms) > 0) 
                    AND sd.sign_language_id = :lang_id AND sd.is_phrase = 0
                ORDER BY sd.order_priority DESC
                LIMIT 1
            ");
            $stmt->execute(['word' => $word, 'lang_id' => $language['id']]);
            $entry = $stmt->fetch();

            $translationItems[] = [
                'indices' => [$i],
                'word' => $word,
                'dictionary_entry' => $entry ?: null,
                'status' => $entry && $entry['animation_id'] ? 'mapped' : 'unmapped'
            ];
        }

        // Urutkan berdasarkan indeks kata
        usort($translationItems, function($a, $b) {
            return min($a['indices']) - min($b['indices']);
        });

        // Hitung statistik
        $totalWords = count($translationItems);
        $translatedWords = count(array_filter($translationItems, fn($item) => $item['status'] === 'mapped'));
        $status = ($translatedWords === $totalWords) ? 'completed' : (($translatedWords > 0) ? 'partial' : 'failed');

        $processingTime = round((microtime(true) - $startTime) * 1000);

        // Simpan ke history jika user login
        $historyId = null;
        $userId = getCurrentUserId();
        
        if ($userId) {
            $stmt = $db->prepare("
                INSERT INTO translation_history (user_id, input_text, sign_language_id, status, total_words, translated_words, processing_time_ms)
                VALUES (:user_id, :text, :lang_id, :status, :total, :translated, :time)
            ");
            $stmt->execute([
                'user_id'    => $userId,
                'text'       => $text,
                'lang_id'    => $language['id'],
                'status'     => $status,
                'total'      => $totalWords,
                'translated' => $translatedWords,
                'time'       => $processingTime,
            ]);
            $historyId = $db->lastInsertId();

            // Simpan translation items
            $order = 0;
            foreach ($translationItems as $item) {
                $order++;
                $stmt = $db->prepare("
                    INSERT INTO translation_items (history_id, word, sequence_order, sign_dictionary_id, animation_id, status)
                    VALUES (:history_id, :word, :seq, :dict_id, :anim_id, :status)
                ");
                $stmt->execute([
                    'history_id' => $historyId,
                    'word'       => $item['word'],
                    'seq'        => $order,
                    'dict_id'    => $item['dictionary_entry']['id'] ?? null,
                    'anim_id'    => $item['dictionary_entry']['animation_id'] ?? null,
                    'status'     => $item['status'],
                ]);
            }
        }

        // Bangun response
        $animationSequence = [];
        $order = 0;
        foreach ($translationItems as $item) {
            $order++;
            $seqItem = [
                'order'       => $order,
                'word'        => $item['word'],
                'status'      => $item['status'],
            ];

            if ($item['status'] === 'mapped' && $item['dictionary_entry']) {
                $entry = $item['dictionary_entry'];
                $seqItem['animation'] = [
                    'id'           => (int)$entry['animation_id'],
                    'duration_ms'  => (int)$entry['anim_duration'],
                    'filepath'     => $entry['filepath'],
                    'is_procedural'=> (bool)$entry['is_procedural'],
                    'keyframe_data'=> $entry['keyframe_data'] ? json_decode($entry['keyframe_data'], true) : null,
                ];
                $seqItem['description'] = $entry['movement_description'] ?? $entry['description'];
                $seqItem['hand_shape']  = $entry['hand_shape'] ?? '';
                $seqItem['non_manual']  = $entry['non_manual_markers'] ?? '';
            } else {
                $seqItem['message'] = "Gerakan untuk kata '{$item['word']}' belum tersedia dalam kamus BISINDO.";
            }

            $animationSequence[] = $seqItem;
        }

        jsonResponse([
            'success' => true,
            'data' => [
                'history_id'      => $historyId,
                'input_text'      => $text,
                'language'        => [
                    'code' => $language['code'],
                    'name' => $language['name'],
                ],
                'status'          => $status,
                'total_words'     => $totalWords,
                'translated_words'=> $translatedWords,
                'processing_time_ms' => $processingTime,
                'animation_sequence' => $animationSequence,
            ]
        ]);

    } catch (PDOException $e) {
        jsonResponse(['success' => false, 'message' => 'Terjadi kesalahan saat memproses terjemahan.'], 500);
    }
}

function handleGetTranslation() {
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID tidak valid.'], 400);
    }

    try {
        $db = getDB();
        
        $stmt = $db->prepare("
            SELECT th.*, sl.code as language_code, sl.name as language_name
            FROM translation_history th
            JOIN sign_languages sl ON th.sign_language_id = sl.id
            WHERE th.id = :id
        ");
        $stmt->execute(['id' => $id]);
        $history = $stmt->fetch();

        if (!$history) {
            jsonResponse(['success' => false, 'message' => 'Terjemahan tidak ditemukan.'], 404);
        }

        // Ambil items
        $stmt = $db->prepare("
            SELECT ti.*, sd.description as dict_description, sd.hand_shape, sd.movement_description, sd.non_manual_markers,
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
                    'id'           => (int)$item['animation_id'],
                    'duration_ms'  => (int)$item['anim_duration'],
                    'filepath'     => $item['filepath'],
                    'is_procedural'=> (bool)$item['is_procedural'],
                    'keyframe_data'=> $item['keyframe_data'] ? json_decode($item['keyframe_data'], true) : null,
                ];
                $seqItem['description'] = $item['movement_description'] ?? $item['dict_description'];
                $seqItem['hand_shape']  = $item['hand_shape'] ?? '';
                $seqItem['non_manual']  = $item['non_manual_markers'] ?? '';
            } else {
                $seqItem['message'] = "Gerakan untuk kata '{$item['word']}' belum tersedia.";
            }
            $animationSequence[] = $seqItem;
        }

        jsonResponse([
            'success' => true,
            'data' => [
                'history_id'      => (int)$history['id'],
                'input_text'      => $history['input_text'],
                'language'        => [
                    'code' => $history['language_code'],
                    'name' => $history['language_name'],
                ],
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
