/**
 * SignTo3D — 3D Avatar Controller ("Prof. Hanan" Edition)
 * 
 * Avatar 3D wanita berhijab bergaya kartun 3D modern (Pixar/Disney aesthetic)
 * Dilengkapi dengan:
 * - Wajah ekspresif (mata berkedip, arah pandang, alis naik/turun untuk NMM BISINDO, mulut senyum/bicara/'O')
 * - Artikulasi tangan lengkap (jangkauan gerak hingga ke depan MULUT, DAGU, DAHI, PELIPIS, PIPI, DADA)
 * - Jari-jari tangan yang dapat membentuk pose isyarat (point, pinch, flat, fist, cup, thumb_up, v, open)
 * - Latar belakang ruang kelas estetik dengan papan tulis hijau "Prof. Hanan"
 * - API pemrograman ramah developer untuk kontrol muka & isyarat BISINDO
 */

class AvatarController {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            console.error('Canvas element not found:', canvasId);
            return;
        }

        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.avatar = null;
        this.classroom = null;
        this.bodyParts = {};
        this.fingers = { right: {}, left: {} };
        this.faceState = {
            eyebrowsHeight: 0,    // -1 (furrow) to +1 (raise)
            eyebrowsSlant: 0,     // -1 to +1
            mouthOpen: 0,         // 0 to 1
            mouthSmile: 0.5,      // 0 to 1 (default friendly soft smile)
            mouthPucker: 0,       // 0 to 1 ('O' shape)
            mouthFrown: 0,        // 0 to 1
            eyeBlink: 0,          // 0 = open, 1 = closed
            eyeLookX: 0,          // -1 to 1
            eyeLookY: 0,          // -1 to 1
            headTilt: 0,
            headNod: 0,
            headShake: 0
        };

        this.clock = new THREE.Clock();
        this.isInitialized = false;
        this.isAnimating = false;
        this.isPaused = false;
        this.animationQueue = [];
        this.currentAnimIndex = -1;
        this.currentKeyframes = null;
        this.animProgress = 0;
        this.playbackSpeed = 1.0;
        this.idleTime = 0;
        this.lastBlinkTime = 0;
        this.blinkDuration = 0.16;
        this.nextBlinkInterval = 3.5;

        // Custom action tweens (e.g. nod, shake, expression commands)
        this.activeTweens = [];

        // Callbacks
        this.onAnimationStart = null;
        this.onAnimationWordChange = null;
        this.onAnimationComplete = null;
        this.onAnimationProgress = null;

        this.init();
    }

    init() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0E1726);
        this.scene.fog = new THREE.FogExp2(0x0E1726, 0.018);

        // Camera
        const aspect = this.canvas.clientWidth / this.canvas.clientHeight;
        this.camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 100);
        this.camera.position.set(0, 1.55, 3.4);
        this.camera.lookAt(0, 1.35, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.15;

        // OrbitControls
        if (THREE.OrbitControls) {
            this.controls = new THREE.OrbitControls(this.camera, this.canvas);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.08;
            this.controls.maxPolarAngle = Math.PI * 0.88;
            this.controls.minDistance = 1.2;
            this.controls.maxDistance = 6.0;
            this.controls.target.set(0, 1.35, 0);
        }

        // Lighting & Environment
        this.setupLighting();
        this.setupClassroom();

        // 3D Avatar Model ("Prof. Hanan")
        this.createAvatar();

        // Resize observer
        this.resizeObserver = new ResizeObserver(() => this.onResize());
        this.resizeObserver.observe(this.canvas.parentElement);

        this.isInitialized = true;
        this.animate();
    }

    setupLighting() {
        // Soft warm ambient
        const ambient = new THREE.AmbientLight(0xE0E7FF, 0.65);
        this.scene.add(ambient);

        // Main key light (Warm studio light from front-right)
        const keyLight = new THREE.DirectionalLight(0xFFF7ED, 1.1);
        keyLight.position.set(2.2, 4.0, 3.2);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 15;
        keyLight.shadow.camera.left = -2;
        keyLight.shadow.camera.right = 2;
        keyLight.shadow.camera.top = 2.5;
        keyLight.shadow.camera.bottom = -0.5;
        keyLight.shadow.bias = -0.001;
        this.scene.add(keyLight);

        // Fill light (Cool soft light from front-left)
        const fillLight = new THREE.DirectionalLight(0x93C5FD, 0.45);
        fillLight.position.set(-2.5, 3.0, 2.0);
        this.scene.add(fillLight);

        // Rim / Back light (Highlights hijab edges & silhouette)
        const rimLight = new THREE.DirectionalLight(0xC4B5FD, 0.65);
        rimLight.position.set(0, 3.2, -2.8);
        this.scene.add(rimLight);

        // Subtle upward ground bounce light
        const groundLight = new THREE.PointLight(0x3B82F6, 0.35, 6);
        groundLight.position.set(0, 0.1, 1.5);
        this.scene.add(groundLight);
    }

    setupClassroom() {
        this.classroom = new THREE.Group();

        // ── Classroom Chalkboard ("Prof. Hanan") ──
        const boardWidth = 4.2;
        const boardHeight = 2.2;
        const boardGeo = new THREE.BoxGeometry(boardWidth, boardHeight, 0.08);

        // Generate procedural chalkboard texture
        const boardCanvas = document.createElement('canvas');
        boardCanvas.width = 1024;
        boardCanvas.height = 512;
        const ctx = boardCanvas.getContext('2d');

        // Chalkboard deep matte green background
        ctx.fillStyle = '#1D3B2E';
        ctx.fillRect(0, 0, 1024, 512);

        // Chalk dust & smudges
        ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
        for (let i = 0; i < 40; i++) {
            ctx.beginPath();
            ctx.arc(
                Math.random() * 1024,
                Math.random() * 512,
                40 + Math.random() * 120,
                0, Math.PI * 2
            );
            ctx.fill();
        }

        // Chalkboard handwritten text: "Prof. Hanan"
        ctx.save();
        ctx.fillStyle = 'rgba(240, 248, 245, 0.9)';
        ctx.font = 'bold 74px "Inter", "Segoe UI", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('Prof.', 930, 170);
        ctx.font = 'bold 88px "Inter", "Segoe UI", sans-serif';
        ctx.fillText('Hanan', 940, 270);

        // Subtitle badge on board
        ctx.font = '32px "Inter", sans-serif';
        ctx.fillStyle = 'rgba(147, 197, 253, 0.85)';
        ctx.fillText('BISINDO Studio', 930, 340);
        ctx.restore();

        const boardTex = new THREE.CanvasTexture(boardCanvas);
        boardTex.anisotropy = 4;

        const boardMat = new THREE.MeshStandardMaterial({
            map: boardTex,
            roughness: 0.9,
            metalness: 0.05
        });

        const boardFrameMat = new THREE.MeshStandardMaterial({
            color: 0x85522E, // Warm wooden frame
            roughness: 0.6,
            metalness: 0.1
        });

        const chalkboard = new THREE.Mesh(boardGeo, [
            boardFrameMat, boardFrameMat, boardFrameMat, boardFrameMat,
            boardMat, boardFrameMat
        ]);
        chalkboard.position.set(0, 1.75, -1.6);
        chalkboard.receiveShadow = true;
        this.classroom.add(chalkboard);

        // Wooden chalk tray
        const trayGeo = new THREE.BoxGeometry(boardWidth + 0.1, 0.06, 0.18);
        const tray = new THREE.Mesh(trayGeo, boardFrameMat);
        tray.position.set(0, 1.75 - boardHeight / 2 - 0.03, -1.52);
        this.classroom.add(tray);

        // ── Classroom Floor Platform ──
        const floorGeo = new THREE.CylinderGeometry(2.4, 2.5, 0.15, 48);
        const floorMat = new THREE.MeshStandardMaterial({
            color: 0x1E293B,
            roughness: 0.8,
            metalness: 0.15
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.position.set(0, -0.075, 0);
        floor.receiveShadow = true;
        this.classroom.add(floor);

        // Glowing perimeter ring
        const ringGeo = new THREE.RingGeometry(2.35, 2.45, 48);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0x3B82F6,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.4
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.002;
        this.classroom.add(ring);

        // Wooden podium / teacher's desk in front (lowered so full avatar body and hands are visible)
        const deskGroup = new THREE.Group();
        const deskTopGeo = new THREE.BoxGeometry(1.8, 0.06, 0.55);
        const deskMat = new THREE.MeshStandardMaterial({
            color: 0x9A653A,
            roughness: 0.55,
            metalness: 0.05
        });
        const deskTop = new THREE.Mesh(deskTopGeo, deskMat);
        deskTop.position.set(0, 0.55, 0.7);
        deskTop.castShadow = true;
        deskTop.receiveShadow = true;
        deskGroup.add(deskTop);

        // Book on desk
        const bookGeo = new THREE.BoxGeometry(0.28, 0.04, 0.22);
        const bookMat = new THREE.MeshStandardMaterial({ color: 0x10B981, roughness: 0.6 });
        const book = new THREE.Mesh(bookGeo, bookMat);
        book.position.set(-0.45, 0.59, 0.7);
        book.rotation.y = 0.2;
        deskGroup.add(book);

        // Pen on desk
        const penGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.16, 8);
        const penMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.4 });
        const pen = new THREE.Mesh(penGeo, penMat);
        pen.rotation.z = Math.PI / 2;
        pen.position.set(0.15, 0.585, 0.72);
        deskGroup.add(pen);

        this.classroom.add(deskGroup);
        this.scene.add(this.classroom);
    }

    createAvatar() {
        this.avatar = new THREE.Group();
        this.avatar.position.y = 0;

        // ── Materials ──
        // Skin: Kulit muka perempuan warna PUTIH bersih (pure white)
        const skinMat = new THREE.MeshStandardMaterial({
            color: 0xFFFFFF, // Putih bersih murni
            roughness: 0.48,
            metalness: 0.0
        });

        // Hijab: Elegant charcoal matte fabric (matching the image)
        const hijabMat = new THREE.MeshStandardMaterial({
            color: 0x2E3542,
            roughness: 0.85,
            metalness: 0.05
        });

        // Inner ciput (headband under scarf)
        const ciputMat = new THREE.MeshStandardMaterial({
            color: 0x1C212A,
            roughness: 0.9
        });

        // Blazer: Charcoal/dark slate tailored suit jacket
        const blazerMat = new THREE.MeshStandardMaterial({
            color: 0x242B38,
            roughness: 0.75,
            metalness: 0.1
        });

        // Inner blouse: Crisp off-white top
        const blouseMat = new THREE.MeshStandardMaterial({
            color: 0xF8F9FA,
            roughness: 0.65,
            metalness: 0.05
        });

        // Pants / Skirt
        const pantsMat = new THREE.MeshStandardMaterial({
            color: 0x1E2430,
            roughness: 0.85,
            metalness: 0.05
        });

        // Shoes
        const shoeMat = new THREE.MeshStandardMaterial({
            color: 0x111620,
            roughness: 0.5,
            metalness: 0.2
        });

        // Cheeks blush (soft natural rosy glow on fair white skin)
        const blushMat = new THREE.MeshBasicMaterial({
            color: 0xFFA0B2,
            transparent: true,
            opacity: 0.30
        });

        // Sclera (Eye whites)
        const scleraMat = new THREE.MeshStandardMaterial({
            color: 0xFFFFFF,
            roughness: 0.15,
            metalness: 0.0
        });

        // Iris: Deep cartoon blue-slate/violet
        const irisMat = new THREE.MeshStandardMaterial({
            color: 0x384160,
            roughness: 0.25,
            metalness: 0.1
        });

        // Pupil: Deep black
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050508 });

        // Eye specular sparkle
        const shineMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });

        // Lips: Fresh coral-rose tone that complements fair white skin
        const lipsMat = new THREE.MeshStandardMaterial({
            color: 0xDE5668,
            roughness: 0.40,
            metalness: 0.04
        });

        // Teeth: Pearly white
        const teethMat = new THREE.MeshStandardMaterial({
            color: 0xFCFCFC,
            roughness: 0.2
        });

        // Eyebrows
        const browMat = new THREE.MeshStandardMaterial({
            color: 0x1D222A,
            roughness: 0.8
        });

        this.materials = {
            skinMat,
            blushMat,
            lipsMat,
            hijabMat,
            ciputMat,
            blazerMat,
            blouseMat
        };

        // ── Torso (Blazer + Blouse) ──
        const torsoGroup = new THREE.Group();
        torsoGroup.position.y = 1.12;

        // Main jacket body (tapered feminine cartoon silhouette)
        const jacketGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.58, 24);
        jacketGeo.scale(1.0, 1.0, 0.75);
        const jacket = new THREE.Mesh(jacketGeo, blazerMat);
        jacket.castShadow = true;
        jacket.receiveShadow = true;
        torsoGroup.add(jacket);

        // Inner blouse visible in front V-neck
        const blouseGeo = new THREE.BoxGeometry(0.16, 0.50, 0.06);
        const blouse = new THREE.Mesh(blouseGeo, blouseMat);
        blouse.position.set(0, 0.05, 0.19);
        torsoGroup.add(blouse);

        // Blazer lapels (collar flaps)
        const lapelGeo = new THREE.BoxGeometry(0.07, 0.38, 0.04);
        const leftLapel = new THREE.Mesh(lapelGeo, blazerMat);
        leftLapel.position.set(0.09, 0.06, 0.21);
        leftLapel.rotation.z = -0.15;
        torsoGroup.add(leftLapel);

        const rightLapel = new THREE.Mesh(lapelGeo, blazerMat);
        rightLapel.position.set(-0.09, 0.06, 0.21);
        rightLapel.rotation.z = 0.15;
        torsoGroup.add(rightLapel);

        this.bodyParts.torso = torsoGroup;
        this.avatar.add(torsoGroup);

        // ── Lower Body (Hips & Skirt/Pants) ──
        const hipsGeo = new THREE.CylinderGeometry(0.26, 0.28, 0.28, 24);
        hipsGeo.scale(1.0, 1.0, 0.75);
        const hips = new THREE.Mesh(hipsGeo, pantsMat);
        hips.position.y = 0.72;
        hips.castShadow = true;
        this.avatar.add(hips);

        // Legs
        const legGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.60, 16);
        const leftLeg = new THREE.Mesh(legGeo, pantsMat);
        leftLeg.position.set(0.11, 0.34, 0);
        leftLeg.castShadow = true;
        this.avatar.add(leftLeg);

        const rightLeg = new THREE.Mesh(legGeo, pantsMat);
        rightLeg.position.set(-0.11, 0.34, 0);
        rightLeg.castShadow = true;
        this.avatar.add(rightLeg);

        // Shoes
        const shoeGeo = new THREE.BoxGeometry(0.11, 0.06, 0.22);
        const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
        leftShoe.position.set(0.11, 0.03, 0.03);
        this.avatar.add(leftShoe);

        const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
        rightShoe.position.set(-0.11, 0.03, 0.03);
        this.avatar.add(rightShoe);

        // ── Neck ──
        const neckGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.14, 16);
        const neck = new THREE.Mesh(neckGeo, skinMat);
        neck.position.set(0, 1.44, 0);
        this.avatar.add(neck);

        // Hijab collar drape wrapping neck
        const neckDrapeGeo = new THREE.TorusGeometry(0.12, 0.05, 16, 24);
        neckDrapeGeo.scale(1.0, 0.7, 1.1);
        const neckDrape = new THREE.Mesh(neckDrapeGeo, hijabMat);
        neckDrape.rotation.x = Math.PI / 2;
        neckDrape.position.set(0, 1.43, 0.02);
        this.avatar.add(neckDrape);

        // ── Head Group (Expression & Neck Pivot) ──
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.62, 0);

        // Face mesh (Muka perempuan warna PUTIH bersih - menonjol di depan hijab)
        const faceGeo = new THREE.SphereGeometry(0.165, 32, 32);
        faceGeo.scale(1.0, 1.18, 1.0);
        const face = new THREE.Mesh(faceGeo, skinMat);
        face.position.set(0, 0, 0.035); // Posisikan di depan agar wajah putih tidak tertutup jilbab
        face.castShadow = true;
        headGroup.add(face);
        this.bodyParts.face = face;

        // Cheeks with subtle blush (rona pipi lembut di atas wajah putih)
        const blushGeo = new THREE.SphereGeometry(0.036, 16, 16);
        blushGeo.scale(1.0, 0.65, 0.2);

        const leftBlush = new THREE.Mesh(blushGeo, blushMat);
        leftBlush.position.set(0.092, -0.015, 0.165);
        headGroup.add(leftBlush);

        const rightBlush = new THREE.Mesh(blushGeo, blushMat);
        rightBlush.position.set(-0.092, -0.015, 0.165);
        headGroup.add(rightBlush);

        // Cute button nose (hidung di atas wajah putih)
        const noseGeo = new THREE.SphereGeometry(0.016, 16, 16);
        noseGeo.scale(1.0, 0.9, 1.1);
        const nose = new THREE.Mesh(noseGeo, skinMat);
        nose.position.set(0, 0.010, 0.192);
        headGroup.add(nose);

        // ── Eyes (Cartoon Pixar 3D Eyes with Pupil & Highlights) ──
        const eyeRadius = 0.034;
        const leftEyeGroup = new THREE.Group();
        leftEyeGroup.position.set(0.062, 0.048, 0.162);

        const rightEyeGroup = new THREE.Group();
        rightEyeGroup.position.set(-0.062, 0.048, 0.162);

        [leftEyeGroup, rightEyeGroup].forEach((eyeG) => {
            // Sclera (White eyeball)
            const scleraGeo = new THREE.SphereGeometry(eyeRadius, 24, 24);
            const sclera = new THREE.Mesh(scleraGeo, scleraMat);
            eyeG.add(sclera);

            // Pupil container (for eye look-at movement)
            const pupilContainer = new THREE.Group();

            // Iris
            const irisGeo = new THREE.CircleGeometry(eyeRadius * 0.72, 24);
            const iris = new THREE.Mesh(irisGeo, irisMat);
            iris.position.z = eyeRadius * 0.94;
            pupilContainer.add(iris);

            // Pupil
            const pupilGeo = new THREE.CircleGeometry(eyeRadius * 0.44, 24);
            const pupil = new THREE.Mesh(pupilGeo, pupilMat);
            pupil.position.z = eyeRadius * 0.96;
            pupilContainer.add(pupil);

            // Specular catchlights (Pixar gleam)
            const shineMainGeo = new THREE.CircleGeometry(eyeRadius * 0.18, 16);
            const shineMain = new THREE.Mesh(shineMainGeo, shineMat);
            shineMain.position.set(eyeRadius * 0.22, eyeRadius * 0.22, eyeRadius * 0.98);
            pupilContainer.add(shineMain);

            const shineSmallGeo = new THREE.CircleGeometry(eyeRadius * 0.09, 12);
            const shineSmall = new THREE.Mesh(shineSmallGeo, shineMat);
            shineSmall.position.set(-eyeRadius * 0.15, -eyeRadius * 0.15, eyeRadius * 0.98);
            pupilContainer.add(shineSmall);

            eyeG.add(pupilContainer);
            eyeG.pupilContainer = pupilContainer;

            // Eyelid for smooth blinking
            const eyelidGeo = new THREE.SphereGeometry(eyeRadius * 1.05, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
            const eyelid = new THREE.Mesh(eyelidGeo, skinMat);
            eyelid.rotation.x = -Math.PI * 0.52; // Default open (retracted)
            eyelid.position.z = 0.002;
            eyeG.add(eyelid);
            eyeG.eyelid = eyelid;
        });

        headGroup.add(leftEyeGroup);
        headGroup.add(rightEyeGroup);
        this.bodyParts.leftEye = leftEyeGroup;
        this.bodyParts.rightEye = rightEyeGroup;

        // ── Eyebrows (NMM for BISINDO Questions & Emotions) ──
        const browGeo = new THREE.BoxGeometry(0.065, 0.012, 0.014);
        const leftBrow = new THREE.Mesh(browGeo, browMat);
        leftBrow.position.set(0.062, 0.098, 0.178);
        leftBrow.rotation.z = -0.05;
        headGroup.add(leftBrow);

        const rightBrow = new THREE.Mesh(browGeo, browMat);
        rightBrow.position.set(-0.062, 0.098, 0.178);
        rightBrow.rotation.z = 0.05;
        headGroup.add(rightBrow);

        this.bodyParts.leftEyebrow = leftBrow;
        this.bodyParts.rightEyebrow = rightBrow;

        // ── Mouth (Morphable Lips, Cavity & Teeth) ──
        const mouthGroup = new THREE.Group();
        mouthGroup.position.set(0, -0.058, 0.180);

        // Teeth row (visible when smiling/speaking)
        const teethGeo = new THREE.BoxGeometry(0.055, 0.015, 0.015);
        const teeth = new THREE.Mesh(teethGeo, teethMat);
        teeth.position.set(0, 0.005, -0.002);
        mouthGroup.add(teeth);
        this.bodyParts.teeth = teeth;

        // Upper lip
        const upperLipGeo = new THREE.BoxGeometry(0.062, 0.012, 0.015);
        const upperLip = new THREE.Mesh(upperLipGeo, lipsMat);
        upperLip.position.set(0, 0.010, 0.004);
        mouthGroup.add(upperLip);

        // Lower lip
        const lowerLipGeo = new THREE.BoxGeometry(0.058, 0.014, 0.016);
        const lowerLip = new THREE.Mesh(lowerLipGeo, lipsMat);
        lowerLip.position.set(0, -0.008, 0.004);
        mouthGroup.add(lowerLip);

        headGroup.add(mouthGroup);
        this.bodyParts.mouth = mouthGroup;
        this.bodyParts.upperLip = upperLip;
        this.bodyParts.lowerLip = lowerLip;

        // ── Hijab Modeling (Prof. Hanan Style - Membingkai Wajah Putih) ──
        // 1. Inner ciput (trim around the forehead)
        const ciputGeo = new THREE.TorusGeometry(0.165, 0.012, 16, 32, Math.PI * 0.7);
        const ciput = new THREE.Mesh(ciputGeo, ciputMat);
        ciput.position.set(0, 0.09, 0.08);
        ciput.rotation.x = 0.45;
        ciput.rotation.z = -Math.PI * 0.85;
        headGroup.add(ciput);

        // 2. Main Hijab Hood (Hanya membungkus kepala belakang, samping, dan atas - TIDAK menutupi muka depan)
        const hoodGeo = new THREE.SphereGeometry(0.178, 32, 28);
        hoodGeo.scale(1.04, 1.18, 1.02);
        const hood = new THREE.Mesh(hoodGeo, hijabMat);
        hood.position.set(0, 0.015, -0.06); // Ditarik ke belakang sehingga muka putih di depan 100% terbuka
        hood.castShadow = true;
        headGroup.add(hood);

        // 3. Hijab Face Framing Rim (Lipatan kain yang membingkai keliling oval wajah putih)
        const rimTorusGeo = new THREE.TorusGeometry(0.158, 0.024, 16, 40);
        rimTorusGeo.scale(0.95, 1.14, 0.45);
        const hijabRim = new THREE.Mesh(rimTorusGeo, hijabMat);
        hijabRim.position.set(0, 0.010, 0.045);
        hijabRim.rotation.x = 0.12;
        headGroup.add(hijabRim);

        this.bodyParts.head = headGroup;
        this.avatar.add(headGroup);

        // ── Articulated Arms & Hands (BISINDO Kinematics) ──
        // Designed specifically so hands can reach:
        // 1. Mouth / Chin (e.g. MAKAN, MINUM, TERIMA KASIH, BICARA)
        // 2. Forehead / Head (e.g. PINTAR, TAHU, HALO)
        // 3. Temple / Cheek (e.g. PAHAM, PIKIR, IBU, TIDUR)
        // 4. Chest / Neutral Space (e.g. SAYA, MAAF, SENANG, KAMU)
        this.createArm('right', -0.28, blazerMat, skinMat);
        this.createArm('left', 0.28, blazerMat, skinMat);

        this.scene.add(this.avatar);

        // Set default pose & friendly facial expression
        this.setDefaultPose();
        this.setExpression('netral');
    }

    createArm(side, xPos, sleeveMat, skinMat) {
        const isRight = side === 'right';
        const sign = isRight ? -1 : 1;

        // Shoulder joint group
        const armGroup = new THREE.Group();
        armGroup.position.set(xPos, 1.45, 0);

        // Shoulder ball
        const shoulderGeo = new THREE.SphereGeometry(0.065, 16, 16);
        const shoulder = new THREE.Mesh(shoulderGeo, sleeveMat);
        armGroup.add(shoulder);

        // Upper arm (Sleeve)
        const upperArmGroup = new THREE.Group();
        const upperArmLength = 0.28;
        const upperArmGeo = new THREE.CylinderGeometry(0.055, 0.048, upperArmLength, 16);
        const upperArmMesh = new THREE.Mesh(upperArmGeo, sleeveMat);
        upperArmMesh.castShadow = true;
        upperArmMesh.position.y = -upperArmLength / 2;
        upperArmGroup.add(upperArmMesh);

        // Elbow joint
        const elbowGeo = new THREE.SphereGeometry(0.046, 16, 16);
        const elbow = new THREE.Mesh(elbowGeo, skinMat);
        elbow.position.y = -upperArmLength;
        upperArmGroup.add(elbow);

        // Forearm group (Pivot at elbow)
        const forearmGroup = new THREE.Group();
        forearmGroup.position.y = -upperArmLength;

        const forearmLength = 0.26;
        const forearmGeo = new THREE.CylinderGeometry(0.044, 0.038, forearmLength, 16);
        const forearmMesh = new THREE.Mesh(forearmGeo, skinMat);
        forearmMesh.castShadow = true;
        forearmMesh.position.y = -forearmLength / 2;
        forearmGroup.add(forearmMesh);

        // Hand group (Pivot at wrist)
        const handGroup = new THREE.Group();
        handGroup.position.y = -forearmLength;

        // Palm
        const palmGeo = new THREE.BoxGeometry(0.075, 0.085, 0.024);
        const palm = new THREE.Mesh(palmGeo, skinMat);
        palm.castShadow = true;
        palm.position.y = -0.042;
        handGroup.add(palm);

        // ── Articulated Fingers for Sign Language ──
        const fingerParts = {};

        // 1. Thumb
        const thumbGroup = new THREE.Group();
        thumbGroup.position.set(sign * -0.042, -0.022, 0.008);
        thumbGroup.rotation.z = sign * 0.55;

        const thumbProxGeo = new THREE.CylinderGeometry(0.012, 0.010, 0.036, 10);
        const thumbProx = new THREE.Mesh(thumbProxGeo, skinMat);
        thumbProx.position.y = -0.018;
        thumbGroup.add(thumbProx);

        const thumbDistGroup = new THREE.Group();
        thumbDistGroup.position.y = -0.036;
        const thumbDistGeo = new THREE.CylinderGeometry(0.010, 0.008, 0.032, 10);
        const thumbDist = new THREE.Mesh(thumbDistGeo, skinMat);
        thumbDist.position.y = -0.016;
        thumbDistGroup.add(thumbDist);
        thumbGroup.add(thumbDistGroup);

        handGroup.add(thumbGroup);
        fingerParts.thumb = { base: thumbGroup, tip: thumbDistGroup };

        // 2. Four Fingers (Index, Middle, Ring, Pinky)
        const fingerNames = ['index', 'middle', 'ring', 'pinky'];
        const fingerLengths = [0.062, 0.068, 0.064, 0.052];
        const fingerWidths = [0.009, 0.0095, 0.009, 0.008];

        fingerNames.forEach((fname, idx) => {
            const fGroup = new THREE.Group();
            const posX = sign * (-0.028 + idx * 0.019);
            fGroup.position.set(posX, -0.085, 0);

            const flen = fingerLengths[idx];
            const fwidth = fingerWidths[idx];

            // Knuckle / Proximal segment
            const proxGeo = new THREE.CylinderGeometry(fwidth, fwidth * 0.9, flen * 0.55, 10);
            const prox = new THREE.Mesh(proxGeo, skinMat);
            prox.position.y = -flen * 0.275;
            fGroup.add(prox);

            // Middle & Distal segment (curls at PIP joint)
            const tipGroup = new THREE.Group();
            tipGroup.position.y = -flen * 0.55;

            const distGeo = new THREE.CylinderGeometry(fwidth * 0.9, fwidth * 0.75, flen * 0.45, 10);
            const dist = new THREE.Mesh(distGeo, skinMat);
            dist.position.y = -flen * 0.225;
            tipGroup.add(dist);

            fGroup.add(tipGroup);
            handGroup.add(fGroup);

            fingerParts[fname] = { base: fGroup, tip: tipGroup };
        });

        this.fingers[side] = fingerParts;

        forearmGroup.add(handGroup);
        upperArmGroup.add(forearmGroup);
        armGroup.add(upperArmGroup);

        this.bodyParts[side + 'Arm'] = armGroup;
        this.bodyParts[side + 'UpperArm'] = upperArmGroup;
        this.bodyParts[side + 'Forearm'] = forearmGroup;
        this.bodyParts[side + 'Hand'] = handGroup;

        this.avatar.add(armGroup);
    }

    // ── Default Relaxed Ready Pose ──
    setDefaultPose() {
        // Natural relaxed stance, hands in ready position
        if (this.bodyParts.rightUpperArm) {
            this.bodyParts.rightUpperArm.rotation.set(0.1, 0.1, -0.25);
        }
        if (this.bodyParts.rightForearm) {
            this.bodyParts.rightForearm.rotation.set(-0.35, 0.2, -0.05);
        }
        if (this.bodyParts.rightHand) {
            this.bodyParts.rightHand.rotation.set(0.1, 0.1, 0);
        }

        if (this.bodyParts.leftUpperArm) {
            this.bodyParts.leftUpperArm.rotation.set(0.1, -0.1, 0.25);
        }
        if (this.bodyParts.leftForearm) {
            this.bodyParts.leftForearm.rotation.set(-0.35, -0.2, 0.05);
        }
        if (this.bodyParts.leftHand) {
            this.bodyParts.leftHand.rotation.set(0.1, -0.1, 0);
        }

        if (this.bodyParts.head) {
            this.bodyParts.head.rotation.set(0, 0, 0);
        }

        this.setHandShape('right', 'open');
        this.setHandShape('left', 'open');
    }

    // ── Developer Coding API: Facial Expressions & NMM (Non-Manual Markers) ──

    /**
     * Set overall facial expression (BISINDO NMM preset)
     * @param {string} expr - 'netral', 'senang', 'tanya_yesno', 'tanya_wh', 'terkejut', 'fokus', 'sedih'
     * @param {number} duration - transition duration in seconds
     */
    setExpression(expr, duration = 0.3) {
        let target = {
            eyebrowsHeight: 0,
            eyebrowsSlant: 0,
            mouthOpen: 0,
            mouthSmile: 0.45,
            mouthPucker: 0,
            mouthFrown: 0,
            eyeBlink: 0,
            headTilt: 0,
            headNod: 0,
            headShake: 0
        };

        switch (expr) {
            case 'senang':
            case 'happy':
                target.eyebrowsHeight = 0.3;
                target.eyebrowsSlant = 0.1;
                target.mouthSmile = 0.95;
                target.mouthOpen = 0.25;
                target.headTilt = -0.05;
                break;

            case 'tanya_yesno':
            case 'question_polar':
                // BISINDO Polar Question: Alis naik tinggi, kepala sedikit condong
                target.eyebrowsHeight = 0.85;
                target.eyebrowsSlant = 0.25;
                target.mouthSmile = 0.3;
                target.mouthOpen = 0.15;
                target.headTilt = -0.08;
                break;

            case 'tanya_wh':
            case 'question_wh':
                // BISINDO WH-Question (Siapa, Apa, Kapan, Dimana): Alis turun berkerut
                target.eyebrowsHeight = -0.75;
                target.eyebrowsSlant = -0.45;
                target.mouthSmile = 0.1;
                target.mouthOpen = 0.1;
                target.headTilt = 0.08;
                break;

            case 'terkejut':
            case 'surprised':
                target.eyebrowsHeight = 0.95;
                target.mouthPucker = 0.8;
                target.mouthOpen = 0.7;
                target.mouthSmile = 0;
                break;

            case 'fokus':
            case 'serious':
                target.eyebrowsHeight = -0.25;
                target.eyebrowsSlant = -0.15;
                target.mouthSmile = 0.2;
                break;

            case 'sedih':
            case 'sad':
                target.eyebrowsHeight = 0.4;
                target.eyebrowsSlant = 0.6; // Arch up in center
                target.mouthFrown = 0.7;
                target.mouthSmile = 0;
                target.headTilt = 0.1;
                break;

            case 'netral':
            case 'neutral':
            default:
                target.eyebrowsHeight = 0;
                target.eyebrowsSlant = 0;
                target.mouthSmile = 0.5;
                target.mouthOpen = 0;
                break;
        }

        this.tweenFaceState(target, duration);
    }

    /**
     * Programmatic Eyebrow Control
     * @param {Object} options - { height: -1..1, slant: -1..1 }
     */
    setEyebrows(options = {}, duration = 0.25) {
        const target = { ...this.faceState };
        if (typeof options.height === 'number') target.eyebrowsHeight = options.height;
        if (typeof options.slant === 'number') target.eyebrowsSlant = options.slant;
        this.tweenFaceState(target, duration);
    }

    /**
     * Programmatic Mouth Shape Control
     * @param {Object|string} shape - 'smile', 'open', 'o', 'frown', 'neutral' or options object
     */
    setMouth(shape, duration = 0.2) {
        const target = { ...this.faceState };

        if (typeof shape === 'string') {
            target.mouthSmile = shape === 'smile' ? 0.9 : (shape === 'neutral' ? 0.45 : 0.1);
            target.mouthOpen = shape === 'open' ? 0.6 : (shape === 'o' ? 0.4 : 0);
            target.mouthPucker = shape === 'o' ? 0.85 : 0;
            target.mouthFrown = shape === 'frown' ? 0.75 : 0;
        } else if (typeof shape === 'object') {
            if (typeof shape.smile === 'number') target.mouthSmile = shape.smile;
            if (typeof shape.open === 'number') target.mouthOpen = shape.open;
            if (typeof shape.pucker === 'number') target.mouthPucker = shape.pucker;
            if (typeof shape.frown === 'number') target.mouthFrown = shape.frown;
        }

        this.tweenFaceState(target, duration);
    }

    /**
     * Single eye blink
     */
    blink(duration = 0.18) {
        const startState = this.faceState.eyeBlink;
        this.activeTweens.push({
            t: 0,
            duration: duration,
            update: (progress) => {
                // Peak at 0.5
                const blinkValue = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
                this.faceState.eyeBlink = blinkValue;
                this.applyFaceState();
            },
            onComplete: () => {
                this.faceState.eyeBlink = startState;
                this.applyFaceState();
            }
        });
    }

    /**
     * Nod head (BISINDO: Ya / Afirmasi)
     */
    nod(count = 2, duration = 0.9) {
        this.activeTweens.push({
            t: 0,
            duration: duration,
            update: (progress) => {
                const angle = Math.sin(progress * Math.PI * 2 * count) * 0.18;
                if (this.bodyParts.head) {
                    this.bodyParts.head.rotation.x = angle;
                }
            },
            onComplete: () => {
                if (this.bodyParts.head) this.bodyParts.head.rotation.x = 0;
            }
        });
    }

    /**
     * Shake head (BISINDO: Tidak / Negasi)
     */
    shakeHead(count = 2, duration = 0.9) {
        this.activeTweens.push({
            t: 0,
            duration: duration,
            update: (progress) => {
                const angle = Math.sin(progress * Math.PI * 2 * count) * 0.22;
                if (this.bodyParts.head) {
                    this.bodyParts.head.rotation.y = angle;
                }
            },
            onComplete: () => {
                if (this.bodyParts.head) this.bodyParts.head.rotation.y = 0;
            }
        });
    }

    /**
     * Tilt head (BISINDO: Berpikir / Penasaran)
     */
    tiltHead(angle = 0.15, duration = 0.4) {
        this.activeTweens.push({
            t: 0,
            duration: duration,
            update: (progress) => {
                if (this.bodyParts.head) {
                    this.bodyParts.head.rotation.z = angle * Math.sin(progress * Math.PI);
                }
            },
            onComplete: () => {
                if (this.bodyParts.head) this.bodyParts.head.rotation.z = 0;
            }
        });
    }

    /**
     * Look-at direction for eyes
     */
    lookAt(target = { x: 0, y: 0 }) {
        this.faceState.eyeLookX = Math.max(-1, Math.min(1, target.x || 0));
        this.faceState.eyeLookY = Math.max(-1, Math.min(1, target.y || 0));
        this.applyFaceState();
    }

    /**
     * Mengatur warna kulit avatar (putih bersih, natural)
     * @param {number|string} color - e.g. 0xFFFFFF atau '#FFFFFF'
     */
    setSkinTone(color = 0xFFFFFF) {
        if (this.materials?.skinMat) {
            this.materials.skinMat.color.set(color);
        }
    }

    tweenFaceState(targetState, duration) {
        const startState = { ...this.faceState };
        this.activeTweens.push({
            t: 0,
            duration: Math.max(0.05, duration),
            update: (progress) => {
                const ease = this.easeInOutCubic(progress);
                for (const key in targetState) {
                    if (typeof targetState[key] === 'number') {
                        this.faceState[key] = startState[key] + (targetState[key] - startState[key]) * ease;
                    }
                }
                this.applyFaceState();
            }
        });
    }

    applyFaceState() {
        // Apply eyebrows
        const leftBrow = this.bodyParts.leftEyebrow;
        const rightBrow = this.bodyParts.rightEyebrow;
        if (leftBrow && rightBrow) {
            const h = this.faceState.eyebrowsHeight * 0.025;
            const s = this.faceState.eyebrowsSlant * 0.25;

            leftBrow.position.y = 0.096 + h;
            rightBrow.position.y = 0.096 + h;

            leftBrow.rotation.z = -0.05 + s;
            rightBrow.rotation.z = 0.05 - s;
        }

        // Apply mouth (smile, open, pucker, frown)
        const mouth = this.bodyParts.mouth;
        const upperLip = this.bodyParts.upperLip;
        const lowerLip = this.bodyParts.lowerLip;
        const teeth = this.bodyParts.teeth;

        if (mouth && upperLip && lowerLip && teeth) {
            const openAmt = this.faceState.mouthOpen;
            const smileAmt = this.faceState.mouthSmile;
            const puckerAmt = this.faceState.mouthPucker;
            const frownAmt = this.faceState.mouthFrown;

            // Mouth width & pucker
            const widthScale = 1.0 + (smileAmt * 0.3) - (puckerAmt * 0.45);
            mouth.scale.set(widthScale, 1.0, 1.0 + puckerAmt * 0.5);

            // Lip separation for mouth opening
            upperLip.position.y = 0.010 + openAmt * 0.012;
            lowerLip.position.y = -0.008 - openAmt * 0.022 - frownAmt * 0.008;

            // Lip curve for smile / frown
            upperLip.rotation.z = smileAmt * 0.12 - frownAmt * 0.15;
            lowerLip.rotation.z = -smileAmt * 0.12 + frownAmt * 0.15;

            // Teeth visibility
            teeth.visible = (smileAmt > 0.4 || openAmt > 0.15);
            teeth.position.y = 0.004 + (smileAmt * 0.004);
        }

        // Apply eyelids (Blink)
        const blinkAmt = Math.max(0, Math.min(1, this.faceState.eyeBlink));
        const eyelidRot = -Math.PI * 0.52 + (blinkAmt * Math.PI * 0.52);

        if (this.bodyParts.leftEye?.eyelid) {
            this.bodyParts.leftEye.eyelid.rotation.x = eyelidRot;
        }
        if (this.bodyParts.rightEye?.eyelid) {
            this.bodyParts.rightEye.eyelid.rotation.x = eyelidRot;
        }

        // Apply eye look-at
        const lookX = this.faceState.eyeLookX * 0.008;
        const lookY = this.faceState.eyeLookY * 0.006;
        if (this.bodyParts.leftEye?.pupilContainer) {
            this.bodyParts.leftEye.pupilContainer.position.set(lookX, lookY, 0);
        }
        if (this.bodyParts.rightEye?.pupilContainer) {
            this.bodyParts.rightEye.pupilContainer.position.set(lookX, lookY, 0);
        }
    }

    // ── Developer Coding API: Hand Positions at Mouth, Head, Chest ──

    /**
     * Pre-calibrated joint angles for hand targets (Mouth, Forehead, Temple, Cheek, Chest, etc.)
     */
    getPoseForLocation(side, location) {
        const isRight = side === 'right';
        const sign = isRight ? 1 : -1;

        const poses = {
            // 1. Tepat di depan mulut / bibir (cth: MAKAN, MINUM, BICARA)
            mouth: {
                upper: { sx: -0.55, sy: sign * 0.35, sz: sign * 0.88 },
                forearm: { ex: -2.25, ey: sign * 0.48, ez: sign * 0.32 },
                hand: { rx: 0.20, ry: -sign * 0.15, rz: sign * 0.10 }
            },
            // 2. Tepat di depan muka di bawah dagu (Posisi awal TERIMA KASIH, IBU, DAGU)
            chin: {
                upper: { sx: -0.52, sy: sign * 0.35, sz: sign * 0.90 },
                forearm: { ex: -2.20, ey: sign * 0.50, ez: sign * 0.35 },
                hand: { rx: 0.15, ry: -sign * 0.15, rz: sign * 0.10 }
            },
            // 3. Tepat di depan dahi / kepala (cth: PINTAR, TAHU, HALO)
            forehead: {
                upper: { sx: -1.35, sy: sign * 0.42, sz: -sign * 0.42 },
                forearm: { ex: -2.25, ey: sign * 0.28, ez: 0 },
                hand: { rx: 0.10, ry: sign * 0.25, rz: 0 }
            },
            // 4. Di pelipis samping kepala (cth: PAHAM, PIKIR, INGAT)
            temple: {
                upper: { sx: -1.18, sy: sign * 0.32, sz: -sign * 0.72 },
                forearm: { ex: -2.20, ey: sign * 0.48, ez: sign * 0.18 },
                hand: { rx: 0.15, ry: sign * 0.15, rz: 0 }
            },
            // 5. Di samping pipi (cth: IBU, TIDUR, MALU)
            cheek: {
                upper: { sx: -0.98, sy: sign * 0.42, sz: -sign * 0.62 },
                forearm: { ex: -2.05, ey: sign * 0.38, ez: sign * 0.12 },
                hand: { rx: 0.18, ry: sign * 0.30, rz: 0 }
            },
            // 6. Di depan dada (cth: SAYA, MAAF, SENANG)
            chest: {
                upper: { sx: -0.45, sy: sign * 0.52, sz: -sign * 0.42 },
                forearm: { ex: -1.60, ey: sign * 0.30, ez: sign * 0.15 },
                hand: { rx: 0.25, ry: sign * 0.40, rz: 0 }
            },
            // 7. Di depan perut / ruang bawah (cth: LAPAR, ISTIRAHAT)
            belly: {
                upper: { sx: -0.15, sy: sign * 0.40, sz: -sign * 0.30 },
                forearm: { ex: -1.30, ey: sign * 0.20, ez: 0 },
                hand: { rx: 0.30, ry: sign * 0.20, rz: 0 }
            },
            // 8. Ruang netral depan badan (cth: KAMU, BUKU, KERJA)
            neutral_front: {
                upper: { sx: -0.55, sy: sign * 0.15, sz: -sign * 0.25 },
                forearm: { ex: -1.15, ey: 0, ez: 0 },
                hand: { rx: 0.10, ry: 0, rz: 0 }
            },
            // 9. Di depan dan bawah menuju lawan bicara (Gerakan lanjutan TERIMA KASIH, MEMBERI, SILAKAN)
            front_down: {
                upper: { sx: -0.45, sy: sign * 0.15, sz: sign * 0.45 },
                forearm: { ex: -0.85, ey: sign * 0.20, ez: sign * 0.15 },
                hand: { rx: 0.25, ry: 0, rz: 0 }
            },
            // 10. Lambaian tinggi (cth: DADAH / HALO)
            wave_high: {
                upper: { sx: -0.85, sy: sign * 0.30, sz: -sign * 1.35 },
                forearm: { ex: -0.55, ey: sign * 0.30, ez: 0 },
                hand: { rx: 0, ry: sign * 0.35, rz: 0 }
            },
            // 10. Santai di samping badan
            rest: {
                upper: { sx: 0.10, sy: sign * 0.10, sz: -sign * 0.25 },
                forearm: { ex: -0.35, ey: sign * 0.20, ez: -sign * 0.05 },
                hand: { rx: 0.10, ry: sign * 0.10, rz: 0 }
            }
        };

        return poses[location] || poses.rest;
    }

    /**
     * Move hand to a named target location (mouth, forehead, temple, cheek, chest, etc.)
     * @param {string} side - 'right' or 'left'
     * @param {string} location - 'mouth', 'chin', 'forehead', 'temple', 'cheek', 'chest', 'belly', 'neutral_front', 'rest'
     * @param {string} shape - 'point', 'pinch', 'flat', 'fist', 'cup', 'thumb_up', 'v', 'open'
     * @param {number} duration - seconds
     */
    poseHand(side, location, shape = 'open', duration = 0.45) {
        const pose = this.getPoseForLocation(side, location);
        const prefix = side === 'right' ? 'right' : 'left';
        const upper = this.bodyParts[prefix + 'UpperArm'];
        const forearm = this.bodyParts[prefix + 'Forearm'];
        const hand = this.bodyParts[prefix + 'Hand'];

        if (!upper || !forearm || !hand) return;

        const startUpper = { sx: upper.rotation.x, sy: upper.rotation.y, sz: upper.rotation.z };
        const startForearm = { ex: forearm.rotation.x, ey: forearm.rotation.y, ez: forearm.rotation.z };
        const startHand = { rx: hand.rotation.x, ry: hand.rotation.y, rz: hand.rotation.z };

        this.setHandShape(side, shape);

        this.activeTweens.push({
            t: 0,
            duration: Math.max(0.1, duration),
            update: (progress) => {
                const ease = this.easeInOutCubic(progress);

                upper.rotation.x = this.lerp(startUpper.sx, pose.upper.sx, ease);
                upper.rotation.y = this.lerp(startUpper.sy, pose.upper.sy, ease);
                upper.rotation.z = this.lerp(startUpper.sz, pose.upper.sz, ease);

                forearm.rotation.x = this.lerp(startForearm.ex, pose.forearm.ex, ease);
                forearm.rotation.y = this.lerp(startForearm.ey, pose.forearm.ey, ease);
                forearm.rotation.z = this.lerp(startForearm.ez, pose.forearm.ez, ease);

                hand.rotation.x = this.lerp(startHand.rx, pose.hand.rx, ease);
                hand.rotation.y = this.lerp(startHand.ry, pose.hand.ry, ease);
                hand.rotation.z = this.lerp(startHand.rz, pose.hand.rz, ease);
            }
        });
    }

    /**
     * Move both hands simultaneously
     */
    poseBothHands(rightLocation, leftLocation, rightShape = 'open', leftShape = 'open', duration = 0.45) {
        this.poseHand('right', rightLocation, rightShape, duration);
        this.poseHand('left', leftLocation, leftShape, duration);
    }

    /**
     * Set Finger Pose / Handshape
     * @param {string} side - 'right' or 'left'
     * @param {string} shapeName - 'open', 'point', 'pinch', 'flat', 'fist', 'cup', 'thumb_up', 'v', 'spread'
     */
    setHandShape(side, shapeName = 'open') {
        const f = this.fingers[side];
        if (!f) return;

        // Reset helpers
        const curl = (finger, baseAngle, tipAngle) => {
            if (!finger) return;
            finger.base.rotation.x = baseAngle;
            finger.tip.rotation.x = tipAngle;
        };

        switch (shapeName) {
            case 'point':
                // Index extended straight, others curled tight, thumb folded
                curl(f.index, 0, 0);
                curl(f.middle, -1.6, -1.5);
                curl(f.ring, -1.6, -1.5);
                curl(f.pinky, -1.6, -1.5);
                curl(f.thumb, 0.4, 0.6);
                break;

            case 'pinch':
                // Thumb & index tips meet near mouth/temple, other fingers softly relaxed
                curl(f.index, -0.6, -0.9);
                curl(f.thumb, 0.7, 0.5);
                curl(f.middle, -0.9, -1.1);
                curl(f.ring, -1.2, -1.3);
                curl(f.pinky, -1.3, -1.4);
                break;

            case 'flat':
                // All 4 fingers straight together, thumb tucked beside palm
                curl(f.index, 0, 0);
                curl(f.middle, 0, 0);
                curl(f.ring, 0, 0);
                curl(f.pinky, 0, 0);
                curl(f.thumb, 0.2, 0.4);
                break;

            case 'fist':
                // All fingers curled tight
                curl(f.index, -1.65, -1.5);
                curl(f.middle, -1.65, -1.5);
                curl(f.ring, -1.65, -1.5);
                curl(f.pinky, -1.65, -1.5);
                curl(f.thumb, 0.8, 0.6);
                break;

            case 'cup':
                // Curved like holding a cup/glass
                curl(f.index, -0.7, -0.6);
                curl(f.middle, -0.7, -0.6);
                curl(f.ring, -0.7, -0.6);
                curl(f.pinky, -0.7, -0.6);
                curl(f.thumb, 0.5, 0.4);
                break;

            case 'thumb_up':
                // Thumb pointing up, others curled
                curl(f.thumb, -0.2, 0);
                curl(f.index, -1.6, -1.5);
                curl(f.middle, -1.6, -1.5);
                curl(f.ring, -1.6, -1.5);
                curl(f.pinky, -1.6, -1.5);
                break;

            case 'v':
            case 'peace':
                // Index & Middle extended in V
                curl(f.index, 0, 0);
                curl(f.middle, 0, 0);
                curl(f.ring, -1.6, -1.5);
                curl(f.pinky, -1.6, -1.5);
                curl(f.thumb, 0.6, 0.5);
                break;

            case 'open':
            case 'spread':
            default:
                // Relaxed open hand
                curl(f.index, -0.1, -0.1);
                curl(f.middle, -0.1, -0.1);
                curl(f.ring, -0.12, -0.12);
                curl(f.pinky, -0.15, -0.15);
                curl(f.thumb, 0, 0);
                break;
        }
    }

    /**
     * Memainkan keyframe animasi kustom secara langsung
     * @param {Array} keyframes - Array of keyframe objects
     * @param {number} duration - Durasi animasi dalam detik (default: 1.6)
     * @param {Function} onComplete - Callback setelah animasi selesai
     */
    playKeyframes(keyframes, duration = 1.6, onComplete = null) {
        if (!Array.isArray(keyframes) || keyframes.length === 0) return;

        this.animationQueue = [];
        this.currentAnimIndex = 0;
        this.currentKeyframes = keyframes;
        this.animProgress = 0;
        this.currentAnimDuration = duration;
        this.isAnimating = true;
        this.isPaused = false;
        this._returningToDefault = false;
        this.onAnimationComplete = onComplete;
    }

    /**
     * Memainkan gerakan isyarat BISINDO "Terima Kasih" yang tepat:
     * 1. Telapak tangan dominan menyentuh dagu
     * 2. Kemudian bergerak ke arah depan dan bawah menuju lawan bicara
     * 3. Diiringi anggukan santun (respectful nod) dan senyum ramah tulus
     * @param {Object} options - { duration: 1.6, dominant: 'right', onComplete: Function }
     */
    signThankYou(options = {}) {
        const duration = options.duration || 1.6;
        const dominant = options.dominant || 'right';
        const isRight = dominant === 'right';
        const sign = isRight ? 1 : -1;

        const currentRightArm = this.getCurrentArmState('right');
        const currentLeftArm = this.getCurrentArmState('left');

        const keyframes = [
            {
                t: 0,
                rArm: currentRightArm,
                lArm: currentLeftArm,
                rHand: { shape: 'flat', ry: 0, rx: 0 },
                lHand: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0, ry: 0, rz: 0 },
                face: { eyebrows: 0.1, smile: 0.5, mouth: 'smile' }
            },
            // Tahap 1 (t=0.32): Letakkan telapak tangan dominan menyentuh dagu
            {
                t: 0.32,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.52,
                    sy: sign * 0.35,
                    sz: sign * 0.90,
                    ex: -2.20,
                    ey: sign * 0.50,
                    ez: sign * 0.35
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'flat', ry: -sign * 0.15, rx: 0.15, rz: sign * 0.10 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: -0.04, ry: 0, rz: 0 },
                face: { eyebrows: 0.35, smile: 0.85, mouth: 'smile' }
            },
            // Tahap 2 (t=0.68): Gerakkan tangan tersebut ke arah DEPAN dan BAWAH menuju lawan bicara
            {
                t: 0.68,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.45,
                    sy: sign * 0.15,
                    sz: sign * 0.45,
                    ex: -0.85,
                    ey: sign * 0.20,
                    ez: sign * 0.15
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'flat', ry: 0, rx: 0.25, rz: 0 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.15, ry: 0, rz: 0 }, // Anggukan santun / terima kasih
                face: { eyebrows: 0.45, smile: 0.95, mouth: 'smile' }
            },
            // Tahap 3 (t=0.82): Tahan sejenak di depan-bawah agar terbaca jelas oleh lawan bicara
            {
                t: 0.82,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.45,
                    sy: sign * 0.15,
                    sz: sign * 0.45,
                    ex: -0.85,
                    ey: sign * 0.20,
                    ez: sign * 0.15
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'flat', ry: 0, rx: 0.25, rz: 0 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.15, ry: 0, rz: 0 },
                face: { eyebrows: 0.45, smile: 0.95, mouth: 'smile' }
            },
            // Tahap 4 (t=1.0): Kembali santai ke posisi netral
            {
                t: 1.0,
                rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2, ez: -0.05 },
                lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35, ey: -0.2, ez: 0.05 },
                rHand: { shape: 'open', ry: 0, rx: 0 },
                lHand: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0, ry: 0, rz: 0 },
                face: { eyebrows: 0, smile: 0.5, mouth: 'smile' }
            }
        ];

        this.playKeyframes(keyframes, duration, options.onComplete);
    }

    signTerimaKasih(options) {
        return this.signThankYou(options);
    }

    /**
     * Memainkan gerakan isyarat BISINDO "Makan" yang tepat:
     * 1. Tangan dominan bentuk menjepit (PINCH) berada tepat di depan mulut
     * 2. Menyuap ke depan mulut 2 kali secara ritmis
     * 3. Sambil ekspresi wajah mengunyah (mulut membuka dan mengatup mengunyah)
     * @param {Object} options - { duration: 1.8, dominant: 'right', onComplete: Function }
     */
    signEat(options = {}) {
        const duration = options.duration || 1.8;
        const dominant = options.dominant || 'right';
        const isRight = dominant === 'right';
        const sign = isRight ? 1 : -1;

        const currentRightArm = this.getCurrentArmState('right');
        const currentLeftArm = this.getCurrentArmState('left');

        const keyframes = [
            // t=0: Posisi awal
            {
                t: 0,
                rArm: currentRightArm,
                lArm: currentLeftArm,
                rHand: { shape: 'pinch', ry: 0, rx: 0 },
                lHand: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0, ry: 0, rz: 0 },
                face: { mouthOpen: 0, smile: 0.45 }
            },
            // t=0.20: Suapan 1 - Tangan tepat di depan mulut, mulut membuka menyambut suapan
            {
                t: 0.20,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.55,
                    sy: sign * 0.35,
                    sz: sign * 0.88,
                    ex: -2.25,
                    ey: sign * 0.48,
                    ez: sign * 0.32
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'pinch', ry: -sign * 0.15, rx: 0.20, rz: sign * 0.10 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.02, ry: 0, rz: 0 },
                face: { mouth: 'open', mouthOpen: 0.55, smile: 0.4 }
            },
            // t=0.34: Kunyah 1a - Tangan mundur sedikit, mulut mengatup mengunyah
            {
                t: 0.34,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.45,
                    sy: sign * 0.25,
                    sz: sign * 0.65,
                    ex: -1.85,
                    ey: sign * 0.35,
                    ez: sign * 0.20
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'pinch', ry: -sign * 0.10, rx: 0.15, rz: sign * 0.05 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.04, ry: 0, rz: 0 },
                face: { mouthOpen: 0.05, smile: 0.55 }
            },
            // t=0.46: Kunyah 1b - Mulut bergerak mengunyah (buka sedikit)
            {
                t: 0.46,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.46,
                    sy: sign * 0.26,
                    sz: sign * 0.68,
                    ex: -1.90,
                    ey: sign * 0.36,
                    ez: sign * 0.22
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'pinch', ry: -sign * 0.12, rx: 0.16, rz: sign * 0.06 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.01, ry: 0, rz: 0 },
                face: { mouthOpen: 0.35, smile: 0.5 }
            },
            // t=0.58: Kunyah 1c - Mulut mengatup lagi
            {
                t: 0.58,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.48,
                    sy: sign * 0.28,
                    sz: sign * 0.72,
                    ex: -1.95,
                    ey: sign * 0.38,
                    ez: sign * 0.24
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'pinch', ry: -sign * 0.13, rx: 0.17, rz: sign * 0.07 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.03, ry: 0, rz: 0 },
                face: { mouthOpen: 0.05, smile: 0.6 }
            },
            // t=0.70: Suapan 2 - Tangan kembali tepat di depan mulut, mulut membuka menyambut suapan
            {
                t: 0.70,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.55,
                    sy: sign * 0.35,
                    sz: sign * 0.88,
                    ex: -2.25,
                    ey: sign * 0.48,
                    ez: sign * 0.32
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'pinch', ry: -sign * 0.15, rx: 0.20, rz: sign * 0.10 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.02, ry: 0, rz: 0 },
                face: { mouth: 'open', mouthOpen: 0.55, smile: 0.4 }
            },
            // t=0.82: Kunyah 2a - Tangan mulai turun mundur, mulut mengatup mengunyah
            {
                t: 0.82,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.40,
                    sy: sign * 0.20,
                    sz: sign * 0.50,
                    ex: -1.50,
                    ey: sign * 0.30,
                    ez: sign * 0.15
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'pinch', ry: 0, rx: 0.10, rz: 0 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.04, ry: 0, rz: 0 },
                face: { mouthOpen: 0.08, smile: 0.65 }
            },
            // t=0.90: Kunyah 2b - Gerakan mengunyah terakhir dengan senyum puas
            {
                t: 0.90,
                [isRight ? 'rArm' : 'lArm']: {
                    sx: -0.20,
                    sy: sign * 0.15,
                    sz: sign * 0.30,
                    ex: -0.90,
                    ey: sign * 0.25,
                    ez: sign * 0.10
                },
                [!isRight ? 'rArm' : 'lArm']: {
                    sx: 0.1,
                    sy: -sign * 0.1,
                    sz: sign * 0.25,
                    ex: -0.35,
                    ey: -sign * 0.2,
                    ez: sign * 0.05
                },
                [isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0, rz: 0 },
                [!isRight ? 'rHand' : 'lHand']: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0.01, ry: 0, rz: 0 },
                face: { mouthOpen: 0.25, smile: 0.7 }
            },
            // t=1.0: Selesai - Kembali ke posisi siap dengan senyum ramah
            {
                t: 1.0,
                rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2, ez: -0.05 },
                lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35, ey: -0.2, ez: 0.05 },
                rHand: { shape: 'open', ry: 0, rx: 0 },
                lHand: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0, ry: 0, rz: 0 },
                face: { mouthOpen: 0, smile: 0.55, eyebrows: 0 }
            }
        ];

        this.playKeyframes(keyframes, duration, options.onComplete);
    }

    signMakan(options) {
        return this.signEat(options);
    }

    // ── Animation Sequence Player (Integrated with BISINDO Keyframes & Face) ──

    playSequence(sequence) {
        this.animationQueue = sequence.filter(item =>
            item.status === 'mapped' &&
            item.animation &&
            item.animation.keyframe_data
        );

        if (this.animationQueue.length === 0) {
            if (this.onAnimationComplete) {
                this.onAnimationComplete();
            }
            return;
        }

        this.currentAnimIndex = -1;
        this.isAnimating = true;
        this.isPaused = false;

        if (this.onAnimationStart) {
            this.onAnimationStart(this.animationQueue);
        }

        this.playNextAnimation();
    }

    playNextAnimation() {
        this.currentAnimIndex++;

        if (this.currentAnimIndex >= this.animationQueue.length) {
            // Sequence completed
            this.isAnimating = false;
            this.currentAnimIndex = -1;
            this.currentKeyframes = null;

            this.smoothReturnToDefault();

            if (this.onAnimationComplete) {
                this.onAnimationComplete();
            }
            return;
        }

        const item = this.animationQueue[this.currentAnimIndex];
        this.currentKeyframes = item.animation.keyframe_data.keyframes;
        this.animProgress = 0;
        this.currentAnimDuration = (item.animation.duration_ms || 1200) / 1000;

        if (this.onAnimationWordChange) {
            this.onAnimationWordChange(this.currentAnimIndex, item);
        }
    }

    playSpecificWord(index) {
        if (index < 0 || index >= this.animationQueue.length) return;

        this.currentAnimIndex = index - 1;
        this.isAnimating = true;
        this.isPaused = false;
        this.playNextAnimation();
    }

    smoothReturnToDefault() {
        this.currentKeyframes = [
            {
                t: 0,
                rArm: this.getCurrentArmState('right'),
                lArm: this.getCurrentArmState('left'),
                rHand: { shape: 'open', ry: 0 },
                lHand: { shape: 'open', ry: 0 },
                head: {
                    rx: this.bodyParts.head?.rotation.x || 0,
                    ry: this.bodyParts.head?.rotation.y || 0,
                    rz: this.bodyParts.head?.rotation.z || 0
                },
                face: {
                    eyebrows: this.faceState.eyebrowsHeight,
                    mouth: 'smile',
                    smile: this.faceState.mouthSmile
                }
            },
            {
                t: 1,
                rArm: { sx: 0.1, sy: 0.1, sz: -0.25, ex: -0.35, ey: 0.2, ez: -0.05 },
                lArm: { sx: 0.1, sy: -0.1, sz: 0.25, ex: -0.35, ey: -0.2, ez: 0.05 },
                rHand: { shape: 'open', ry: 0, rx: 0 },
                lHand: { shape: 'open', ry: 0, rx: 0 },
                head: { rx: 0, ry: 0, rz: 0 },
                face: {
                    eyebrows: 0,
                    mouth: 'smile',
                    smile: 0.5
                }
            }
        ];
        this.animProgress = 0;
        this.currentAnimDuration = 0.45;
        this._returningToDefault = true;
    }

    getCurrentArmState(side) {
        const prefix = side === 'right' ? 'right' : 'left';
        const upper = this.bodyParts[prefix + 'UpperArm'];
        const forearm = this.bodyParts[prefix + 'Forearm'];
        return {
            sx: upper?.rotation.x || 0,
            sy: upper?.rotation.y || 0,
            sz: upper?.rotation.z || 0,
            ex: forearm?.rotation.x || 0,
            ey: forearm?.rotation.y || 0,
            ez: forearm?.rotation.z || 0
        };
    }

    pause() {
        this.isPaused = true;
    }

    resume() {
        this.isPaused = false;
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        return this.isPaused;
    }

    replay() {
        if (this.animationQueue.length > 0) {
            this.currentAnimIndex = -1;
            this.isAnimating = true;
            this.isPaused = false;
            this.setDefaultPose();
            this.playNextAnimation();
        }
    }

    stop() {
        this.isAnimating = false;
        this.isPaused = false;
        this.currentAnimIndex = -1;
        this.currentKeyframes = null;
        this.animationQueue = [];
        this.setDefaultPose();
        this.setExpression('netral');
    }

    setSpeed(speed) {
        this.playbackSpeed = Math.max(0.25, Math.min(3, speed));
    }

    setCameraView(view) {
        if (!this.controls) return;

        const views = {
            front:  { pos: [0, 1.55, 3.4],   target: [0, 1.35, 0] },
            side:   { pos: [3.2, 1.55, 0.8], target: [0, 1.35, 0] },
            top:    { pos: [0, 4.5, 2.0],    target: [0, 1.2, 0] },
            close:  { pos: [0, 1.62, 1.5],   target: [0, 1.60, 0.1] }, // Focused on face & mouth
            hands:  { pos: [0, 1.40, 1.8],   target: [0, 1.42, 0.15] } // Focused on hands & chest
        };

        const v = views[view] || views.front;

        const startPos = this.camera.position.clone();
        const endPos = new THREE.Vector3(...v.pos);
        const startTarget = this.controls.target.clone();
        const endTarget = new THREE.Vector3(...v.target);

        let progress = 0;
        const duration = 650;
        const startTime = Date.now();

        const animateCamera = () => {
            progress = Math.min(1, (Date.now() - startTime) / duration);
            const ease = 1 - Math.pow(1 - progress, 3);

            this.camera.position.lerpVectors(startPos, endPos, ease);
            this.controls.target.lerpVectors(startTarget, endTarget, ease);
            this.controls.update();

            if (progress < 1) {
                requestAnimationFrame(animateCamera);
            }
        };
        animateCamera();
    }

    updateAnimation(deltaTime) {
        if (!this.currentKeyframes || this.isPaused) return;

        this.animProgress += (deltaTime * this.playbackSpeed) / this.currentAnimDuration;

        if (this.onAnimationProgress && !this._returningToDefault) {
            this.onAnimationProgress(this.animProgress, this.currentAnimIndex);
        }

        if (this.animProgress >= 1) {
            this.animProgress = 1;
            this.applyKeyframeAtProgress(1);

            if (this._returningToDefault) {
                this._returningToDefault = false;
                this.currentKeyframes = null;
                return;
            }

            if (!this.animationQueue || this.animationQueue.length === 0) {
                this.isAnimating = false;
                this.currentAnimIndex = -1;
                this.currentKeyframes = null;
                if (this.onAnimationComplete) {
                    this.onAnimationComplete();
                }
                return;
            }

            setTimeout(() => {
                if (this.isAnimating && !this.isPaused) {
                    this.playNextAnimation();
                }
            }, 180 / this.playbackSpeed);

            this.currentKeyframes = null;
            return;
        }

        this.applyKeyframeAtProgress(this.animProgress);
    }

    applyKeyframeAtProgress(progress) {
        if (!this.currentKeyframes || this.currentKeyframes.length < 2) return;

        let kfStart = this.currentKeyframes[0];
        let kfEnd = this.currentKeyframes[this.currentKeyframes.length - 1];

        for (let i = 0; i < this.currentKeyframes.length - 1; i++) {
            if (progress >= this.currentKeyframes[i].t && progress <= this.currentKeyframes[i + 1].t) {
                kfStart = this.currentKeyframes[i];
                kfEnd = this.currentKeyframes[i + 1];
                break;
            }
        }

        const range = kfEnd.t - kfStart.t;
        const localProgress = range > 0 ? (progress - kfStart.t) / range : 1;
        const ease = this.easeInOutCubic(localProgress);

        // Apply arm positions with full 3D range
        this.applyArmPose('right', kfStart.rArm, kfEnd.rArm, ease);
        this.applyArmPose('left', kfStart.lArm, kfEnd.lArm, ease);

        // Apply hand rotation & shapes
        this.applyHandPose('right', kfStart.rHand, kfEnd.rHand, ease);
        this.applyHandPose('left', kfStart.lHand, kfEnd.lHand, ease);

        // Apply head rotation
        if (kfStart.head && kfEnd.head && this.bodyParts.head) {
            this.bodyParts.head.rotation.x = this.lerp(kfStart.head.rx || 0, kfEnd.head.rx || 0, ease);
            this.bodyParts.head.rotation.y = this.lerp(kfStart.head.ry || 0, kfEnd.head.ry || 0, ease);
            this.bodyParts.head.rotation.z = this.lerp(kfStart.head.rz || 0, kfEnd.head.rz || 0, ease);
        }

        // Apply facial expressions (Eyebrows, Mouth, Eyes)
        const faceStart = kfStart.face || {};
        const faceEnd = kfEnd.face || {};

        if (faceStart.eyebrows !== undefined || faceEnd.eyebrows !== undefined) {
            const ebStart = typeof faceStart.eyebrows === 'number' ? faceStart.eyebrows : (faceStart.eyebrows === 'raised' ? 0.8 : (faceStart.eyebrows === 'furrowed' ? -0.7 : 0));
            const ebEnd = typeof faceEnd.eyebrows === 'number' ? faceEnd.eyebrows : (faceEnd.eyebrows === 'raised' ? 0.8 : (faceEnd.eyebrows === 'furrowed' ? -0.7 : 0));
            this.faceState.eyebrowsHeight = this.lerp(ebStart, ebEnd, ease);
        }

        if (faceStart.smile !== undefined || faceEnd.smile !== undefined) {
            this.faceState.mouthSmile = this.lerp(faceStart.smile ?? 0.5, faceEnd.smile ?? 0.5, ease);
        } else if (faceEnd.mouth === 'smile') {
            this.faceState.mouthSmile = 0.85;
        }

        if (faceStart.mouthOpen !== undefined || faceEnd.mouthOpen !== undefined) {
            this.faceState.mouthOpen = this.lerp(faceStart.mouthOpen || 0, faceEnd.mouthOpen || 0, ease);
        } else if (faceEnd.mouth === 'open') {
            this.faceState.mouthOpen = 0.5;
        } else if (faceEnd.mouth === 'o') {
            this.faceState.mouthPucker = 0.8;
            this.faceState.mouthOpen = 0.35;
        }

        this.applyFaceState();
    }

    applyArmPose(side, start, end, t) {
        if (!start || !end) return;

        const prefix = side === 'right' ? 'right' : 'left';
        const upper = this.bodyParts[prefix + 'UpperArm'];
        const forearm = this.bodyParts[prefix + 'Forearm'];

        if (upper) {
            upper.rotation.x = this.lerp(start.sx || 0, end.sx || 0, t);
            upper.rotation.y = this.lerp(start.sy || 0, end.sy || 0, t);
            upper.rotation.z = this.lerp(start.sz || 0, end.sz || 0, t);
        }
        if (forearm) {
            forearm.rotation.x = this.lerp(start.ex || 0, end.ex || 0, t);
            forearm.rotation.y = this.lerp(start.ey || 0, end.ey || 0, t);
            forearm.rotation.z = this.lerp(start.ez || 0, end.ez || 0, t);
        }
    }

    applyHandPose(side, start, end, t) {
        if (!start || !end) return;

        const prefix = side === 'right' ? 'right' : 'left';
        const hand = this.bodyParts[prefix + 'Hand'];

        if (hand) {
            hand.rotation.x = this.lerp(start.rx || 0, end.rx || 0, t);
            hand.rotation.y = this.lerp(start.ry || 0, end.ry || 0, t);
            hand.rotation.z = this.lerp(start.rz || 0, end.rz || 0, t);
        }

        const shape = t > 0.5 ? (end.shape || 'open') : (start.shape || 'open');
        this.setHandShape(side, shape);
    }

    lerp(a, b, t) {
        return a + (b - a) * t;
    }

    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    // ── Natural Idle & Life-like Micro-animations ──
    updateIdle(deltaTime) {
        this.idleTime += deltaTime;

        // 1. Natural Breathing
        const breathe = Math.sin(this.idleTime * 1.6) * 0.008;
        const subtleHeadSway = Math.sin(this.idleTime * 0.7) * 0.015;

        if (this.bodyParts.torso && !this.isAnimating) {
            this.bodyParts.torso.position.y = 1.12 + breathe;
        }

        if (this.bodyParts.head && !this.isAnimating) {
            this.bodyParts.head.rotation.y = subtleHeadSway;
        }

        // 2. Periodic Natural Eye Blinking
        if (this.idleTime - this.lastBlinkTime > this.nextBlinkInterval) {
            this.lastBlinkTime = this.idleTime;
            this.nextBlinkInterval = 2.8 + Math.random() * 2.5;
            this.blink();
        }

        // 3. Update custom active tweens
        for (let i = this.activeTweens.length - 1; i >= 0; i--) {
            const tw = this.activeTweens[i];
            tw.t += deltaTime;
            const progress = Math.min(1, tw.t / tw.duration);
            if (tw.update) tw.update(progress);
            if (progress >= 1) {
                if (tw.onComplete) tw.onComplete();
                this.activeTweens.splice(i, 1);
            }
        }
    }

    animate() {
        if (!this.isInitialized) return;

        requestAnimationFrame(() => this.animate());

        const deltaTime = this.clock.getDelta();

        if (this.isAnimating) {
            this.updateAnimation(deltaTime);
        }

        this.updateIdle(deltaTime);

        if (this.controls) {
            this.controls.update();
        }

        this.renderer.render(this.scene, this.camera);
    }

    onResize() {
        if (!this.canvas.parentElement) return;

        const width = this.canvas.parentElement.clientWidth;
        const height = this.canvas.parentElement.clientHeight;

        if (width === 0 || height === 0) return;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    dispose() {
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
        }
        if (this.renderer) {
            this.renderer.dispose();
        }
        if (this.controls) {
            this.controls.dispose();
        }
    }
}

// Export to window
window.AvatarController = AvatarController;
