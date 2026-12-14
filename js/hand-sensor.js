/**
 * SignTo3D — Hand Motion Sensor Module
 *
 * Modul sensor gerakan tangan berbasis MediaPipe Hand Landmarker (21 landmark, hingga 2 tangan).
 * Terpisah dari sistem utama agar tidak mengganggu alur kerja studio yang sudah ada.
 *
 * Tugas utama modul:
 * 1. Meminta izin dan mengakses kamera perangkat (getUserMedia).
 * 2. Mendeteksi hingga 2 tangan beserta 21 titik landmark per tangan secara real-time.
 * 3. Menampilkan visualisasi titik landmark & koneksi sendi pada canvas overlay.
 * 4. Melacak posisi, bentuk jari, tangan kiri/kanan, dan perubahan posisi (kecepatan/arah).
 * 5. Mengirimkan paket data landmark ke modul pengenalan bahasa isyarat melalui callback.
 */

(function (global) {
    'use strict';

    const HAND_CONNECTIONS = [
        [0, 1], [1, 2], [2, 3], [3, 4],       // Ibu jari
        [0, 5], [5, 6], [6, 7], [7, 8],       // Telunjuk
        [0, 9], [9, 10], [10, 11], [11, 12],  // Jari tengah
        [0, 13], [13, 14], [14, 15], [15, 16],// Jari manis
        [0, 17], [17, 18], [18, 19], [19, 20],// Kelingking
        [5, 9], [9, 13], [13, 17]             // Telapak tangan
    ];

    const FINGERTIP_INDICES = new Set([4, 8, 12, 16, 20]);

    const TASKS_VISION_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
    const TASKS_VISION_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
    const HAND_LANDMARKER_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task';

    class HandMotionSensor {
        /**
         * @param {Object} options
         * @param {HTMLVideoElement|string} options.videoElement
         * @param {HTMLCanvasElement|string} options.canvasElement
         * @param {number} [options.maxNumHands=2]
         * @param {number} [options.minDetectionConfidence=0.55]
         * @param {number} [options.minPresenceConfidence=0.55]
         * @param {number} [options.minTrackingConfidence=0.55]
         * @param {boolean} [options.mirror=true]
         * @param {Function} [options.onStatusChange]
         * @param {Function} [options.onResults]
         * @param {Function} [options.onError]
         */
        constructor(options = {}) {
            this.video = typeof options.videoElement === 'string'
                ? document.getElementById(options.videoElement)
                : options.videoElement;
            this.canvas = typeof options.canvasElement === 'string'
                ? document.getElementById(options.canvasElement)
                : options.canvasElement;
            this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

            this.maxNumHands = options.maxNumHands || 2;
            this.minDetectionConfidence = options.minDetectionConfidence ?? 0.55;
            this.minPresenceConfidence = options.minPresenceConfidence ?? 0.55;
            this.minTrackingConfidence = options.minTrackingConfidence ?? 0.55;
            this.mirror = options.mirror !== false;

            this.onStatusChange = typeof options.onStatusChange === 'function' ? options.onStatusChange : null;
            this.onResults = typeof options.onResults === 'function' ? options.onResults : null;
            this.onError = typeof options.onError === 'function' ? options.onError : null;

            this.handLandmarker = null;
            this.stream = null;
            this.isActive = false;
            this.isStarting = false;
            this.rafId = null;
            this.lastVideoTime = -1;
            this.lastProcessTime = 0;

            // Offscreen canvas for mirrored selfie-consistent inference
            this.workCanvas = document.createElement('canvas');
            this.workCtx = this.workCanvas.getContext('2d', { willReadFrequently: false });

            // Previous frame hand state for velocity & movement tracking
            this.prevHands = {
                Right: null,
                Left: null
            };

            // FPS measurement
            this._fpsCounter = 0;
            this._fpsLastTick = performance.now();
            this.currentFps = 0;

            this._handleBeforeUnload = () => this.stop();
        }

        /**
         * Memulai kamera dan sensor deteksi tangan MediaPipe
         */
        async start() {
            if (this.isActive || this.isStarting) return true;
            if (!this.video || !this.canvas || !this.ctx) {
                this._emitError(new Error('Elemen video atau canvas sensor tidak ditemukan.'));
                return false;
            }

            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                this._emitError(new Error('Browser atau koneksi saat ini tidak mendukung akses kamera (gunakan localhost atau HTTPS).'));
                return false;
            }

            this.isStarting = true;
            this._setStatus('loading', 'Meminta izin akses kamera...');

            try {
                // 1. Minta izin kamera pengguna
                this.stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: 'user',
                        width: { ideal: 640 },
                        height: { ideal: 480 }
                    },
                    audio: false
                });

                this.video.srcObject = this.stream;
                this.video.playsInline = true;
                this.video.muted = true;
                await this.video.play();

                this._syncCanvasDimensions();

                // 2. Muat model MediaPipe Hand Landmarker (lazy load agar tidak membebani page load awal)
                if (!this.handLandmarker) {
                    this._setStatus('loading', 'Memuat model sensor MediaPipe (21 landmark)...');
                    await this._initMediaPipeLandmarker();
                }

                // Cek apakah user membatalkan saat model masih loading
                if (!this.isStarting) {
                    this.stop();
                    return false;
                }

                this.isActive = true;
                this.isStarting = false;
                this.lastVideoTime = -1;
                this.lastProcessTime = performance.now();
                this.prevHands = { Right: null, Left: null };

                window.addEventListener('beforeunload', this._handleBeforeUnload);
                this._setStatus('active', 'Aktif — Mendeteksi tangan secara real-time');

                this._loop();
                return true;
            } catch (err) {
                this.isStarting = false;
                this._releaseStream();
                const friendlyMessage = this._formatCameraError(err);
                this._emitError(new Error(friendlyMessage));
                return false;
            }
        }

        /**
         * Menghentikan sensor dan melepas akses kamera
         */
        stop() {
            this.isStarting = false;
            this.isActive = false;

            if (this.rafId !== null) {
                cancelAnimationFrame(this.rafId);
                this.rafId = null;
            }

            window.removeEventListener('beforeunload', this._handleBeforeUnload);
            this._releaseStream();

            if (this.ctx && this.canvas) {
                this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            }

            this.prevHands = { Right: null, Left: null };
            this.currentFps = 0;
            this._setStatus('inactive', 'Tidak Aktif');

            if (this.onResults) {
                this.onResults({
                    active: false,
                    timestamp: performance.now(),
                    fps: 0,
                    handsCount: 0,
                    hands: []
                });
            }
        }

        /**
         * Inisialisasi MediaPipe Hand Landmarker dari CDN
         */
        async _initMediaPipeLandmarker() {
            const visionPkg = await import(TASKS_VISION_CDN);
            const { FilesetResolver, HandLandmarker } = visionPkg;
            const vision = await FilesetResolver.forVisionTasks(TASKS_VISION_WASM);

            const baseOptions = {
                modelAssetPath: HAND_LANDMARKER_MODEL
            };

            try {
                this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
                    baseOptions: { ...baseOptions, delegate: 'GPU' },
                    runningMode: 'VIDEO',
                    numHands: this.maxNumHands,
                    minHandDetectionConfidence: this.minDetectionConfidence,
                    minHandPresenceConfidence: this.minPresenceConfidence,
                    minTrackingConfidence: this.minTrackingConfidence
                });
            } catch (gpuError) {
                // Fallback ke CPU delegate apabila perangkat tidak mendukung WebGL/GPU delegate
                this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
                    baseOptions: { ...baseOptions, delegate: 'CPU' },
                    runningMode: 'VIDEO',
                    numHands: this.maxNumHands,
                    minHandDetectionConfidence: this.minDetectionConfidence,
                    minHandPresenceConfidence: this.minPresenceConfidence,
                    minTrackingConfidence: this.minTrackingConfidence
                });
            }
        }

        /**
         * Loop deteksi real-time per frame video
         */
        _loop() {
            if (!this.isActive) return;

            this.rafId = requestAnimationFrame(() => this._loop());

            if (!this.video || this.video.readyState < 2 || !this.handLandmarker) return;

            const currentVideoTime = this.video.currentTime;
            if (currentVideoTime === this.lastVideoTime) return;
            this.lastVideoTime = currentVideoTime;

            this._syncCanvasDimensions();

            const now = performance.now();
            const dt = Math.max(0.008, (now - this.lastProcessTime) / 1000);
            this.lastProcessTime = now;

            this._updateFps(now);

            // Salin frame ke workCanvas (di-mirror secara horizontal agar konsisten dengan mode selfie MediaPipe)
            const w = this.workCanvas.width;
            const h = this.workCanvas.height;
            this.workCtx.save();
            this.workCtx.clearRect(0, 0, w, h);
            if (this.mirror) {
                this.workCtx.translate(w, 0);
                this.workCtx.scale(-1, 1);
            }
            this.workCtx.drawImage(this.video, 0, 0, w, h);
            this.workCtx.restore();

            let mpResult = null;
            try {
                mpResult = this.handLandmarker.detectForVideo(this.workCanvas, now);
            } catch (detectErr) {
                console.warn('Hand detection frame error:', detectErr);
                return;
            }

            const processedHands = this._extractHandFeatures(mpResult, now, dt);
            this._drawOverlay(processedHands);

            if (this.onResults) {
                this.onResults({
                    active: true,
                    timestamp: now,
                    fps: this.currentFps,
                    handsCount: processedHands.length,
                    hands: processedHands
                });
            }
        }

        /**
         * Mengekstrak 21 landmark, orientasi kiri/kanan, kondisi jari, dan metrik gerak per tangan
         */
        _extractHandFeatures(mpResult, now, dt) {
            const landmarksList = mpResult?.landmarks || [];
            const worldLandmarksList = mpResult?.worldLandmarks || [];
            const handednessList = mpResult?.handedness || mpResult?.handednesses || [];

            const hands = [];
            const seenSides = new Set();

            for (let i = 0; i < landmarksList.length; i++) {
                const landmarks = landmarksList[i];
                if (!landmarks || landmarks.length < 21) continue;

                const category = handednessList[i]?.[0];
                const rawSide = category?.categoryName === 'Left' ? 'Left' : 'Right';
                const confidence = category?.score ?? 0.9;

                // Hindari tabrakan key jika dua tangan terklasifikasi dengan sisi yang sama pada 1 frame
                const trackKey = seenSides.has(rawSide)
                    ? (rawSide === 'Right' ? 'Left' : 'Right')
                    : rawSide;
                seenSides.add(trackKey);

                const sideLabel = trackKey === 'Right' ? 'Kanan' : 'Kiri';
                const wrist = landmarks[0];
                const palmCenter = this._computePalmCenter(landmarks);
                const palmSize = Math.max(0.03, this._distance2D(landmarks[0], landmarks[9]));

                const fingers = this._analyzeFingers(landmarks, palmSize);
                const extendedCount = Object.values(fingers).filter(Boolean).length;
                const handShape = this._classifyHandShape(landmarks, fingers, palmSize);
                const zone = this._classifySpatialZone(palmCenter);

                const prev = this.prevHands[trackKey];
                let vx = 0;
                let vy = 0;
                if (prev && (now - prev.timestamp) < 400) {
                    vx = (palmCenter.x - prev.x) / dt;
                    vy = (palmCenter.y - prev.y) / dt;
                }
                const speed = Math.hypot(vx, vy);
                const direction = this._classifyDirection(vx, vy, speed);

                this.prevHands[trackKey] = {
                    x: palmCenter.x,
                    y: palmCenter.y,
                    timestamp: now
                };

                hands.push({
                    index: i,
                    handedness: trackKey,
                    sideLabel,
                    confidence,
                    landmarks,
                    worldLandmarks: worldLandmarksList[i] || null,
                    wrist,
                    palmCenter,
                    palmSize,
                    fingers,
                    extendedCount,
                    handShape,
                    zone,
                    motion: {
                        vx,
                        vy,
                        speed,
                        direction
                    }
                });
            }

            // Bersihkan state lama untuk tangan yang sudah tidak terlihat
            if (!seenSides.has('Right')) this.prevHands.Right = null;
            if (!seenSides.has('Left')) this.prevHands.Left = null;

            return hands;
        }

        /**
         * Menggambar 21 titik landmark, garis kerangka tangan, dan label status di canvas overlay
         */
        _drawOverlay(hands) {
            if (!this.ctx || !this.canvas) return;

            const w = this.canvas.width;
            const h = this.canvas.height;
            const ctx = this.ctx;

            ctx.clearRect(0, 0, w, h);

            if (!hands || hands.length === 0) return;

            for (const hand of hands) {
                const isRight = hand.handedness === 'Right';
                const boneColor = isRight ? '#10B981' : '#3B82F6';
                const jointColor = isRight ? '#34D399' : '#60A5FA';
                const lm = hand.landmarks;

                ctx.save();

                // 1. Garis koneksi tulang tangan (21 sendi)
                ctx.strokeStyle = boneColor;
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.shadowColor = boneColor;
                ctx.shadowBlur = 8;

                for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
                    const a = lm[startIdx];
                    const b = lm[endIdx];
                    ctx.beginPath();
                    ctx.moveTo(a.x * w, a.y * h);
                    ctx.lineTo(b.x * w, b.y * h);
                    ctx.stroke();
                }

                // 2. Titik 21 landmark
                ctx.shadowBlur = 0;
                for (let idx = 0; idx < lm.length; idx++) {
                    const pt = lm[idx];
                    const px = pt.x * w;
                    const py = pt.y * h;
                    const isTip = FINGERTIP_INDICES.has(idx);
                    const radius = isTip ? 5.5 : (idx === 0 ? 6 : 3.5);

                    ctx.beginPath();
                    ctx.arc(px, py, radius, 0, Math.PI * 2);
                    ctx.fillStyle = isTip ? '#FFFFFF' : jointColor;
                    ctx.fill();

                    ctx.lineWidth = 1.5;
                    ctx.strokeStyle = boneColor;
                    ctx.stroke();
                }

                // 3. Indikator vektor gerak jika tangan bergerak aktif
                if (hand.motion.speed > 0.18) {
                    const cx = hand.palmCenter.x * w;
                    const cy = hand.palmCenter.y * h;
                    const ex = cx + Math.max(-55, Math.min(55, hand.motion.vx * 50));
                    const ey = cy + Math.max(-55, Math.min(55, hand.motion.vy * 50));

                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    ctx.lineTo(ex, ey);
                    ctx.strokeStyle = '#F59E0B';
                    ctx.lineWidth = 2.5;
                    ctx.stroke();
                }

                // 4. Label tangan di atas pergelangan/telapak (teks selalu tegak, tidak terbalik)
                const labelText = `${hand.sideLabel} • ${this._formatShapeLabel(hand.handShape)}`;
                const anchorX = Math.max(12, Math.min(w - 150, hand.palmCenter.x * w - 55));
                const anchorY = Math.max(28, lm[12].y * h - 18);

                ctx.font = '600 12px Inter, sans-serif';
                const textWidth = ctx.measureText(labelText).width;
                const boxW = textWidth + 16;
                const boxH = 24;

                ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
                this._roundRect(ctx, anchorX, anchorY - boxH + 4, boxW, boxH, 6);
                ctx.fill();

                ctx.strokeStyle = boneColor;
                ctx.lineWidth = 1.2;
                this._roundRect(ctx, anchorX, anchorY - boxH + 4, boxW, boxH, 6);
                ctx.stroke();

                ctx.fillStyle = '#F8FAFC';
                ctx.fillText(labelText, anchorX + 8, anchorY - 4);

                ctx.restore();
            }
        }

        _analyzeFingers(lm, palmSize) {
            const wrist = lm[0];

            const isExtended = (mcpIdx, pipIdx, tipIdx) => {
                const wristToTip = this._distance2D(wrist, lm[tipIdx]);
                const wristToPip = this._distance2D(wrist, lm[pipIdx]);
                const mcpToTip = this._distance2D(lm[mcpIdx], lm[tipIdx]);
                const mcpToPip = this._distance2D(lm[mcpIdx], lm[pipIdx]);
                return wristToTip > wristToPip * 1.1 && mcpToTip > mcpToPip * 1.12;
            };

            // Ibu jari: bandingkan jarak ujung ibu jari ke pangkal kelingking (17) & pangkal telunjuk (5)
            const thumbTip = lm[4];
            const thumbIp = lm[3];
            const pinkyMcp = lm[17];
            const indexMcp = lm[5];
            const thumbReachPinky = this._distance2D(thumbTip, pinkyMcp) / palmSize;
            const thumbReachIndex = this._distance2D(thumbTip, indexMcp) / palmSize;
            const thumbIpReachPinky = this._distance2D(thumbIp, pinkyMcp) / palmSize;
            const thumb = (thumbReachPinky > thumbIpReachPinky * 1.08 && thumbReachPinky > 0.72) || thumbReachIndex > 0.52;

            return {
                thumb,
                index: isExtended(5, 6, 8),
                middle: isExtended(9, 10, 12),
                ring: isExtended(13, 14, 16),
                pinky: isExtended(17, 18, 20)
            };
        }

        _classifyHandShape(lm, fingers, palmSize) {
            const pinchDist = this._distance2D(lm[4], lm[8]) / palmSize;
            const extendedFingers = [fingers.index, fingers.middle, fingers.ring, fingers.pinky].filter(Boolean).length;

            // Pinch (menguncup untuk isyarat Makan / Ambil)
            if (pinchDist < 0.42 && !fingers.ring && !fingers.pinky) {
                return 'pinch';
            }

            // Point (menunjuk: hanya telunjuk terbuka)
            if (fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
                return 'point';
            }

            // V / Peace (telunjuk + tengah terbuka)
            if (fingers.index && fingers.middle && !fingers.ring && !fingers.pinky) {
                return 'v';
            }

            // Thumb up (hanya ibu jari terbuka dan mengarah ke atas)
            if (fingers.thumb && extendedFingers === 0 && lm[4].y < lm[2].y) {
                return 'thumb_up';
            }

            // Fist (semua jari mengepal)
            if (extendedFingers === 0 && !fingers.thumb) {
                return 'fist';
            }

            // Cup (jari setengah melengkung seperti memegang gelas)
            const indexCurvature = this._distance2D(lm[5], lm[8]) / Math.max(0.01, this._distance2D(lm[5], lm[6]) + this._distance2D(lm[6], lm[7]) + this._distance2D(lm[7], lm[8]));
            if (indexCurvature < 0.78 && pinchDist > 0.38 && pinchDist < 0.95 && extendedFingers <= 2) {
                return 'cup';
            }

            // Flat vs Open (jari rapat vs terbuka lebar)
            if (extendedFingers >= 3) {
                const fingerSpread = this._distance2D(lm[8], lm[20]) / palmSize;
                return fingerSpread < 0.75 ? 'flat' : 'open';
            }

            return 'open';
        }

        _classifySpatialZone(palmCenter) {
            if (palmCenter.y < 0.34) return 'head_face';
            if (palmCenter.y < 0.56) return 'mouth_chin';
            if (palmCenter.y < 0.82) return 'chest';
            return 'lower';
        }

        _classifyDirection(vx, vy, speed) {
            if (speed < 0.14) return 'diam';
            if (Math.abs(vx) > Math.abs(vy) * 1.2) {
                return vx > 0 ? 'kanan' : 'kiri';
            }
            return vy > 0 ? 'bawah' : 'atas';
        }

        _formatShapeLabel(shape) {
            const labels = {
                open: 'Terbuka',
                flat: 'Rata',
                point: 'Menunjuk',
                pinch: 'Menguncup',
                fist: 'Mengepal',
                cup: 'Gelas (C)',
                thumb_up: 'Jempol',
                v: 'Dua Jari (V)'
            };
            return labels[shape] || shape;
        }

        _computePalmCenter(lm) {
            const indices = [0, 5, 9, 13, 17];
            let x = 0;
            let y = 0;
            let z = 0;
            for (const idx of indices) {
                x += lm[idx].x;
                y += lm[idx].y;
                z += lm[idx].z || 0;
            }
            return {
                x: x / indices.length,
                y: y / indices.length,
                z: z / indices.length
            };
        }

        _distance2D(a, b) {
            return Math.hypot(a.x - b.x, a.y - b.y);
        }

        _roundRect(ctx, x, y, width, height, radius) {
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.lineTo(x + width - radius, y);
            ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
            ctx.lineTo(x + width, y + height - radius);
            ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
            ctx.lineTo(x + radius, y + height);
            ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
            ctx.lineTo(x, y + radius);
            ctx.quadraticCurveTo(x, y, x + radius, y);
            ctx.closePath();
        }

        _syncCanvasDimensions() {
            const vw = this.video.videoWidth || 640;
            const vh = this.video.videoHeight || 480;
            if (this.canvas.width !== vw || this.canvas.height !== vh) {
                this.canvas.width = vw;
                this.canvas.height = vh;
            }
            if (this.workCanvas.width !== vw || this.workCanvas.height !== vh) {
                this.workCanvas.width = vw;
                this.workCanvas.height = vh;
            }
        }

        _updateFps(now) {
            this._fpsCounter++;
            if (now - this._fpsLastTick >= 1000) {
                this.currentFps = this._fpsCounter;
                this._fpsCounter = 0;
                this._fpsLastTick = now;
            }
        }

        _releaseStream() {
            if (this.stream) {
                this.stream.getTracks().forEach(track => track.stop());
                this.stream = null;
            }
            if (this.video) {
                this.video.srcObject = null;
            }
        }

        _formatCameraError(err) {
            if (!err) return 'Gagal mengaktifkan sensor kamera.';
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                return 'Izin kamera ditolak. Harap izinkan akses kamera pada browser lalu coba lagi.';
            }
            if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
                return 'Kamera tidak ditemukan pada perangkat Anda.';
            }
            if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
                return 'Kamera sedang digunakan oleh aplikasi lain.';
            }
            return err.message || 'Gagal mengaktifkan sensor kamera.';
        }

        _setStatus(state, message) {
            if (this.onStatusChange) {
                this.onStatusChange(state, message);
            }
        }

        _emitError(error) {
            this._setStatus('error', error.message);
            if (this.onError) {
                this.onError(error);
            }
        }
    }

    global.HandMotionSensor = HandMotionSensor;
})(window);
