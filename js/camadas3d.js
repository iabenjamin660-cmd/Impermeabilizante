// Corte 3D do sistema de impermeabilização com manta asfáltica soldada.
// Laje -> primer -> manta (faixas sobrepostas e soldadas) -> proteção mecânica.
// O visitante separa as camadas, escolhe uma na lista e gira a peça com o dedo ou o mouse.
import * as THREE from './three.module.min.js';

const host = document.querySelector('[data-camadas]');
if (host) init(host);

function init(host) {
  const stage = host.querySelector('.camadas__stage');
  const poster = host.querySelector('.camadas__poster');
  const items = [...host.querySelectorAll('[data-layer]')];
  const toggle = host.querySelector('[data-explode]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  } catch (e) { return; } // sem WebGL: fica a imagem estática
  renderer.setClearColor(0xebe7df, 1);
  let failed = false;
  renderer.debug.onShaderError = () => { failed = true; renderer.domElement.style.display = 'none'; };
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.appendChild(renderer.domElement);
  host.classList.add('is-live');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // luz de fim de tarde sobre a laje
  scene.add(new THREE.HemisphereLight(0xf3efe6, 0x2a3442, 1.25));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sun.position.set(5, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9fb6d6, 0.9);
  rim.position.set(-6, 3, -5);
  scene.add(rim);

  // ---------- texturas desenhadas em canvas ----------
  function canvasTex(w, h, draw, repeat = [1, 1]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 4;
    return t;
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function speckle(ctx, w, h, base, n, cols, r = [0.4, 1.6]) {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = cols[(Math.random() * cols.length) | 0];
      ctx.globalAlpha = rnd(0.25, 0.9);
      ctx.beginPath(); ctx.arc(rnd(0, w), rnd(0, h), rnd(r[0], r[1]), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const concreteTex = canvasTex(512, 512, (c, w, h) => {
    speckle(c, w, h, '#a9a69f', 9000, ['#8f8c86', '#bdb9b1', '#7d7a74', '#c9c5bd'], [0.5, 2.2]);
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(60,58,54,.35)'; c.beginPath(); c.arc(rnd(0, w), rnd(0, h), rnd(1.5, 4), 0, 7); c.fill(); }
  }, [2, 2]);
  const mortarTex = canvasTex(512, 512, (c, w, h) => {
    speckle(c, w, h, '#cfcac0', 7000, ['#bdb7ac', '#ddd8cf', '#b2aca1', '#e4dfd6'], [0.4, 1.4]);
  }, [2, 2]);
  const primerTex = canvasTex(256, 256, (c, w, h) => {
    speckle(c, w, h, '#2b2119', 2500, ['#3a2c21', '#1d1611', '#47372a'], [0.5, 2]);
  }, [3, 3]);
  // manta: grânulos escuros e a impressão amarela das faixas, como nas obras
  const mantaTex = canvasTex(1024, 512, (c, w, h) => {
    speckle(c, w, h, '#17181a', 26000, ['#222326', '#0d0e0f', '#2c2d31', '#1b1c1f'], [0.6, 1.8]);
    c.fillStyle = '#d8c62a';
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 8; col++) {
        const x = 40 + col * 124, y = 70 + row * 170;
        c.globalAlpha = 0.92;
        for (let k = 0; k < 5; k++) c.fillRect(x + k * 14, y, 8, 46);
      }
    }
    c.globalAlpha = 1;
  }, [1, 1]);

  // ---------- geometria ----------
  const W = 4.2, D = 3.0;
  const root = new THREE.Group();
  scene.add(root);

  const mat = (o) => new THREE.MeshStandardMaterial(o);
  const layers = [];
  function addLayer(key, obj, baseY) {
    obj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.key = key; } });
    obj.position.y = baseY;
    root.add(obj);
    layers.push({ key, obj, baseY, y: baseY, lift: 0, dim: 1 });
  }

  // laje de concreto, com as pontas da armadura no corte
  const laje = new THREE.Group();
  const lajeH = 0.62;
  const lajeMesh = new THREE.Mesh(new THREE.BoxGeometry(W, lajeH, D), mat({ map: concreteTex, roughness: 0.95, metalness: 0 }));
  lajeMesh.position.y = -lajeH / 2;
  laje.add(lajeMesh);
  const rebarMat = mat({ color: 0x6b4a36, roughness: 0.6, metalness: 0.5 });
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), rebarMat);
    r.rotation.x = Math.PI / 2;
    r.position.set(-W / 2 + 0.35 + i * 0.58, -lajeH * 0.62, D / 2 + 0.03);
    laje.add(r);
  }
  addLayer('laje', laje, 0);

  // primer asfáltico
  const primer = new THREE.Mesh(new THREE.BoxGeometry(W, 0.035, D), mat({ map: primerTex, roughness: 0.35, metalness: 0.05 }));
  primer.position.y = 0.0175;
  const primerG = new THREE.Group(); primerG.add(primer);
  addLayer('primer', primerG, 0);

  // manta asfáltica: três faixas com sobreposição de 10 cm e cordão de solda
  const manta = new THREE.Group();
  const stripW = 1.55, overlap = 0.14, t = 0.055;
  const mantaMat = mat({ map: mantaTex, roughness: 0.78, metalness: 0.02 });
  const seams = [];
  const seamMat = mat({ color: 0x0b0b0c, roughness: 0.25, metalness: 0.1, emissive: new THREE.Color(0xff6a1a), emissiveIntensity: 0 });
  for (let i = 0; i < 3; i++) {
    const x0 = -W / 2 + i * (stripW - overlap);
    const w = Math.min(stripW, W / 2 - x0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, D), mantaMat);
    m.position.set(x0 + w / 2, t / 2 + i * 0.012, 0);
    m.material = mantaMat;
    manta.add(m);
    if (i > 0) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, D, 12), seamMat);
      s.rotation.x = Math.PI / 2;
      s.position.set(x0 + 0.005, t + i * 0.012, 0);
      manta.add(s);
      seams.push(s);
    }
  }
  addLayer('manta', manta, 0.035);

  // proteção mecânica em argamassa
  const prot = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, D), mat({ map: mortarTex, roughness: 0.92 }));
  prot.position.y = 0.1;
  const protG = new THREE.Group(); protG.add(prot);
  addLayer('protecao', protG, 0.035 + t + 0.03);

  // sombra no chão
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -lajeH - 0.001; ground.receiveShadow = true;
  scene.add(ground);

  // chama do maçarico que percorre a emenda
  const flame = new THREE.PointLight(0xff7a2a, 0, 1.6, 2);
  scene.add(flame);

  // ---------- estado ----------
  const gaps = { laje: 0, primer: 0.55, manta: 1.15, protecao: 1.85 };
  let exploded = 0, explodeTarget = 0, active = null;
  let yaw = -0.62, pitch = 0.5, yawTarget = yaw, pitchTarget = pitch;
  let dragging = false, lastX = 0, lastY = 0, idle = 0;
  let heat = 0;
  let weld = reduce ? 1 : 0; // 0..1 progresso da solda na primeira aparição

  function setExploded(on) {
    explodeTarget = on ? 1 : 0;
    toggle.setAttribute('aria-pressed', String(on));
    toggle.textContent = on ? 'Juntar as camadas' : 'Separar as camadas';
    kick();
  }
  function setActive(key) {
    active = key;
    items.forEach(li => li.setAttribute('aria-pressed', String(li.dataset.layer === key)));
    if (key && explodeTarget === 0) setExploded(true);
    kick();
  }
  toggle.addEventListener('click', () => { setExploded(explodeTarget === 0); if (explodeTarget === 0) setActive(null); });
  items.forEach(li => {
    li.addEventListener('click', () => setActive(active === li.dataset.layer ? null : li.dataset.layer));
    li.addEventListener('pointerenter', () => { if (matchMedia('(hover: hover)').matches) { hoverKey = li.dataset.layer; kick(); } });
    li.addEventListener('pointerleave', () => { hoverKey = null; kick(); });
  });
  let hoverKey = null;

  // arrastar para girar
  const cv = renderer.domElement;
  cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; cv.setPointerCapture(e.pointerId); host.classList.add('is-drag'); });
  cv.addEventListener('pointermove', e => {
    if (!dragging) return;
    yawTarget += (e.clientX - lastX) * 0.008;
    pitchTarget = Math.max(0.18, Math.min(1.05, pitchTarget + (e.clientY - lastY) * 0.004));
    lastX = e.clientX; lastY = e.clientY; idle = 0; kick();
  });
  const end = () => { dragging = false; host.classList.remove('is-drag'); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  // ---------- tamanho ----------
  function resize() {
    const r = stage.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 42 : 30;
    camera.updateProjectionMatrix();
    kick();
  }
  new ResizeObserver(resize).observe(stage);

  // ---------- laço (só roda quando visível) ----------
  let visible = false, running = false, started = false, tPrev = 0, settle = 0;
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !started) {
      started = true;
      if (!reduce) setTimeout(() => { if (explodeTarget === 0 && active === null) setExploded(true); }, 1600);
    }
    if (visible) kick();
  }, { threshold: 0.25 }).observe(host);

  function kick() { if (failed) return; settle = 0; if (!running && visible) { running = true; tPrev = performance.now(); requestAnimationFrame(loop); } }

  const ease = (cur, tgt, k, dt) => cur + (tgt - cur) * (1 - Math.exp(-k * dt));
  function loop(now) {
    const dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
    const k = reduce ? 60 : 5;
    exploded = ease(exploded, explodeTarget, k, dt);
    yaw = ease(yaw, yawTarget, reduce ? 60 : 8, dt);
    pitch = ease(pitch, pitchTarget, reduce ? 60 : 8, dt);
    if (weld < 1 && visible) weld = Math.min(1, weld + dt / 3.2);

    const focus = hoverKey || active;
    for (const L of layers) {
      const lift = focus === L.key ? 0.28 : 0;
      L.lift = ease(L.lift, lift * exploded, k, dt);
      L.obj.position.y = L.baseY + gaps[L.key] * exploded + L.lift;
      const dim = focus && focus !== L.key ? 0.35 : 1;
      L.dim = ease(L.dim, dim, k, dt);
      L.obj.traverse(m => { if (m.isMesh) { const tr = L.dim < 0.99; if (m.material.transparent !== tr) { m.material.transparent = tr; m.material.depthWrite = !tr; m.material.needsUpdate = true; } m.material.opacity = L.dim; } });
    }

    // solda: o cordão acende da frente para o fundo e esfria
    heat = weld < 1 ? 1 : Math.max(0, heat - dt * 0.5);
    seamMat.emissiveIntensity = reduce ? 0 : heat * 1.4;
    if (!reduce && weld < 1 && seams.length) {
      const s = seams[weld < 0.5 ? 0 : 1];
      const p = (weld % 0.5) / 0.5;
      const wp = new THREE.Vector3(); s.getWorldPosition(wp);
      flame.position.set(wp.x, wp.y + 0.12, D / 2 - p * D);
      flame.intensity = 2.2 + Math.sin(now * 0.04) * 0.6;
    } else flame.intensity = ease(flame.intensity, 0, 6, dt);

    // câmera em órbita
    const R = camera.aspect < 1 ? 13 : 11;
    const cy = -0.05 + exploded * 0.55;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * R, cy + Math.sin(pitch) * R, Math.cos(yaw) * Math.cos(pitch) * R);
    camera.lookAt(0, cy, 0);
    renderer.render(scene, camera);

    const moving = Math.abs(exploded - explodeTarget) > 0.001 || Math.abs(yaw - yawTarget) > 0.0005 || dragging || weld < 1 || heat > 0.01;
    settle = moving ? 0 : settle + 1;
    if (visible && settle < 30) requestAnimationFrame(loop); else running = false;
  }
  resize();
}
