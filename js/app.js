/**
 * SignTo3D — Main Studio Application Controller
 * ("Prof. Hanan" Edition with Facial NMM & Head/Mouth Hand Positioning)
 */

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('avatar-canvas');
    if (!canvas) return;

    // ── Built-in Fallback Keyframes with Full Facial NMM & Spatial Reach ──
    const FALLBACK_DICTIONARY = {
        // 1. Salam dan Sopan Santun
        'halo': {
            duration_ms: 1300,
            description: 'Lambaian tangan di samping dahi/pelipis lalu membuka ramah ke depan.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } },
                    { t: 0.25, rArm: { sx: -1.35, sy: 0.42, sz: -0.42, ex: -2.25, ey: 0.28 }, rHand: { shape: 'open', ry: 0.35 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.05, ry: 0.05 }, face: { eyebrows: 0.4, smile: 0.85 } },
                    { t: 0.5, rArm: { sx: -1.05, sy: 0.25, sz: -0.65, ex: -1.55, ey: 0.2 }, rHand: { shape: 'open', ry: -0.25 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: -0.04 }, face: { eyebrows: 0.5, smile: 0.95 } },
                    { t: 0.75, rArm: { sx: -1.05, sy: 0.25, sz: -0.65, ex: -1.55, ey: 0.2 }, rHand: { shape: 'open', ry: 0.3 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0.04 }, face: { eyebrows: 0.5, smile: 0.95 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'terima kasih': {
            duration_ms: 1600,
            description: 'Letakkan telapak tangan dominan menyentuh dagu, kemudian gerakkan tangan tersebut ke arah depan dan bawah menuju lawan bicara sambil mengangguk tulus.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } },
                    { t: 0.32, rArm: { sx: -0.52, sy: 0.35, sz: 0.90, ex: -2.20, ey: 0.50, ez: 0.35 }, rHand: { shape: 'flat', ry: -0.15, rx: 0.15, rz: 0.10 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.04, ry: 0 }, face: { eyebrows: 0.35, smile: 0.85 } },
                    { t: 0.68, rArm: { sx: -0.45, sy: 0.15, sz: 0.45, ex: -0.85, ey: 0.20, ez: 0.15 }, rHand: { shape: 'flat', ry: 0, rx: 0.25, rz: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.15, ry: 0 }, face: { eyebrows: 0.45, smile: 0.95 } },
                    { t: 0.82, rArm: { sx: -0.45, sy: 0.15, sz: 0.45, ex: -0.85, ey: 0.20, ez: 0.15 }, rHand: { shape: 'flat', ry: 0, rx: 0.25, rz: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.15, ry: 0 }, face: { eyebrows: 0.45, smile: 0.95 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'terimakasih': {
            duration_ms: 1600,
            description: 'Letakkan telapak tangan dominan menyentuh dagu, kemudian gerakkan tangan tersebut ke arah depan dan bawah menuju lawan bicara sambil mengangguk tulus.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } },
                    { t: 0.32, rArm: { sx: -0.52, sy: 0.35, sz: 0.90, ex: -2.20, ey: 0.50, ez: 0.35 }, rHand: { shape: 'flat', ry: -0.15, rx: 0.15, rz: 0.10 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.04, ry: 0 }, face: { eyebrows: 0.35, smile: 0.85 } },
                    { t: 0.68, rArm: { sx: -0.45, sy: 0.15, sz: 0.45, ex: -0.85, ey: 0.20, ez: 0.15 }, rHand: { shape: 'flat', ry: 0, rx: 0.25, rz: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.15, ry: 0 }, face: { eyebrows: 0.45, smile: 0.95 } },
                    { t: 0.82, rArm: { sx: -0.45, sy: 0.15, sz: 0.45, ex: -0.85, ey: 0.20, ez: 0.15 }, rHand: { shape: 'flat', ry: 0, rx: 0.25, rz: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.15, ry: 0 }, face: { eyebrows: 0.45, smile: 0.95 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'maaf': {
            duration_ms: 1300,
            description: 'Gerakan tangan mengepal di depan dada memutar perlahan dengan ekspresi memohon maaf.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'fist', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.4 } },
                    { t: 0.3, rArm: { sx: -0.42, sy: 0.50, sz: -0.45, ex: -1.65, ey: 0.3 }, rHand: { shape: 'fist', ry: 0.2 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.12, ry: 0 }, face: { eyebrows: 0.4, smile: 0.2 } },
                    { t: 0.55, rArm: { sx: -0.48, sy: 0.58, sz: -0.38, ex: -1.55, ey: 0.4 }, rHand: { shape: 'fist', ry: 0.4 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.15, ry: 0.05 }, face: { eyebrows: 0.5, smile: 0.15 } },
                    { t: 0.75, rArm: { sx: -0.38, sy: 0.48, sz: -0.48, ex: -1.70, ey: 0.25 }, rHand: { shape: 'fist', ry: 0.2 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.10, ry: 0 }, face: { eyebrows: 0.35, smile: 0.3 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'tolong': {
            duration_ms: 1200,
            description: 'Gerakan kedua tangan terbuka memohon di depan dada dengan ekspresi sopan.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'flat', ry: 0 }, head: { rx: 0, ry: 0 } },
                    { t: 0.35, rArm: { sx: -0.45, sy: 0.45, sz: -0.40, ex: -1.45 }, rHand: { shape: 'flat', ry: 0.2 }, lArm: { sx: -0.45, sy: -0.45, sz: 0.40, ex: -1.45 }, lHand: { shape: 'flat', ry: -0.2 }, head: { rx: -0.12, ry: 0 }, face: { eyebrows: 0.4, smile: 0.3 } },
                    { t: 0.7, rArm: { sx: -0.52, sy: 0.40, sz: -0.35, ex: -1.25 }, rHand: { shape: 'open', ry: 0.3 }, lArm: { sx: -0.52, sy: -0.40, sz: 0.35, ex: -1.25 }, lHand: { shape: 'open', ry: -0.3 }, head: { rx: -0.18, ry: 0 }, face: { eyebrows: 0.45, smile: 0.4 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'open', ry: 0 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'selamat pagi': {
            duration_ms: 1800,
            description: 'Isyarat SELAMAT di dada lalu PAGI naik cerah ke atas dengan senyum mengembang.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'open', ry: 0 }, head: { rx: 0, ry: 0 } },
                    { t: 0.25, rArm: { sx: -0.42, sy: 0.48, sz: -0.42, ex: -1.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: -0.42, sy: -0.48, sz: 0.42, ex: -1.35 }, lHand: { shape: 'flat', ry: 0 }, head: { rx: -0.05, ry: 0 }, face: { eyebrows: 0.3, smile: 0.85 } },
                    { t: 0.5, rArm: { sx: -0.55, sy: 0.22, sz: -0.65, ex: -0.95 }, rHand: { shape: 'open', ry: 0.2 }, lArm: { sx: -0.55, sy: -0.22, sz: 0.65, ex: -0.95 }, lHand: { shape: 'open', ry: -0.2 }, head: { rx: 0, ry: 0 }, face: { smile: 0.95 } },
                    { t: 0.75, rArm: { sx: -1.25, sy: 0.30, sz: -0.85, ex: -0.45 }, rHand: { shape: 'spread', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.08, ry: 0.05 }, face: { eyebrows: 0.5, smile: 1.0 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },

        // 2. Kata Ganti dan Pertanyaan (NMM BISINDO)
        'saya': {
            duration_ms: 1000,
            description: 'Jari telunjuk menunjuk tepat ke dada sendiri dengan ramah.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.4, rArm: { sx: -0.45, sy: 0.52, sz: -0.42, ex: -1.65, ey: 0.3 }, rHand: { shape: 'point', ry: 0.5 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.08, ry: 0 }, face: { eyebrows: 0.2, smile: 0.7 } },
                    { t: 0.7, rArm: { sx: -0.45, sy: 0.52, sz: -0.42, ex: -1.65, ey: 0.3 }, rHand: { shape: 'point', ry: 0.5 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.08, ry: 0 }, face: { eyebrows: 0.2, smile: 0.7 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'kamu': {
            duration_ms: 1000,
            description: 'Jari telunjuk menunjuk lurus ke lawan bicara dengan kontak mata.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.35, rArm: { sx: -0.62, sy: 0.18, sz: -0.25, ex: -0.85 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.05, ry: 0 }, face: { eyebrows: 0.3, smile: 0.6 } },
                    { t: 0.7, rArm: { sx: -0.62, sy: 0.18, sz: -0.25, ex: -0.75 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.05, ry: 0 }, face: { eyebrows: 0.3, smile: 0.6 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'siapa': {
            duration_ms: 1200,
            description: 'Isyarat SIAPA di depan dagu, alis berkerut (WH-Question BISINDO), kepala condong.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.88, sy: 0.45, sz: -0.42, ex: -1.95, ey: 0.3 }, rHand: { shape: 'point', ry: 0.2 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.12, ry: 0.08 }, face: { eyebrows: -0.8, smile: 0.1 } },
                    { t: 0.55, rArm: { sx: -0.88, sy: 0.45, sz: -0.42, ex: -1.95, ey: 0.3 }, rHand: { shape: 'point', ry: -0.2 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.12, ry: -0.05 }, face: { eyebrows: -0.85, smile: 0.1 } },
                    { t: 0.75, rArm: { sx: -0.88, sy: 0.45, sz: -0.42, ex: -1.95, ey: 0.3 }, rHand: { shape: 'point', ry: 0.2 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.12, ry: 0.05 }, face: { eyebrows: -0.75, smile: 0.15 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'apa': {
            duration_ms: 1200,
            description: 'Kedua telapak tangan terbuka menengadah, alis berkerut (WH-Question BISINDO).',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'open', ry: 0 }, head: { rx: 0, ry: 0 } },
                    { t: 0.35, rArm: { sx: -0.55, sy: 0.25, sz: -0.45, ex: -1.25 }, rHand: { shape: 'open', ry: 0.3 }, lArm: { sx: -0.55, sy: -0.25, sz: 0.45, ex: -1.25 }, lHand: { shape: 'open', ry: -0.3 }, head: { rx: 0.12, ry: 0 }, face: { eyebrows: -0.8, smile: 0.1, mouth: 'o' } },
                    { t: 0.7, rArm: { sx: -0.55, sy: 0.35, sz: -0.55, ex: -1.15 }, rHand: { shape: 'open', ry: 0.4 }, lArm: { sx: -0.55, sy: -0.35, sz: 0.55, ex: -1.15 }, lHand: { shape: 'open', ry: -0.4 }, head: { rx: 0.14, ry: 0 }, face: { eyebrows: -0.85, smile: 0.1 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'open', ry: 0 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'di mana': {
            duration_ms: 1300,
            description: 'Gerakan mencari dengan tangan di depan dada, alis berkerut, kepala miring heran.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.52, sy: 0.45, sz: -0.55, ex: -1.20 }, rHand: { shape: 'flat', ry: -0.3 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.08, ry: 0.22 }, face: { eyebrows: -0.75, smile: 0.1 } },
                    { t: 0.65, rArm: { sx: -0.52, sy: -0.15, sz: -0.35, ex: -1.20 }, rHand: { shape: 'flat', ry: 0.4 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.08, ry: -0.22 }, face: { eyebrows: -0.8, smile: 0.1 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'dimana': {
            duration_ms: 1300,
            description: 'Gerakan mencari dengan tangan di depan dada, alis berkerut, kepala miring heran.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.52, sy: 0.45, sz: -0.55, ex: -1.20 }, rHand: { shape: 'flat', ry: -0.3 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.08, ry: 0.22 }, face: { eyebrows: -0.75, smile: 0.1 } },
                    { t: 0.65, rArm: { sx: -0.52, sy: -0.15, sz: -0.35, ex: -1.20 }, rHand: { shape: 'flat', ry: 0.4 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.08, ry: -0.22 }, face: { eyebrows: -0.8, smile: 0.1 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'kapan': {
            duration_ms: 1200,
            description: 'Isyarat tanya waktu, jari menunjuk pergelangan tangan, alis berkerut.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'flat', ry: 0 }, head: { rx: 0, ry: 0 } },
                    { t: 0.35, rArm: { sx: -0.45, sy: 0.42, sz: -0.42, ex: -1.55 }, rHand: { shape: 'point', ry: 0.3 }, lArm: { sx: -0.35, sy: -0.35, sz: 0.42, ex: -1.35 }, lHand: { shape: 'flat', ry: -0.2 }, head: { rx: 0.08, ry: 0.1 }, face: { eyebrows: -0.8 } },
                    { t: 0.65, rArm: { sx: -0.45, sy: 0.42, sz: -0.42, ex: -1.45 }, rHand: { shape: 'point', ry: 0.3 }, lArm: { sx: -0.35, sy: -0.35, sz: 0.42, ex: -1.35 }, lHand: { shape: 'flat', ry: -0.2 }, head: { rx: 0.12, ry: -0.05 }, face: { eyebrows: -0.85 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'open', ry: 0 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },

        // 3. Kegiatan di Mulut & Wajah (Crucial Sign Locations)
        'makan': {
            duration_ms: 1800,
            description: 'Tangan bentuk menjepit (PINCH) di depan mulut menyuap 2 kali secara ritmis sambil mulut mengunyah nikmat.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'pinch', ry: 0, rx: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { mouthOpen: 0, smile: 0.45 } },
                    // Suapan 1: Tangan tepat di depan mulut, mulut membuka menyambut makanan
                    { t: 0.20, rArm: { sx: -0.55, sy: 0.35, sz: 0.88, ex: -2.25, ey: 0.48, ez: 0.32 }, rHand: { shape: 'pinch', ry: -0.15, rx: 0.20, rz: 0.10 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.02, ry: 0 }, face: { mouth: 'open', mouthOpen: 0.55, smile: 0.4 } },
                    // Mengunyah 1a: Tangan mundur sedikit, mulut mengatup mengunyah
                    { t: 0.34, rArm: { sx: -0.45, sy: 0.25, sz: 0.65, ex: -1.85, ey: 0.35, ez: 0.20 }, rHand: { shape: 'pinch', ry: -0.10, rx: 0.15, rz: 0.05 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.04, ry: 0 }, face: { mouthOpen: 0.05, smile: 0.55 } },
                    // Mengunyah 1b: Mulut bergerak mengunyah (buka sedikit)
                    { t: 0.46, rArm: { sx: -0.46, sy: 0.26, sz: 0.68, ex: -1.90, ey: 0.36, ez: 0.22 }, rHand: { shape: 'pinch', ry: -0.12, rx: 0.16, rz: 0.06 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.01, ry: 0 }, face: { mouthOpen: 0.35, smile: 0.5 } },
                    // Mengunyah 1c: Mulut mengatup mengunyah
                    { t: 0.58, rArm: { sx: -0.48, sy: 0.28, sz: 0.72, ex: -1.95, ey: 0.38, ez: 0.24 }, rHand: { shape: 'pinch', ry: -0.13, rx: 0.17, rz: 0.07 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.03, ry: 0 }, face: { mouthOpen: 0.05, smile: 0.6 } },
                    // Suapan 2: Tangan kembali tepat di depan mulut, mulut membuka lagi
                    { t: 0.70, rArm: { sx: -0.55, sy: 0.35, sz: 0.88, ex: -2.25, ey: 0.48, ez: 0.32 }, rHand: { shape: 'pinch', ry: -0.15, rx: 0.20, rz: 0.10 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.02, ry: 0 }, face: { mouth: 'open', mouthOpen: 0.55, smile: 0.4 } },
                    // Mengunyah 2a: Tangan mulai turun mundur, mulut mengatup
                    { t: 0.82, rArm: { sx: -0.40, sy: 0.20, sz: 0.50, ex: -1.50, ey: 0.30, ez: 0.15 }, rHand: { shape: 'pinch', ry: 0, rx: 0.10, rz: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.04, ry: 0 }, face: { mouthOpen: 0.08, smile: 0.65 } },
                    // Mengunyah 2b: Mengunyah nikmat
                    { t: 0.90, rArm: { sx: -0.20, sy: 0.15, sz: 0.30, ex: -0.90, ey: 0.25, ez: 0.10 }, rHand: { shape: 'open', ry: 0, rx: 0, rz: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.01, ry: 0 }, face: { mouthOpen: 0.25, smile: 0.7 } },
                    // Selesai
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0, rx: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { mouthOpen: 0, smile: 0.55, eyebrows: 0 } }
                ]
            }
        },
        'minum': {
            duration_ms: 1400,
            description: 'Tangan bentuk CUP (memegang gelas) tepat ke depan mulut, kepala sedikit mendongak ke belakang.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'cup', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { mouthOpen: 0, smile: 0.4 } },
                    { t: 0.35, rArm: { sx: -0.55, sy: 0.35, sz: 0.88, ex: -2.20, ey: 0.48, ez: 0.32 }, rHand: { shape: 'cup', ry: -0.15, rx: 0.20, rz: 0.10 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.14, ry: 0 }, face: { mouth: 'o', mouthOpen: 0.3, smile: 0.2 } },
                    { t: 0.70, rArm: { sx: -0.55, sy: 0.35, sz: 0.88, ex: -2.25, ey: 0.52, ez: 0.35 }, rHand: { shape: 'cup', ry: -0.15, rx: 0.35, rz: 0.10 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.22, ry: 0 }, face: { mouth: 'o', mouthOpen: 0.3, smile: 0.2 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'ibu': {
            duration_ms: 1200,
            description: 'Sentuhan jari di pipi/dagu melambangkan kelembutan seorang ibu sambil tersenyum hangat.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.35, rArm: { sx: -0.95, sy: 0.45, sz: -0.58, ex: -2.05, ey: 0.35 }, rHand: { shape: 'open', ry: 0.35, rx: 0.15 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.05, ry: 0.08 }, face: { eyebrows: 0.35, smile: 0.9 } },
                    { t: 0.7, rArm: { sx: -0.95, sy: 0.45, sz: -0.58, ex: -2.05, ey: 0.35 }, rHand: { shape: 'open', ry: 0.45, rx: 0.18 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.05, ry: 0.12 }, face: { eyebrows: 0.4, smile: 0.95 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'ayah': {
            duration_ms: 1200,
            description: 'Isyarat bentuk kumis di atas bibir ditarik ke samping pipi.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'pinch', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -1.02, sy: 0.48, sz: -0.45, ex: -2.15, ey: 0.3 }, rHand: { shape: 'pinch', ry: 0.25 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0.2, smile: 0.7 } },
                    { t: 0.65, rArm: { sx: -0.98, sy: 0.25, sz: -0.80, ex: -1.95, ey: 0.2 }, rHand: { shape: 'pinch', ry: 0.25 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0.25, smile: 0.75 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'tidur': {
            duration_ms: 1400,
            description: 'Telapak tangan merapat di samping pipi, kepala miring santai dan mata terpejam tenang.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.35, rArm: { sx: -0.88, sy: 0.52, sz: -0.55, ex: -2.05, ey: 0.4 }, rHand: { shape: 'flat', ry: 0.45 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.10, ry: -0.15, rz: -0.25 }, face: { eyebrows: 0.2, smile: 0.6 } },
                    { t: 0.7, rArm: { sx: -0.88, sy: 0.52, sz: -0.55, ex: -2.05, ey: 0.4 }, rHand: { shape: 'flat', ry: 0.45 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.15, ry: -0.20, rz: -0.32 }, face: { smile: 0.65 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'belajar': {
            duration_ms: 1300,
            description: 'Gerakan mengambil ilmu dari ruang depan lalu disentuhkan ke dahi/kepala.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.55, sy: 0.25, sz: -0.35, ex: -1.15 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.05, ry: 0 }, face: { eyebrows: 0.2 } },
                    { t: 0.65, rArm: { sx: -1.35, sy: 0.40, sz: -0.45, ex: -2.25, ey: 0.28 }, rHand: { shape: 'pinch', ry: 0.35 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.05, ry: 0.05 }, face: { eyebrows: 0.45, smile: 0.85 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'paham': {
            duration_ms: 1200,
            description: 'Jari telunjuk mengetuk pelipis kepala tanda mengerti sambil mengangguk mantap.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.35, rArm: { sx: -1.18, sy: 0.32, sz: -0.72, ex: -2.20, ey: 0.48 }, rHand: { shape: 'point', ry: 0.25 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.10, ry: 0.05 }, face: { eyebrows: 0.35, smile: 0.85 } },
                    { t: 0.65, rArm: { sx: -1.18, sy: 0.32, sz: -0.72, ex: -2.20, ey: 0.48 }, rHand: { shape: 'point', ry: 0.25 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.15, ry: 0.05 }, face: { eyebrows: 0.4, smile: 0.95 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'tidak paham': {
            duration_ms: 1400,
            description: 'Jari mengetuk pelipis lalu tangan mengibas ke samping sambil menggelengkan kepala.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.25, rArm: { sx: -1.18, sy: 0.32, sz: -0.72, ex: -2.20, ey: 0.48 }, rHand: { shape: 'point', ry: 0.25 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: -0.4, smile: 0.2 } },
                    { t: 0.55, rArm: { sx: -0.55, sy: 0.18, sz: -0.85, ex: -0.75 }, rHand: { shape: 'open', ry: -0.35 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: -0.20 }, face: { eyebrows: -0.75, smile: 0.1 } },
                    { t: 0.8, rArm: { sx: -0.55, sy: 0.18, sz: -0.85, ex: -0.75 }, rHand: { shape: 'open', ry: 0.35 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0.20 }, face: { eyebrows: -0.75, smile: 0.1 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },

        // 4. Perasaan & Keadaan
        'senang': {
            duration_ms: 1200,
            description: 'Telapak tangan melingkar lembut di dada dengan senyum ceria lebar.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.45, sy: 0.52, sz: -0.45, ex: -1.55, ey: 0.3 }, rHand: { shape: 'flat', ry: 0.25 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.08, ry: 0 }, face: { eyebrows: 0.45, smile: 0.95 } },
                    { t: 0.7, rArm: { sx: -0.48, sy: 0.55, sz: -0.42, ex: -1.45, ey: 0.35 }, rHand: { shape: 'flat', ry: 0.35 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0.06, ry: 0 }, face: { eyebrows: 0.5, smile: 1.0 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'sedih': {
            duration_ms: 1300,
            description: 'Jari telunjuk mengusap pipi ke bawah melambangkan air mata, sudut bibir turun murung.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'point', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.98, sy: 0.42, sz: -0.62, ex: -2.05, ey: 0.35 }, rHand: { shape: 'point', ry: 0.3 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.12, ry: 0.05 }, face: { eyebrows: 0.5, smile: 0 } },
                    { t: 0.7, rArm: { sx: -0.72, sy: 0.40, sz: -0.52, ex: -1.75, ey: 0.3 }, rHand: { shape: 'point', ry: 0.3 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.18, ry: 0.05 }, face: { eyebrows: 0.6, smile: 0 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'lapar': {
            duration_ms: 1200,
            description: 'Telapak tangan mengusap perut memutar dengan ekspresi lapar.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.15, sy: 0.40, sz: -0.30, ex: -1.30 }, rHand: { shape: 'flat', ry: 0.4 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.10, ry: 0 }, face: { eyebrows: 0.25, smile: 0.2 } },
                    { t: 0.7, rArm: { sx: -0.15, sy: 0.50, sz: -0.25, ex: -1.40 }, rHand: { shape: 'flat', ry: 0.5 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.12, ry: 0 }, face: { eyebrows: 0.35, smile: 0.2 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'capek': {
            duration_ms: 1300,
            description: 'Tangan mengusap dahi lelah, kepala terkulai sedikit.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -1.35, sy: 0.42, sz: -0.42, ex: -2.25, ey: 0.28 }, rHand: { shape: 'flat', ry: 0.3 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.12, ry: 0.05 }, face: { eyebrows: -0.3, smile: 0.1 } },
                    { t: 0.7, rArm: { sx: -1.25, sy: 0.20, sz: -0.75, ex: -2.10, ey: 0.3 }, rHand: { shape: 'flat', ry: 0.2 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.18, ry: 0.10 }, face: { eyebrows: -0.4, smile: 0.1 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },

        // 5. Kegiatan Tambahan
        'kerja': {
            duration_ms: 1300,
            description: 'Kedua tangan mengepal bekerja bergantian di depan dada.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'fist', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'fist', ry: 0 }, head: { rx: 0, ry: 0 } },
                    { t: 0.25, rArm: { sx: -0.52, sy: 0.28, sz: -0.38, ex: -1.35 }, rHand: { shape: 'fist', ry: 0 }, lArm: { sx: -0.32, sy: -0.28, sz: 0.45, ex: -1.15 }, lHand: { shape: 'fist', ry: 0 }, head: { rx: -0.05, ry: 0 }, face: { smile: 0.5 } },
                    { t: 0.55, rArm: { sx: -0.32, sy: 0.28, sz: -0.45, ex: -1.15 }, rHand: { shape: 'fist', ry: 0 }, lArm: { sx: -0.52, sy: -0.28, sz: 0.38, ex: -1.35 }, lHand: { shape: 'fist', ry: 0 }, head: { rx: -0.05, ry: 0 }, face: { smile: 0.5 } },
                    { t: 0.8, rArm: { sx: -0.52, sy: 0.28, sz: -0.38, ex: -1.35 }, rHand: { shape: 'fist', ry: 0 }, lArm: { sx: -0.32, sy: -0.28, sz: 0.45, ex: -1.15 }, lHand: { shape: 'fist', ry: 0 }, head: { rx: -0.05, ry: 0 }, face: { smile: 0.5 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, lHand: { shape: 'open', ry: 0 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'pergi': {
            duration_ms: 1100,
            description: 'Tangan bergerak menjauh ke arah luar.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.35, sy: 0.35, sz: -0.35, ex: -1.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.7, rArm: { sx: -0.85, sy: 0.18, sz: -0.65, ex: -0.45 }, rHand: { shape: 'flat', ry: 0.25 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0.1 }, face: { smile: 0.6 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        },
        'pulang': {
            duration_ms: 1200,
            description: 'Tangan bergerak mendekat ke dada dengan senyum nyaman.',
            keyframe_data: {
                keyframes: [
                    { t: 0, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'flat', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.3, rArm: { sx: -0.75, sy: 0.18, sz: -0.65, ex: -0.55 }, rHand: { shape: 'flat', ry: 0.2 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 } },
                    { t: 0.7, rArm: { sx: -0.35, sy: 0.48, sz: -0.35, ex: -1.55 }, rHand: { shape: 'flat', ry: 0.45 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: -0.05, ry: 0 }, face: { smile: 0.85 } },
                    { t: 1, rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35 }, rHand: { shape: 'open', ry: 0 }, lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35 }, head: { rx: 0, ry: 0 }, face: { eyebrows: 0, smile: 0.5 } }
                ]
            }
        }
    };

    // ── Controllers Initialization ──
    const avatar = new AvatarController('avatar-canvas');
    window.avatar = avatar; // Expose globally for developer coding & console inspection!

    const timeline = new TimelineController('timeline-track');
    const translator = new TranslationEngine();

    let currentLanguage = 'BISINDO';
    let currentSequence = [];

    // UI Elements
    const inputEl = document.getElementById('translate-input');
    const charCountEl = document.getElementById('char-count');
    const btnTranslate = document.getElementById('btn-translate');
    const btnPlay = document.getElementById('btn-play');
    const playIcon = document.getElementById('play-icon');
    const btnReplay = document.getElementById('btn-replay');
    const btnStop = document.getElementById('btn-stop');
    const speedSelect = document.getElementById('speed-select');
    const statusDot = document.getElementById('status-dot');
    const statusText = document.getElementById('status-text');
    const resultPanel = document.getElementById('result-panel');
    const statTotal = document.getElementById('stat-total-words');
    const statMapped = document.getElementById('stat-mapped-words');
    const statDuration = document.getElementById('stat-duration');
    const wordMappingList = document.getElementById('word-mapping-list');
    const langOptions = document.querySelectorAll('.lang-option');
    const viewButtons = document.querySelectorAll('.view-btn');
    const exampleChips = document.querySelectorAll('.example-chip');

    // ── Character Count ──
    if (inputEl && charCountEl) {
        inputEl.addEventListener('input', () => {
            charCountEl.textContent = inputEl.value.length;
        });
    }

    // ── Language Toggle ──
    langOptions.forEach(btn => {
        btn.addEventListener('click', () => {
            langOptions.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentLanguage = btn.dataset.lang;
        });
    });

    // ── Camera View Controls ──
    viewButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            viewButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const view = btn.dataset.view;
            avatar.setCameraView(view);
        });
    });

    // ── Playback Speed ──
    if (speedSelect) {
        speedSelect.addEventListener('change', () => {
            const speed = parseFloat(speedSelect.value);
            avatar.setSpeed(speed);
        });
    }

    // ── Play / Pause ──
    if (btnPlay) {
        btnPlay.addEventListener('click', () => {
            if (!avatar.isAnimating && currentSequence.length > 0) {
                avatar.playSequence(currentSequence);
                updatePlayIcon(true);
            } else if (avatar.isAnimating) {
                const isPaused = avatar.togglePause();
                updatePlayIcon(!isPaused);
            }
        });
    }

    // ── Replay ──
    if (btnReplay) {
        btnReplay.addEventListener('click', () => {
            if (currentSequence.length > 0) {
                avatar.playSequence(currentSequence);
                updatePlayIcon(true);
            }
        });
    }

    // ── Stop ──
    if (btnStop) {
        btnStop.addEventListener('click', () => {
            avatar.stop();
            timeline.setActive(-1);
            updatePlayIcon(false);
            setStatus('ready', 'Animasi dihentikan.');
        });
    }

    function updatePlayIcon(isPlaying) {
        if (!btnPlay) return;
        if (isPlaying) {
            btnPlay.innerHTML = '<i data-lucide="pause"></i>';
        } else {
            btnPlay.innerHTML = '<i data-lucide="play"></i>';
        }
        if (window.lucide) lucide.createIcons();
    }

    // ── Timeline & Avatar Events Sync ──
    avatar.onAnimationStart = () => {
        updatePlayIcon(true);
        setStatus('processing', 'Memperagakan bahasa isyarat...');
    };

    avatar.onAnimationWordChange = (index, item) => {
        timeline.setActive(index);
        setStatus('processing', `Gerakan: "${item.word}"`);
    };

    avatar.onAnimationProgress = (progress, index) => {
        timeline.updateProgress(index, progress);
    };

    avatar.onAnimationComplete = () => {
        updatePlayIcon(false);
        timeline.setActive(-1);
        setStatus('ready', 'Peragaan selesai.');
    };

    timeline.onSegmentClick = (index) => {
        avatar.playSpecificWord(index);
        updatePlayIcon(true);
    };

    // ── Example Chips Click ──
    exampleChips.forEach(chip => {
        chip.addEventListener('click', () => {
            inputEl.value = chip.textContent.trim();
            if (charCountEl) charCountEl.textContent = inputEl.value.length;
            processTranslation();
        });
    });

    // ── Translate Button ──
    if (btnTranslate) {
        btnTranslate.addEventListener('click', () => {
            processTranslation();
        });
    }

    // ── Translation Logic with Offline/Demo Fallback ──
    async function processTranslation() {
        const text = inputEl.value.trim();
        if (!text) {
            setStatus('error', 'Silakan ketik teks terlebih dahulu.');
            return;
        }

        setStatus('processing', 'Memproses kalimat...');
        btnTranslate.disabled = true;

        try {
            let result = null;
            try {
                result = await translator.translate(text, currentLanguage);
            } catch (apiError) {
                result = generateFallbackResult(text);
            }

            renderResults(result);

            const sequence = result.animation_sequence || [];
            currentSequence = sequence;

            if (sequence.length > 0) {
                timeline.build(sequence);
                avatar.playSequence(sequence);
                updatePlayIcon(true);
            } else {
                setStatus('error', 'Tidak ada kosakata yang ditemukan.');
            }

        } catch (err) {
            console.error(err);
            setStatus('error', err.message || 'Terjadi kesalahan saat menerjemahkan.');
        } finally {
            btnTranslate.disabled = false;
        }
    }

    // ── Local Fallback Generator ──
    function generateFallbackResult(text) {
        const rawWords = text.toLowerCase()
            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, ' ')
            .split(/\s+/)
            .filter(w => w.length > 0);

        const items = [];
        let i = 0;

        while (i < rawWords.length) {
            // Check 2-word phrase
            if (i + 1 < rawWords.length) {
                const phrase = `${rawWords[i]} ${rawWords[i + 1]}`;
                if (FALLBACK_DICTIONARY[phrase]) {
                    items.push({
                        word: phrase,
                        status: 'mapped',
                        description: FALLBACK_DICTIONARY[phrase].description,
                        animation: {
                            duration_ms: FALLBACK_DICTIONARY[phrase].duration_ms,
                            keyframe_data: FALLBACK_DICTIONARY[phrase].keyframe_data
                        }
                    });
                    i += 2;
                    continue;
                }
            }

            // Single word
            const single = rawWords[i];
            if (FALLBACK_DICTIONARY[single]) {
                items.push({
                    word: single,
                    status: 'mapped',
                    description: FALLBACK_DICTIONARY[single].description,
                    animation: {
                        duration_ms: FALLBACK_DICTIONARY[single].duration_ms,
                        keyframe_data: FALLBACK_DICTIONARY[single].keyframe_data
                    }
                });
            } else {
                items.push({
                    word: single,
                    status: 'unmapped',
                    description: 'Gerakan belum terdaftar',
                    animation: null
                });
            }
            i++;
        }

        const mappedCount = items.filter(it => it.status === 'mapped').length;
        const totalDuration = items.reduce((sum, it) => sum + (it.animation ? it.animation.duration_ms : 0), 0);

        return {
            input_text: text,
            total_words: items.length,
            translated_words: mappedCount,
            animation_sequence: items,
            status: mappedCount === items.length ? 'completed' : (mappedCount > 0 ? 'partial' : 'failed'),
            duration_ms: totalDuration
        };
    }

    // ── Render Results Panel ──
    function renderResults(result) {
        if (!resultPanel) return;

        resultPanel.style.display = 'block';
        if (statTotal) statTotal.textContent = result.total_words || 0;
        if (statMapped) statMapped.textContent = result.translated_words || 0;

        const durationSec = ((result.duration_ms || 0) / 1000).toFixed(1);
        if (statDuration) statDuration.textContent = `${durationSec}s`;

        if (wordMappingList) {
            wordMappingList.innerHTML = '';
            (result.animation_sequence || []).forEach(item => {
                const badge = document.createElement('div');
                badge.className = `word-badge ${item.status}`;
                badge.innerHTML = `
                    <span class="icon">${item.status === 'mapped' ? '✓' : '⚠'}</span>
                    <span>${item.word}</span>
                `;
                badge.title = item.description || (item.status === 'mapped' ? 'Tersedia' : 'Belum tersedia');
                wordMappingList.appendChild(badge);
            });
        }
    }

    // ── Status Helper ──
    function setStatus(type, msg) {
        if (statusDot) {
            statusDot.className = `status-dot ${type}`;
        }
        if (statusText) {
            statusText.textContent = msg;
        }
    }

    // ── Interactive Developer Sandbox & Live Coding Controls ──
    const sandboxButtons = document.querySelectorAll('.btn-sandbox');
    const liveCodeSnippet = document.getElementById('live-code-snippet');
    const btnCopyCode = document.getElementById('btn-copy-code');

    sandboxButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            const val = btn.dataset.val;
            const loc = btn.dataset.loc;
            const shape = btn.dataset.shape;

            let codeSnippet = '';

            // Highlight active button briefly
            sandboxButtons.forEach(b => b.classList.remove('active-sandbox'));
            btn.classList.add('active-sandbox');

            if (action === 'expr') {
                avatar.setExpression(val);
                codeSnippet = `// Mengatur ekspresi wajah BISINDO:\navatar.setExpression('${val}');`;
            } else if (action === 'mouth') {
                avatar.setMouth(val);
                codeSnippet = `// Mengatur bentuk mulut:\navatar.setMouth('${val}');`;
            } else if (action === 'blink') {
                avatar.blink();
                codeSnippet = `// Mengedipkan mata:\navatar.blink();`;
            } else if (action === 'nod') {
                avatar.nod(2, 0.9);
                codeSnippet = `// Menganggukkan kepala (BISINDO: Ya / Afirmasi):\navatar.nod(2, 0.9);`;
            } else if (action === 'shake') {
                avatar.shakeHead(2, 0.9);
                codeSnippet = `// Menggelengkan kepala (BISINDO: Tidak / Negasi):\navatar.shakeHead(2, 0.9);`;
            } else if (action === 'sign_thankyou') {
                avatar.signThankYou();
                codeSnippet = `// Gerakan isyarat BISINDO "Terima Kasih":\n// 1. Letakkan telapak tangan dominan menyentuh dagu\n// 2. Kemudian gerakkan tangan ke arah depan dan bawah menuju lawan bicara\navatar.signThankYou();`;
            } else if (action === 'sign_eat') {
                avatar.signEat();
                codeSnippet = `// Gerakan isyarat BISINDO "Makan":\n// Tangan tepat di depan mulut menyuap sambil mengunyah nikmat:\navatar.signEat();`;
            } else if (action === 'hand') {
                if (loc === 'chin') {
                    avatar.setExpression('senang');
                    avatar.poseHand('right', 'chin', 'flat', 0.4);
                    codeSnippet = `// Tahap 1 Terima Kasih: Telapak tangan dominan di depan muka menyentuh tepat di bawah dagu\navatar.setExpression('senang');\navatar.poseHand('right', 'chin', 'flat', 0.4);`;
                } else if (loc === 'front_down') {
                    avatar.nod(1, 0.6);
                    avatar.poseHand('right', 'front_down', 'flat', 0.5);
                    codeSnippet = `// Tahap 2 Terima Kasih: Gerakkan tangan ke arah depan dan bawah menuju lawan bicara\navatar.nod(1, 0.6);\navatar.poseHand('right', 'front_down', 'flat', 0.5);`;
                } else if (loc === 'mouth' && shape === 'pinch') {
                    avatar.setMouth({ open: 0.5, smile: 0.4 }, 0.2);
                    avatar.poseHand('right', 'mouth', 'pinch', 0.4);
                    codeSnippet = `// Tangan di depan mulut menyuap (makan) sambil membuka mulut:\navatar.setMouth({ open: 0.5, smile: 0.4 });\navatar.poseHand('right', 'mouth', 'pinch');`;
                } else {
                    avatar.poseHand('right', loc, shape || 'open');
                    codeSnippet = `// Menggerakkan tangan ke target '${loc}' dengan bentuk jari '${shape || 'open'}':\navatar.poseHand('right', '${loc}', '${shape || 'open'}');`;
                }
            } else if (action === 'skin') {
                avatar.setSkinTone(val);
                codeSnippet = `// Mengatur warna kulit muka menjadi putih bersih:\navatar.setSkinTone('${val}');`;
            }

            if (liveCodeSnippet && codeSnippet) {
                liveCodeSnippet.textContent = codeSnippet;
            }
        });
    });

    if (btnCopyCode && liveCodeSnippet) {
        btnCopyCode.addEventListener('click', () => {
            navigator.clipboard.writeText(liveCodeSnippet.textContent)
                .then(() => {
                    const originalHtml = btnCopyCode.innerHTML;
                    btnCopyCode.innerHTML = '<i data-lucide="check"></i> Tersalin!';
                    if (window.lucide) lucide.createIcons();
                    setTimeout(() => {
                        btnCopyCode.innerHTML = originalHtml;
                        if (window.lucide) lucide.createIcons();
                    }, 2000);
                })
                .catch(() => {});
        });
    }

    // ── Check URL parameters ──
    const urlParams = new URLSearchParams(window.location.search);
    const initialParam = urlParams.get('word') || urlParams.get('text');
    if (initialParam && inputEl) {
        inputEl.value = decodeURIComponent(initialParam);
        if (charCountEl) charCountEl.textContent = inputEl.value.length;
    }

    // Auto-translate initial text
    setTimeout(() => {
        if (inputEl && inputEl.value.trim()) {
            processTranslation();
        }
    }, 600);
});
