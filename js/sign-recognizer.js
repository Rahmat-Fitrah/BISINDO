/**
 * SignTo3D — BISINDO Sign Language Recognizer & Studio Integration
 *
 * Modul pengenalan bahasa isyarat berbasis data 21 landmark + analisis perubahan posisi tangan
 * yang dikirim oleh HandMotionSensor (js/hand-sensor.js).
 *
 * Terintegrasi secara opsional & non-intrusif dengan AvatarController (window.avatar)
 * dan Studio Penerjemah (#translate-input) tanpa mengubah arsitektur utama website.
 */

(function (global) {
    'use strict';

    const SHAPE_LABELS_ID = {
        open: 'Telapak Terbuka',
        flat: 'Telapak Rata',
        point: 'Jari Telunjuk',
        pinch: 'Jari Menguncup',
        fist: 'Mengepal',
        cup: 'Bentuk Gelas (C)',
        thumb_up: 'Jempol Atas',
        v: 'Dua Jari (V)'
    };

    const ZONE_LABELS_ID = {
        head_face: 'Area Kepala/Wajah',
        mouth_chin: 'Area Mulut/Dagu',
        chest: 'Area Dada',
        lower: 'Area Bawah'
    };

    class BisindoSignRecognizer {
        constructor(options = {}) {
            this.windowMs = options.windowMs || 950;
            this.stickyMs = options.stickyMs || 1500;
            this.history = {
                Right: [],
                Left: []
            };
            this.voteBuffer = [];
            this.maxVotes = 6;
            this.lastConfirmed = null;
            this.lastConfirmedAt = 0;
        }

        reset() {
            this.history.Right = [];
            this.history.Left = [];
            this.voteBuffer = [];
            this.lastConfirmed = null;
            this.lastConfirmedAt = 0;
        }

        /**
         * Menerima paket landmark dari HandMotionSensor dan menganalisis gerakan isyarat BISINDO
         * @param {Object} framePacket
         * @returns {Object}
         */
        processFrame(framePacket) {
            const now = framePacket?.timestamp || performance.now();

            if (!framePacket || !framePacket.active || !framePacket.hands || framePacket.hands.length === 0) {
                this._pruneHistory(now);
                return {
                    handsSummary: { Right: null, Left: null },
                    detection: this._getStickyOrNull(now)
                };
            }

            // Simpan riwayat posisi & bentuk tangan untuk analisis perubahan posisi
            for (const hand of framePacket.hands) {
                const list = this.history[hand.handedness] || (this.history[hand.handedness] = []);
                list.push({
                    t: now,
                    x: hand.palmCenter.x,
                    y: hand.palmCenter.y,
                    vx: hand.motion.vx,
                    vy: hand.motion.vy,
                    speed: hand.motion.speed,
                    shape: hand.handShape,
                    zone: hand.zone,
                    extendedCount: hand.extendedCount,
                    landmarks: hand.landmarks
                });
            }
            this._pruneHistory(now);

            const handsSummary = {
                Right: null,
                Left: null
            };

            const trajectories = {};
            for (const hand of framePacket.hands) {
                const traj = this._analyzeTrajectory(hand.handedness);
                trajectories[hand.handedness] = traj;
                handsSummary[hand.handedness] = {
                    sideLabel: hand.sideLabel,
                    shape: hand.handShape,
                    shapeLabel: SHAPE_LABELS_ID[hand.handShape] || hand.handShape,
                    zone: hand.zone,
                    zoneLabel: ZONE_LABELS_ID[hand.zone] || hand.zone,
                    extendedCount: hand.extendedCount,
                    direction: hand.motion.direction,
                    speed: hand.motion.speed
                };
            }

            const candidate = this._evaluateRules(framePacket.hands, trajectories);
            const confirmed = this._stabilizeDetection(candidate, now);

            return {
                handsSummary,
                detection: confirmed || this._getStickyOrNull(now)
            };
        }

        _pruneHistory(now) {
            for (const side of ['Right', 'Left']) {
                this.history[side] = this.history[side].filter(item => (now - item.t) <= this.windowMs);
            }
        }

        _analyzeTrajectory(side) {
            const pts = this.history[side];
            if (!pts || pts.length < 2) {
                return {
                    samples: pts ? pts.length : 0,
                    dxNet: 0,
                    dyNet: 0,
                    xRange: 0,
                    yRange: 0,
                    xOscillations: 0,
                    yOscillations: 0,
                    avgSpeed: 0,
                    startY: pts?.[0]?.y ?? 0.5,
                    endY: pts?.[0]?.y ?? 0.5,
                    startZone: pts?.[0]?.zone ?? 'chest'
                };
            }

            const first = pts[0];
            const last = pts[pts.length - 1];

            let minX = first.x;
            let maxX = first.x;
            let minY = first.y;
            let maxY = first.y;
            let speedSum = 0;
            let xOscillations = 0;
            let yOscillations = 0;
            let lastSignX = 0;
            let lastSignY = 0;

            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                if (p.x < minX) minX = p.x;
                if (p.x > maxX) maxX = p.x;
                if (p.y < minY) minY = p.y;
                if (p.y > maxY) maxY = p.y;
                speedSum += p.speed;

                if (i > 0) {
                    const stepDx = p.x - pts[i - 1].x;
                    const stepDy = p.y - pts[i - 1].y;
                    if (Math.abs(stepDx) > 0.008) {
                        const signX = stepDx > 0 ? 1 : -1;
                        if (lastSignX !== 0 && signX !== lastSignX) {
                            xOscillations++;
                        }
                        lastSignX = signX;
                    }
                    if (Math.abs(stepDy) > 0.008) {
                        const signY = stepDy > 0 ? 1 : -1;
                        if (lastSignY !== 0 && signY !== lastSignY) {
                            yOscillations++;
                        }
                        lastSignY = signY;
                    }
                }
            }

            return {
                samples: pts.length,
                dxNet: last.x - first.x,
                dyNet: last.y - first.y,
                xRange: maxX - minX,
                yRange: maxY - minY,
                xOscillations,
                yOscillations,
                avgSpeed: speedSum / pts.length,
                startY: first.y,
                endY: last.y,
                startZone: first.zone
            };
        }

        /**
         * Aturan pengenalan isyarat BISINDO berdasarkan kombinasi bentuk jari, posisi, dan perubahan gerak
         */
        _evaluateRules(hands, trajectories) {
            const matches = [];

            // ── Aturan 2 Tangan ──
            if (hands.length === 2) {
                const h1 = hands[0];
                const h2 = hands[1];
                const t1 = trajectories[h1.handedness];
                const t2 = trajectories[h2.handedness];

                // 1. TEMAN: kedua telunjuk saling berdekatan di dada
                if (h1.handShape === 'point' && h2.handShape === 'point') {
                    const tipDist = Math.hypot(
                        h1.landmarks[8].x - h2.landmarks[8].x,
                        h1.landmarks[8].y - h2.landmarks[8].y
                    );
                    if (tipDist < 0.24) {
                        matches.push({
                            word: 'teman',
                            label: 'Teman',
                            confidence: 0.9,
                            isDynamic: false,
                            motionDesc: 'Kedua jari telunjuk berdekatan di depan dada'
                        });
                    }
                }

                // 2. APA: kedua tangan terbuka melebar / berosilasi di tengah
                if (
                    (h1.handShape === 'open' || h1.handShape === 'flat') &&
                    (h2.handShape === 'open' || h2.handShape === 'flat')
                ) {
                    const handsGap = Math.abs(h1.palmCenter.x - h2.palmCenter.x);
                    const avgSpeed = (t1.avgSpeed + t2.avgSpeed) / 2;
                    if (handsGap > 0.38 && avgSpeed > 0.14) {
                        matches.push({
                            word: 'apa',
                            label: 'Apa',
                            confidence: 0.86,
                            isDynamic: true,
                            motionDesc: 'Kedua telapak tangan terbuka bergerak ke samping'
                        });
                    } else if (h1.palmCenter.y >= 0.45 && h2.palmCenter.y >= 0.45) {
                        // 3. TOLONG: kedua tangan terbuka di depan dada/bawah
                        matches.push({
                            word: 'tolong',
                            label: 'Tolong',
                            confidence: 0.84,
                            isDynamic: false,
                            motionDesc: 'Kedua telapak tangan terbuka di depan dada'
                        });
                    }
                }
            }

            // ── Aturan 1 Tangan (Kanan atau Kiri) ──
            const primary = hands.find(h => h.handedness === 'Right') || hands[0];
            const traj = trajectories[primary.handedness];
            const shape = primary.handShape;
            const zone = primary.zone;
            const cx = primary.palmCenter.x;
            const cy = primary.palmCenter.y;

            // 4. TERIMA KASIH (Dinamis): Telapak rata/terbuka turun dari area dagu/mulut ke bawah
            if (
                (shape === 'flat' || shape === 'open') &&
                traj.samples >= 4 &&
                traj.startY < 0.56 &&
                traj.dyNet > 0.10 &&
                primary.motion.vy > 0.06
            ) {
                matches.push({
                    word: 'terima kasih',
                    label: 'Terima Kasih',
                    confidence: Math.min(0.96, 0.78 + traj.dyNet),
                    isDynamic: true,
                    motionDesc: 'Telapak tangan bergerak turun dari dagu ke depan-bawah'
                });
            }

            // 5. HALO (Dinamis): Tangan terbuka melambai (perubahan arah kiri-kanan)
            if (
                (shape === 'open' || shape === 'flat') &&
                cy < 0.68 &&
                (traj.xOscillations >= 1 || (traj.xRange > 0.11 && traj.avgSpeed > 0.22))
            ) {
                matches.push({
                    word: 'halo',
                    label: 'Halo',
                    confidence: Math.min(0.95, 0.78 + Math.min(0.17, traj.xRange)),
                    isDynamic: true,
                    motionDesc: 'Tangan terbuka melambai (gerak bolak-balik kiri-kanan)'
                });
            }

            // 6. MAKAN: Jari menguncup (pinch) dekat mulut/wajah
            if (shape === 'pinch' && cy >= 0.22 && cy <= 0.60 && cx >= 0.25 && cx <= 0.75) {
                const dynamicBonus = traj.yOscillations >= 1 ? 0.1 : 0;
                matches.push({
                    word: 'makan',
                    label: 'Makan',
                    confidence: 0.85 + dynamicBonus,
                    isDynamic: traj.yOscillations >= 1,
                    motionDesc: traj.yOscillations >= 1
                        ? 'Jari menguncup menyuap berulang di depan mulut'
                        : 'Jari menguncup (pinch) berada di depan mulut'
                });
            }

            // 7. MINUM: Bentuk gelas (cup) di area mulut/dagu
            if (shape === 'cup' && cy >= 0.24 && cy <= 0.62 && cx >= 0.25 && cx <= 0.75) {
                matches.push({
                    word: 'minum',
                    label: 'Minum',
                    confidence: 0.84,
                    isDynamic: false,
                    motionDesc: 'Tangan memegang gelas (C-shape) di depan mulut'
                });
            }

            // 8. PAHAM: Telunjuk di area dahi/pelipis
            if (shape === 'point' && zone === 'head_face') {
                matches.push({
                    word: 'paham',
                    label: 'Paham',
                    confidence: 0.86,
                    isDynamic: false,
                    motionDesc: 'Jari telunjuk berada di area dahi atau pelipis'
                });
            }

            // 9. SAYA vs KAMU: Telunjuk di dada (Saya) vs telunjuk ruang tengah/depan (Kamu)
            if (shape === 'point' && zone !== 'head_face') {
                if (cy >= 0.54 && cx >= 0.34 && cx <= 0.66 && traj.avgSpeed < 0.35) {
                    matches.push({
                        word: 'saya',
                        label: 'Saya',
                        confidence: 0.84,
                        isDynamic: false,
                        motionDesc: 'Jari telunjuk menunjuk ke arah dada'
                    });
                } else if (traj.avgSpeed < 0.40) {
                    matches.push({
                        word: 'kamu',
                        label: 'Kamu',
                        confidence: 0.80,
                        isDynamic: false,
                        motionDesc: 'Jari telunjuk mengarah ke depan lawan bicara'
                    });
                }
            }

            // 10. MAAF: Kepalan tangan di depan dada
            if (shape === 'fist' && cy >= 0.45 && cx >= 0.25 && cx <= 0.75) {
                const moving = traj.avgSpeed > 0.12 || traj.xRange > 0.04;
                matches.push({
                    word: 'maaf',
                    label: 'Maaf',
                    confidence: moving ? 0.89 : 0.79,
                    isDynamic: moving,
                    motionDesc: moving
                        ? 'Tangan mengepal memutar/bergerak di depan dada'
                        : 'Tangan mengepal di depan dada'
                });
            }

            // 11. TIDUR: Telapak rata/terbuka tenang di samping pipi/kepala
            if (
                (shape === 'flat' || shape === 'open') &&
                cy < 0.46 &&
                (cx < 0.38 || cx > 0.62) &&
                traj.avgSpeed < 0.16
            ) {
                matches.push({
                    word: 'tidur',
                    label: 'Tidur',
                    confidence: 0.82,
                    isDynamic: false,
                    motionDesc: 'Telapak tangan menempel tenang di samping pipi'
                });
            }

            // 12. BAGUS / BAIK: Jempol ke atas
            if (shape === 'thumb_up' && traj.avgSpeed < 0.28) {
                matches.push({
                    word: 'bagus',
                    label: 'Bagus / Baik',
                    confidence: 0.88,
                    isDynamic: false,
                    motionDesc: 'Ibu jari terangkat (tanda baik/setuju)'
                });
            }

            // 13. DUA / DAMAI: Pose V
            if (shape === 'v' && traj.avgSpeed < 0.28) {
                matches.push({
                    word: 'damai',
                    label: 'Dua / Damai',
                    confidence: 0.85,
                    isDynamic: false,
                    motionDesc: 'Dua jari (telunjuk & tengah) terbuka membentuk V'
                });
            }

            if (matches.length === 0) return null;

            matches.sort((a, b) => b.confidence - a.confidence);
            return matches[0];
        }

        _stabilizeDetection(candidate, now) {
            if (!candidate) {
                if (this.voteBuffer.length > 0) {
                    this.voteBuffer.shift();
                }
                return null;
            }

            // Gerakan dinamis berkepercayaan tinggi langsung dikonfirmasi agar responsif
            if (candidate.isDynamic && candidate.confidence >= 0.84) {
                this.lastConfirmed = { ...candidate, timestamp: now };
                this.lastConfirmedAt = now;
                this.voteBuffer = [candidate.word, candidate.word, candidate.word];
                return this.lastConfirmed;
            }

            this.voteBuffer.push(candidate.word);
            if (this.voteBuffer.length > this.maxVotes) {
                this.voteBuffer.shift();
            }

            const count = this.voteBuffer.filter(w => w === candidate.word).length;
            if (count >= 3) {
                this.lastConfirmed = { ...candidate, timestamp: now };
                this.lastConfirmedAt = now;
                return this.lastConfirmed;
            }

            return null;
        }

        _getStickyOrNull(now) {
            if (this.lastConfirmed && (now - this.lastConfirmedAt) <= this.stickyMs) {
                return this.lastConfirmed;
            }
            return null;
        }
    }

    /**
     * Pengendali UI Panel Sensor & Jembatan Integrasi dengan Avatar 3D & Studio Input
     */
    class HandSensorIntegration {
        constructor() {
            this.btnStart = document.getElementById('btn-sensor-start');
            this.btnStop = document.getElementById('btn-sensor-stop');
            this.video = document.getElementById('sensor-video');
            this.canvas = document.getElementById('sensor-canvas');
            this.placeholder = document.getElementById('sensor-placeholder');
            this.statusDot = document.getElementById('sensor-status-dot');
            this.statusBadge = document.getElementById('sensor-status-badge');
            this.statusText = document.getElementById('sensor-status-text');
            this.fpsBadge = document.getElementById('sensor-fps-badge');

            this.rightHandStateEl = document.getElementById('sensor-right-hand');
            this.leftHandStateEl = document.getElementById('sensor-left-hand');
            this.detectedSignEl = document.getElementById('sensor-detected-sign');
            this.confidenceEl = document.getElementById('sensor-confidence');
            this.motionDetailEl = document.getElementById('sensor-motion-detail');
            this.liveRegionEl = document.getElementById('sensor-live-region');

            this.syncAvatarCheckbox = document.getElementById('sensor-sync-avatar');
            this.btnPlayAvatar = document.getElementById('btn-sensor-play-avatar');
            this.btnAddText = document.getElementById('btn-sensor-add-text');
            this.btnClearText = document.getElementById('btn-sensor-clear-text');
            this.btnOpenStudio = document.getElementById('btn-sensor-open-studio');
            this.sentenceInput = document.getElementById('sensor-sentence-input');
            this.recentListEl = document.getElementById('sensor-recent-signs');

            if (!this.btnStart || !this.video || !this.canvas) {
                return; // Halaman tidak memiliki panel sensor
            }

            this.recognizer = new BisindoSignRecognizer();
            this.sensor = new global.HandMotionSensor({
                videoElement: this.video,
                canvasElement: this.canvas,
                maxNumHands: 2,
                onStatusChange: (state, msg) => this._handleStatusChange(state, msg),
                onResults: (packet) => this._handleSensorResults(packet),
                onError: (err) => this._handleSensorError(err)
            });

            this.currentDetection = null;
            this.recentWords = [];
            this.lastAvatarTriggerWord = null;
            this.lastAvatarTriggerTime = 0;
            this.lastLiveAnnouncement = '';
            this.lastAnnounceTime = 0;

            this._bindEvents();
        }

        _bindEvents() {
            this.btnStart.addEventListener('click', () => this.start());
            if (this.btnStop) {
                this.btnStop.addEventListener('click', () => this.stop());
            }

            if (this.btnPlayAvatar) {
                this.btnPlayAvatar.addEventListener('click', () => {
                    if (this.currentDetection) {
                        this._triggerAvatarSign(this.currentDetection.word, true);
                    }
                });
            }

            if (this.btnAddText) {
                this.btnAddText.addEventListener('click', () => {
                    if (this.currentDetection) {
                        this._appendWordToStudioInput(this.currentDetection.word);
                    }
                });
            }

            if (this.btnClearText && this.sentenceInput) {
                this.btnClearText.addEventListener('click', () => {
                    this.sentenceInput.value = '';
                });
            }

            if (this.btnOpenStudio) {
                this.btnOpenStudio.addEventListener('click', () => {
                    const sentence = this.sentenceInput ? this.sentenceInput.value.trim() : '';
                    const targetText = sentence || (this.currentDetection ? this.currentDetection.word : '');
                    if (targetText) {
                        window.location.href = `studio.html?text=${encodeURIComponent(targetText)}`;
                    } else {
                        window.location.href = 'studio.html';
                    }
                });
            }
        }

        async start() {
            this.btnStart.disabled = true;
            if (this.btnStop) this.btnStop.disabled = false;
            this.recognizer.reset();
            const ok = await this.sensor.start();
            if (!ok) {
                this.btnStart.disabled = false;
                if (this.btnStop) this.btnStop.disabled = true;
            }
        }

        stop() {
            this.sensor.stop();
            this.recognizer.reset();
            this.currentDetection = null;
            this.btnStart.disabled = false;
            if (this.btnStop) this.btnStop.disabled = true;
            this._resetDetectionUI();
        }

        _handleStatusChange(state, msg) {
            if (this.statusDot) {
                this.statusDot.className = `sensor-dot ${state}`;
            }

            if (this.statusBadge) {
                if (state === 'active') {
                    this.statusBadge.textContent = 'Aktif';
                    this.statusBadge.className = 'sensor-state-pill active';
                } else if (state === 'loading') {
                    this.statusBadge.textContent = 'Memuat...';
                    this.statusBadge.className = 'sensor-state-pill loading';
                } else if (state === 'error') {
                    this.statusBadge.textContent = 'Bermasalah';
                    this.statusBadge.className = 'sensor-state-pill error';
                } else {
                    this.statusBadge.textContent = 'Tidak Aktif';
                    this.statusBadge.className = 'sensor-state-pill inactive';
                }
            }

            if (this.statusText) {
                this.statusText.textContent = msg;
            }

            if (this.placeholder) {
                this.placeholder.style.display = state === 'active' ? 'none' : 'flex';
            }

            if (state === 'active') {
                this.btnStart.disabled = true;
                if (this.btnStop) this.btnStop.disabled = false;
            } else if (state === 'inactive' || state === 'error') {
                this.btnStart.disabled = false;
                if (this.btnStop) this.btnStop.disabled = true;
            }
        }

        _handleSensorError(err) {
            console.warn('[HandMotionSensor]', err.message);
            if (this.fpsBadge) {
                this.fpsBadge.textContent = '0 FPS';
            }
        }

        _handleSensorResults(packet) {
            if (this.fpsBadge) {
                this.fpsBadge.textContent = packet.active
                    ? `${packet.fps} FPS • ${packet.handsCount} Tangan`
                    : '0 FPS';
            }

            const { handsSummary, detection } = this.recognizer.processFrame(packet);

            this._updateHandStateUI(this.rightHandStateEl, 'Tangan Kanan', handsSummary.Right);
            this._updateHandStateUI(this.leftHandStateEl, 'Tangan Kiri', handsSummary.Left);

            if (detection) {
                this.currentDetection = detection;
                const pct = Math.round(detection.confidence * 100);
                if (this.detectedSignEl) {
                    this.detectedSignEl.textContent = detection.label;
                    this.detectedSignEl.classList.add('has-detection');
                }
                if (this.confidenceEl) {
                    this.confidenceEl.textContent = `${pct}% akurat`;
                }
                if (this.motionDetailEl) {
                    this.motionDetailEl.textContent = detection.motionDesc;
                }
                if (this.btnPlayAvatar) this.btnPlayAvatar.disabled = false;
                if (this.btnAddText) this.btnAddText.disabled = false;

                this._recordRecentWord(detection);
                this._announcePolite(`Isyarat terdeteksi: ${detection.label}`);

                // Sinkronisasi opsional dengan Avatar 3D jika diaktifkan & avatar sedang idle
                if (this.syncAvatarCheckbox && this.syncAvatarCheckbox.checked) {
                    this._triggerAvatarSign(detection.word, false);
                }
            } else if (packet.active && packet.handsCount === 0) {
                if (this.detectedSignEl) {
                    this.detectedSignEl.textContent = 'Arahkan tangan ke kamera...';
                    this.detectedSignEl.classList.remove('has-detection');
                }
                if (this.confidenceEl) {
                    this.confidenceEl.textContent = '—';
                }
                if (this.motionDetailEl) {
                    this.motionDetailEl.textContent = 'Menunggu deteksi 21 titik landmark tangan.';
                }
            } else if (packet.active && packet.handsCount > 0) {
                const activeHand = handsSummary.Right || handsSummary.Left;
                if (this.detectedSignEl && !this.currentDetection) {
                    this.detectedSignEl.textContent = 'Menganalisis gerakan...';
                    this.detectedSignEl.classList.remove('has-detection');
                }
                if (this.motionDetailEl && activeHand && !this.currentDetection) {
                    this.motionDetailEl.textContent = `${activeHand.shapeLabel} di ${activeHand.zoneLabel} (${activeHand.direction})`;
                }
            }
        }

        _updateHandStateUI(el, label, summary) {
            if (!el) return;
            if (!summary) {
                el.innerHTML = `<span class="hand-name">${label}:</span> <span class="hand-val muted">Tidak terdeteksi</span>`;
                el.classList.remove('detected');
                return;
            }
            const dirText = summary.direction !== 'diam' ? ` • Gerak ${summary.direction}` : ' • Stabil';
            el.innerHTML = `<span class="hand-name">${label}:</span> <span class="hand-val">${summary.shapeLabel} (${summary.extendedCount} jari)${dirText}</span>`;
            el.classList.add('detected');
        }

        _resetDetectionUI() {
            if (this.fpsBadge) this.fpsBadge.textContent = '0 FPS';
            this._updateHandStateUI(this.rightHandStateEl, 'Tangan Kanan', null);
            this._updateHandStateUI(this.leftHandStateEl, 'Tangan Kiri', null);

            if (this.detectedSignEl) {
                this.detectedSignEl.textContent = 'Belum ada deteksi';
                this.detectedSignEl.classList.remove('has-detection');
            }
            if (this.confidenceEl) this.confidenceEl.textContent = '—';
            if (this.motionDetailEl) {
                this.motionDetailEl.textContent = 'Klik "Mulai Sensor" untuk mendeteksi gerakan tangan secara real-time.';
            }
            if (this.btnPlayAvatar) this.btnPlayAvatar.disabled = true;
            if (this.btnAddText) this.btnAddText.disabled = true;
        }

        _recordRecentWord(detection) {
            if (!this.recentListEl) return;
            const last = this.recentWords[0];
            if (last && last.word === detection.word) return;

            this.recentWords.unshift({ word: detection.word, label: detection.label });
            if (this.recentWords.length > 5) {
                this.recentWords.pop();
            }

            this.recentListEl.innerHTML = '';
            this.recentWords.forEach(item => {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'sensor-recent-chip';
                chip.textContent = item.label;
                chip.addEventListener('click', () => {
                    if (global.avatar) {
                        this._triggerAvatarSign(item.word, true);
                    } else {
                        this._appendWordToStudioInput(item.word);
                    }
                });
                this.recentListEl.appendChild(chip);
            });
        }

        _announcePolite(text) {
            if (!this.liveRegionEl) return;
            const now = performance.now();
            if (text === this.lastLiveAnnouncement && (now - this.lastAnnounceTime) < 3000) {
                return;
            }
            if ((now - this.lastAnnounceTime) < 1200) return;

            this.lastLiveAnnouncement = text;
            this.lastAnnounceTime = now;
            this.liveRegionEl.textContent = text;
        }

        /**
         * Memperagakan gerakan hasil deteksi pada Avatar 3D yang sudah ada tanpa merusak alur timeline
         */
        _triggerAvatarSign(word, force) {
            const avatar = global.avatar;
            if (!avatar) return;

            const now = performance.now();
            if (!force) {
                if (avatar.isAnimating) return;
                if (this.lastAvatarTriggerWord === word && (now - this.lastAvatarTriggerTime) < 2400) {
                    return;
                }
            }

            this.lastAvatarTriggerWord = word;
            this.lastAvatarTriggerTime = now;

            const prevComplete = avatar.onAnimationComplete;
            const restoreCallback = () => {
                avatar.onAnimationComplete = prevComplete;
                if (typeof prevComplete === 'function') {
                    prevComplete();
                }
            };

            switch (word) {
                case 'terima kasih':
                    avatar.signThankYou({ onComplete: restoreCallback });
                    break;
                case 'makan':
                    avatar.signEat({ onComplete: restoreCallback });
                    break;
                case 'halo':
                    avatar.setExpression('senang');
                    avatar.poseHand('right', 'wave_high', 'open', 0.45);
                    break;
                case 'minum':
                    avatar.setMouth('o');
                    avatar.poseHand('right', 'mouth', 'cup', 0.45);
                    break;
                case 'saya':
                    avatar.setExpression('senang');
                    avatar.poseHand('right', 'chest', 'point', 0.4);
                    break;
                case 'kamu':
                    avatar.setExpression('netral');
                    avatar.poseHand('right', 'neutral_front', 'point', 0.4);
                    break;
                case 'maaf':
                    avatar.setExpression('sedih');
                    avatar.poseHand('right', 'chest', 'fist', 0.45);
                    break;
                case 'tolong':
                    avatar.setExpression('netral');
                    avatar.poseBothHands('chest', 'chest', 'open', 'open', 0.45);
                    break;
                case 'apa':
                    avatar.setExpression('tanya_wh');
                    avatar.poseBothHands('neutral_front', 'neutral_front', 'open', 'open', 0.45);
                    break;
                case 'teman':
                    avatar.setExpression('senang');
                    avatar.poseBothHands('chest', 'chest', 'point', 'point', 0.45);
                    break;
                case 'paham':
                    avatar.setExpression('senang');
                    avatar.nod(1, 0.5);
                    avatar.poseHand('right', 'temple', 'point', 0.45);
                    break;
                case 'tidur':
                    avatar.setExpression('netral');
                    avatar.poseHand('right', 'cheek', 'flat', 0.45);
                    break;
                case 'bagus':
                    avatar.setExpression('senang');
                    avatar.poseHand('right', 'neutral_front', 'thumb_up', 0.4);
                    break;
                case 'damai':
                    avatar.setExpression('senang');
                    avatar.poseHand('right', 'neutral_front', 'v', 0.4);
                    break;
                default:
                    break;
            }
        }

        _appendWordToStudioInput(word) {
            const inputEl = this.sentenceInput || document.getElementById('translate-input');
            const charCountEl = document.getElementById('char-count');
            if (!inputEl) return;

            const current = inputEl.value.trim();
            const nextVal = current ? `${current} ${word}` : word;
            if (nextVal.length <= 500) {
                inputEl.value = nextVal;
                if (charCountEl) {
                    charCountEl.textContent = nextVal.length;
                }
                inputEl.focus();
            }
        }
    }

    global.BisindoSignRecognizer = BisindoSignRecognizer;
    global.HandSensorIntegration = HandSensorIntegration;

    document.addEventListener('DOMContentLoaded', () => {
        global.handSensorApp = new HandSensorIntegration();
    });
})(window);
