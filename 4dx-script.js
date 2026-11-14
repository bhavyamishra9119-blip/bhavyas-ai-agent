/* ═══════════════════════════════════════════════════════════
   4DX — CINEMATIC LIQUID SILK WEBGL ENGINE
   Active Theory Inspired — Organic Silk Waves & Deep Space Void
   ═══════════════════════════════════════════════════════════ */

window.addEventListener('load', initApp);

let lenis;
let webglCore;

function destroyLenis() {
    if (window.lenis) {
        try { window.lenis.destroy(); } catch(e){}
        window.lenis = null;
    }
    if (typeof lenis !== 'undefined' && lenis) {
        try { lenis.destroy(); } catch(e){}
        lenis = null;
    }
    document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
    document.body.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.documentElement.style.touchAction = 'auto';
    document.body.style.touchAction = 'auto';
}
window.destroyLenis = destroyLenis;

function initApp() {
    splitTypography();
    webglCore = new WebGLCore();
    initCursor();

    initLenis();
    runPreloader(() => {
        initScrollTriggers();
    });
}

/* ═══════════════════════════════════════════════════════════
   1. LENIS SMOOTH SCROLL INTEGRATION
   ═══════════════════════════════════════════════════════════ */
function initLenis() {
    const isMobileDevice = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth <= 820;
    if (isMobileDevice) {
        destroyLenis();
        return;
    }
    const c4dx = document.getElementById('sec-4dx-container');
    if (!c4dx || c4dx.style.display === 'none' || c4dx.classList.contains('hidden')) {
        destroyLenis();
        return;
    }
    if (lenis || window.lenis) return;

    window.lenis = lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 2,
        infinite: false
    });

    lenis.on('scroll', () => {
        ScrollTrigger.update();
    });

    if (lenis && typeof lenis.raf === 'function') {
        gsap.ticker.add((time) => {
            if (lenis && typeof lenis.raf === 'function') {
                lenis.raf(time * 1000);
            }
        });
    }

    gsap.ticker.lagSmoothing(0);
}

/* ═══════════════════════════════════════════════════════════
   2. TYPOGRAPHY SPLITTING UTILITY
   ═══════════════════════════════════════════════════════════ */
function splitTypography() {
    document.querySelectorAll('[data-split]').forEach(el => {
        const type = el.dataset.splitType || 'chars';
        const text = el.textContent.trim();

        if (type === 'chars') {
            const words = text.split(/\s+/);
            el.innerHTML = words.map(word => {
                const charsHtml = word.split('').map(char => 
                    `<span class="char"><span class="char-inner">${char}</span></span>`
                ).join('');
                return `<span class="word-no-break" style="display: inline-block; white-space: nowrap; word-break: keep-all;">${charsHtml}</span>`;
            }).join(' ');
        } else {
            el.innerHTML = text.split(/\s+/).map(word =>
                `<span class="word-no-break" style="display: inline-block; white-space: nowrap; word-break: keep-all;"><span class="word"><span class="word-inner">${word}</span></span></span>`
            ).join(' ');
        }
    });
}

/* ═══════════════════════════════════════════════════════════
   3. WEBGL ENGINE — Organic Liquid Silk Ribbon Shader
   ═══════════════════════════════════════════════════════════ */

const silkVertexShader = `
uniform float uTime;
uniform vec2 uMouse;
uniform float uNoiseFreq;
uniform float uNoiseAmp;
uniform float uShockwave;

varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
varying float vWave;

// 3D Simplex Noise
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    
    vec3 pos = position;
    
    // Smooth organic silk wave movement
    float wave1 = snoise(vec3(pos.x * uNoiseFreq + uTime * 0.12, pos.y * uNoiseFreq + uTime * 0.08, uTime * 0.05)) * uNoiseAmp;
    float wave2 = sin(pos.x * 0.15 + pos.y * 0.15 + uTime * 0.4) * 0.4;
    
    // Mouse proximity deflection
    float distToMouse = distance(uv, uMouse * 0.5 + 0.5);
    float mouseDeflect = smoothstep(0.4, 0.0, distToMouse) * 1.5;
    
    // Shockwave pulse
    float shock = sin(distToMouse * 20.0 - uTime * 6.0) * exp(-distToMouse * 3.0) * uShockwave;
    
    float totalWave = wave1 + wave2 + mouseDeflect + shock;
    vWave = totalWave;
    
    pos.z += totalWave;
    vPosition = (modelViewMatrix * vec4(pos, 1.0)).xyz;
    
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const silkFragmentShader = `
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;

varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
varying float vWave;

void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(-vPosition);
    
    // Fresnel Rim Glow
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
    
    // Organic Liquid Silk Gradient Color
    vec3 color = mix(uColorA, uColorB, vUv.x + vWave * 0.15);
    color = mix(color, uColorC, fresnel * 0.6);
    
    // Subtle Specular Highlight
    vec3 lightDir = normalize(vec3(0.5, 1.0, 1.5));
    vec3 halfDir = normalize(lightDir + viewDir);
    float spec = pow(max(dot(normal, halfDir), 0.0), 24.0);
    
    // Edge Fade Vignette
    float edgeFade = smoothstep(0.5, 0.1, distance(vUv, vec2(0.5)));
    
    vec3 finalColor = (color * 0.35 + spec * 0.25 + fresnel * uColorC * 0.35) * edgeFade;
    
    gl_FragColor = vec4(finalColor, 0.7 * edgeFade);
}
`;

class WebGLCore {
    constructor() {
        this.canvas = document.getElementById('webgl');
        if (!this.canvas) return;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x030308); // Solid Deep Obsidian

        this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 0, 18);
        this.camera.lookAt(0, 0, 0);

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            alpha: false,
            antialias: true,
            powerPreference: "high-performance"
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x030308, 1.0);

        this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
        this.currentStage = 0;

        this.initSilkMesh();
        this.initDustParticles();
        this.bindEvents();
        this.animate();
    }

    initSilkMesh() {
        // High-subdivision plane for smooth silk waves
        const isMobileDevice = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth <= 820;
        const segs = isMobileDevice ? 24 : 120;
        const geometry = new THREE.PlaneGeometry(45, 45, segs, segs);

        this.shaderUniforms = {
            uTime: { value: 0 },
            uMouse: { value: new THREE.Vector2(0, 0) },
            uNoiseFreq: { value: 0.12 },
            uNoiseAmp: { value: 1.5 },
            uShockwave: { value: 0.0 },
            uColorA: { value: new THREE.Color(0x1e1b4b) }, // Deep Indigo
            uColorB: { value: new THREE.Color(0x0284c7) }, // Deep Sky Blue
            uColorC: { value: new THREE.Color(0x7c3aed) }  // Violet Accent
        };

        this.silkMaterial = new THREE.ShaderMaterial({
            vertexShader: silkVertexShader,
            fragmentShader: silkFragmentShader,
            uniforms: this.shaderUniforms,
            transparent: true,
            side: THREE.DoubleSide
        });

        this.silkMesh = new THREE.Mesh(geometry, this.silkMaterial);
        this.silkMesh.rotation.x = -0.3;
        this.silkMesh.position.z = -2;
        this.scene.add(this.silkMesh);
    }

    initDustParticles() {
        const count = 800;
        const pGeo = new THREE.BufferGeometry();
        const pPos = new Float32Array(count * 3);

        for (let i = 0; i < count * 3; i++) {
            pPos[i] = (Math.random() - 0.5) * 50;
        }

        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));

        const pMat = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.08,
            transparent: true,
            opacity: 0.25
        });

        this.dustParticles = new THREE.Points(pGeo, pMat);
        this.scene.add(this.dustParticles);
    }

    bindEvents() {
        window.addEventListener('mousemove', (e) => {
            this.mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
            this.mouse.targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
        });

        window.addEventListener('click', () => {
            this.triggerShockwave();
        });

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    triggerShockwave() {
        gsap.killTweensOf(this.shaderUniforms.uShockwave);
        this.shaderUniforms.uShockwave.value = 1.8;
        gsap.to(this.shaderUniforms.uShockwave, {
            value: 0.0,
            duration: 1.4,
            ease: 'power2.out'
        });
    }

    setStage(stageIndex) {
        this.currentStage = stageIndex;

        const stages = [
            { a: 0x1e1b4b, b: 0x0284c7, c: 0x7c3aed, amp: 1.5 }, // 00 Fluid Core (Indigo / Cyan / Violet)
            { a: 0x450a0a, b: 0x991b1b, c: 0xd97706, amp: 2.0 }, // Gap Disruption (Deep Crimson / Amber)
            { a: 0x78350f, b: 0xd97706, c: 0xf5a623, amp: 1.2 }, // D1 Focus (Rich Gold)
            { a: 0x0c4a6e, b: 0x0284c7, c: 0x38bdf8, amp: 1.4 }, // D2 Leverage (Deep Cyan Stream)
            { a: 0x064e3b, b: 0x059669, c: 0x34d399, amp: 1.3 }, // D3 Scoreboard (Deep Emerald)
            { a: 0x3b0764, b: 0x7c3aed, c: 0xc084fc, amp: 1.6 }, // D4 Cadence (Deep Purple)
            { a: 0x581c87, b: 0x0284c7, c: 0xf093fb, amp: 1.4 }  // Synthesis
        ];

        const target = stages[stageIndex] || stages[0];

        gsap.to(this.shaderUniforms.uColorA.value, { r: new THREE.Color(target.a).r, g: new THREE.Color(target.a).g, b: new THREE.Color(target.a).b, duration: 1.4 });
        gsap.to(this.shaderUniforms.uColorB.value, { r: new THREE.Color(target.b).r, g: new THREE.Color(target.b).g, b: new THREE.Color(target.b).b, duration: 1.4 });
        gsap.to(this.shaderUniforms.uColorC.value, { r: new THREE.Color(target.c).r, g: new THREE.Color(target.c).c, b: new THREE.Color(target.c).b, duration: 1.4 });

        gsap.to(this.shaderUniforms.uNoiseAmp, { value: target.amp, duration: 1.4 });
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = performance.now() * 0.001;
        this.shaderUniforms.uTime.value = time;

        // Smooth Mouse Inertia
        this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.04;
        this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.04;
        this.shaderUniforms.uMouse.value.set(this.mouse.x, this.mouse.y);

        // Silk Mesh Motion
        this.silkMesh.rotation.z = Math.sin(time * 0.1) * 0.05 + this.mouse.x * 0.1;
        this.silkMesh.rotation.y = this.mouse.x * 0.15;
        this.silkMesh.rotation.x = -0.3 + this.mouse.y * 0.1;

        // Dust particles rotation
        this.dustParticles.rotation.y = time * 0.01;

        this.renderer.render(this.scene, this.camera);
    }
}

/* ═══════════════════════════════════════════════════════════
   4. CUSTOM CURSOR
   ═══════════════════════════════════════════════════════════ */
function initCursor() {
    const cursor = document.getElementById('cursor');
    if (!cursor || window.innerWidth < 900) return;

    const ring = cursor.querySelector('.cursor-ring');
    const dot = cursor.querySelector('.cursor-dot');
    let mouseX = -100, mouseY = -100;
    let ringX = -100, ringY = -100;

    window.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        gsap.set(dot, { x: mouseX, y: mouseY });
    });

    function updateRing() {
        ringX += (mouseX - ringX) * 0.15;
        ringY += (mouseY - ringY) * 0.15;
        gsap.set(ring, { x: ringX, y: ringY });
        requestAnimationFrame(updateRing);
    }
    updateRing();

    document.querySelectorAll('a, button, .stat-card, .wig-card, .m-box, .cadence-card').forEach(el => {
        el.addEventListener('mouseenter', () => cursor.classList.add('hovering'));
        el.addEventListener('mouseleave', () => cursor.classList.remove('hovering'));
    });
}

/* ═══════════════════════════════════════════════════════════
   5. PRELOADER & INITIAL ANIMATION
   ═══════════════════════════════════════════════════════════ */
function runPreloader(onComplete) {
    const tl = gsap.timeline({
        onComplete: () => {
            const pEl = document.getElementById('preloader-4dx') || document.getElementById('preloader');
            if (pEl) pEl.style.display = 'none';
            if (onComplete) onComplete();
        }
    });

    tl.to('#preloaderFill', {
        width: '100%',
        duration: 1.2,
        ease: 'power2.inOut'
    });

    tl.call(() => {
        const pStatus = document.querySelector('.preloader-status');
        if (pStatus) pStatus.textContent = 'ENGINE READY';
    });

    tl.to('#preloader-4dx', {
        yPercent: -100,
        duration: 0.8,
        ease: 'power4.inOut'
    });

    // Hero entrance typography stagger
    tl.from('.hero-tag .char-inner', {
        yPercent: 110,
        stagger: 0.015,
        duration: 0.8,
        ease: 'power4.out'
    }, '-=0.4');

    tl.from('.hero-title .char-inner', {
        yPercent: 120,
        rotationX: -60,
        stagger: 0.02,
        duration: 1.0,
        ease: 'power4.out'
    }, '-=0.5');

    tl.from('.hero-sub .word-inner', {
        yPercent: 100,
        opacity: 0,
        stagger: 0.03,
        duration: 0.8,
        ease: 'power3.out'
    }, '-=0.5');

    tl.from('.scroll-hint', {
        opacity: 0,
        y: 20,
        duration: 0.6
    }, '-=0.3');
}

/* ═══════════════════════════════════════════════════════════
   6. GSAP SCROLLTRIGGERS
   ═══════════════════════════════════════════════════════════ */
function initScrollTriggers() {
    const stageDisplay = document.getElementById('stageDisplay');
    const progressBar = document.getElementById('progressBar');

    document.querySelectorAll('.sec').forEach((sec, idx) => {
        ScrollTrigger.create({
            trigger: sec,
            start: 'top 50%',
            end: 'bottom 50%',
            onEnter: () => updateStage(sec, idx),
            onEnterBack: () => updateStage(sec, idx)
        });
    });

    function updateStage(sec, idx) {
        const stageText = sec.dataset.stage || 'FLUID CORE';
        if (stageDisplay) stageDisplay.textContent = `STAGE ${stageText}`;
        if (webglCore) webglCore.setStage(idx);

        document.querySelectorAll('.nav-link').forEach((link, i) => {
            if (i === idx - 2) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    gsap.to(progressBar, {
        width: '100%',
        ease: 'none',
        scrollTrigger: {
            trigger: 'main',
            start: 'top top',
            end: 'bottom bottom',
            scrub: true
        }
    });

    gsap.to('.hero-content', {
        yPercent: -40,
        opacity: 0,
        scrollTrigger: {
            trigger: '.hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true
        }
    });

    document.querySelectorAll('.sec:not(.hero)').forEach(sec => {
        const chars = sec.querySelectorAll('.sec-eyebrow .char-inner, .sec-heading .char-inner, .disc-title .char-inner');
        const words = sec.querySelectorAll('.sec-body .word-inner, .disc-sub .word-inner');

        if (chars.length) {
            gsap.from(chars, {
                yPercent: 110,
                rotationX: -50,
                stagger: 0.015,
                duration: 0.9,
                ease: 'power4.out',
                scrollTrigger: {
                    trigger: sec,
                    start: 'top 75%'
                }
            });
        }

        if (words.length) {
            gsap.from(words, {
                yPercent: 100,
                opacity: 0,
                stagger: 0.025,
                duration: 0.8,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: sec,
                    start: 'top 70%'
                }
            });
        }
    });

    const statCards = document.querySelectorAll('.stat-card');
    gsap.from(statCards, {
        y: 60,
        opacity: 0,
        stagger: 0.15,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
            trigger: '.stats-row',
            start: 'top 75%'
        },
        onStart: () => {
            statCards.forEach(card => {
                const numEl = card.querySelector('.stat-num');
                if (!numEl) return;
                const target = parseInt(numEl.dataset.count, 10);
                gsap.to({ val: 0 }, {
                    val: target,
                    duration: 2.0,
                    ease: 'power2.out',
                    onUpdate: function() {
                        numEl.textContent = Math.round(this.targets()[0].val);
                    }
                });
            });
        }
    });

    const wigCards = document.querySelectorAll('.wig-card');
    const fadeCards = document.querySelectorAll('.fade-card');

    gsap.from(wigCards, {
        x: -40,
        opacity: 0,
        stagger: 0.1,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
            trigger: '.wig-stack',
            start: 'top 75%'
        },
        onComplete: () => {
            fadeCards.forEach(c => c.classList.add('faded-card'));
        }
    });

    const bars = document.querySelectorAll('.sb-bar-fill');
    gsap.to(bars, {
        height: (i, target) => target.parentElement.style.getPropertyValue('--val'),
        stagger: 0.15,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: {
            trigger: '.holographic-scoreboard',
            start: 'top 75%'
        }
    });

    const restartBtn = document.getElementById('restartBtn');
    if (restartBtn) {
        restartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (lenis) lenis.scrollTo(0, { duration: 1.5 });
        });

        restartBtn.addEventListener('mousemove', (e) => {
            const rect = restartBtn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            gsap.to(restartBtn, { x: x * 0.25, y: y * 0.25, duration: 0.3 });
        });

        restartBtn.addEventListener('mouseleave', () => {
            gsap.to(restartBtn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
        });
    }
}

window.proceedFrom4DXToLogin = function() {
  const container4dx = document.getElementById('sec-4dx-container');
  const welcomeScreen = document.getElementById('welcome-screen');
  const appContainer = document.querySelector('.app-container');

  if (appContainer) {
    appContainer.classList.add('hidden');
    appContainer.style.display = 'none';
  }
  
  destroyLenis();

  if (welcomeScreen) {
    welcomeScreen.style.display = 'flex';
    welcomeScreen.classList.remove('hidden');
    welcomeScreen.style.opacity = '1';
    welcomeScreen.style.zIndex = '999998';
  }

  if (container4dx) {
    container4dx.style.transition = 'opacity 0.45s ease';
    container4dx.style.opacity = '0';
    setTimeout(() => {
      container4dx.classList.add('hidden');
      container4dx.style.display = 'none';
      document.body.style.cursor = 'default';
      if (welcomeScreen) {
        welcomeScreen.style.zIndex = '999999';
      }
    }, 450);
  }
};

window.returnToWebsiteShowcase = function() {
  const container4dx = document.getElementById('sec-4dx-container');
  const welcomeScreen = document.getElementById('welcome-screen');
  const appContainer = document.querySelector('.app-container');

  if (welcomeScreen) {
    welcomeScreen.classList.add('hidden');
    welcomeScreen.style.display = 'none';
  }
  if (appContainer) {
    appContainer.classList.add('hidden');
    appContainer.style.display = 'none';
  }

  if (container4dx) {
    container4dx.classList.remove('hidden');
    container4dx.style.display = 'block';
    container4dx.style.opacity = '1';
    container4dx.style.visibility = 'visible';
    container4dx.style.pointerEvents = 'auto';
  }

  // Allow long-page document scrolling for 4DX sections
  document.documentElement.style.overflow = 'auto';
  document.documentElement.style.height = 'auto';
  document.body.style.overflow = 'auto';
  document.body.style.height = 'auto';

  // Re-initialize Lenis if needed
  if (typeof initLenis === 'function' && !lenis) {
    try { initLenis(); } catch(e){}
  }

  // Trigger resize so WebGL canvas updates
  window.dispatchEvent(new Event('resize'));
  if (typeof webglCore !== 'undefined' && webglCore && webglCore.renderer) {
    try {
      webglCore.camera.aspect = window.innerWidth / window.innerHeight;
      webglCore.camera.updateProjectionMatrix();
      webglCore.renderer.setSize(window.innerWidth, window.innerHeight);
    } catch(e){}
  }

  // Refresh ScrollTrigger
  if (typeof ScrollTrigger !== 'undefined' && ScrollTrigger.refresh) {
    try {
      setTimeout(() => ScrollTrigger.refresh(), 100);
    } catch(e){}
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
};

window.openWorkspaceDashboard = function() {
  const container4dx = document.getElementById('sec-4dx-container');
  const welcomeScreen = document.getElementById('welcome-screen');
  const overlay = document.getElementById('warp-transition-overlay');
  const appContainer = document.querySelector('.app-container');
  const dashboardView = document.getElementById('dashboard-view');
  const chatView = document.getElementById('chat-view');

  // Stop & destroy Lenis on workspace entry to prevent Lenis from capturing workspace wheel events
  destroyLenis();

  if (container4dx) {
    container4dx.classList.add('hidden');
    container4dx.style.display = 'none';
  }
  if (welcomeScreen) {
    welcomeScreen.classList.add('hidden');
    welcomeScreen.style.display = 'none';
  }
  if (overlay) {
    overlay.classList.add('hidden');
    overlay.style.display = 'none';
  }
  if (appContainer) {
    appContainer.classList.remove('hidden');
    appContainer.style.display = 'flex';
  }
  if (dashboardView) {
    dashboardView.classList.remove('hidden');
    dashboardView.style.display = 'flex';
    dashboardView.style.flexDirection = 'column';
  }
  if (chatView) {
    chatView.classList.add('hidden');
  }

  try {
    sessionStorage.setItem('bhavya_active_session', 'true');
  } catch(e) {}

  if (typeof updateActiveOperatorUI === 'function') {
    try { updateActiveOperatorUI(); } catch(e) {}
  }
  if (typeof showDashboard === 'function') {
    try { showDashboard(); } catch(e) {}
  }
};
