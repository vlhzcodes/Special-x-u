import * as THREE from 'three';
import { buildBouquet, buildCellophane, buildSparkles, buildStars, LETTER } from './bouquet.js';
import { createStarText } from './intro.js';

const $ = (id) => document.getElementById(id);
const sceneEl = $('scene'), introEl = $('intro'), glowEl = $('glow'), hint = $('hint'), modal = $('modal');

// ---------- Three.js ----------
const renderer = new THREE.WebGLRenderer({ canvas: sceneEl, antialias: false, powerPreference: 'high-performance' });
const PR = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(PR);
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
const TARGET = new THREE.Vector3(0, -0.35, 0);

const shared = { uTime: { value: 0 }, uScale: { value: 400 }, uPR: { value: PR } };

const vert = /* glsl */`
  attribute float size; attribute float seed; attribute vec3 color;
  uniform float uTime, uScale, uPR, uBase, uTwinkle, uDrift;
  varying vec3 vColor; varying float vA;
  void main(){
    vec3 p = position;
    p += uDrift * vec3(sin(uTime*.7 + seed*40.), sin(uTime*.5 + seed*30.)*1.6, cos(uTime*.6 + seed*20.));
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    float tw = sin(uTime * (1.5 + seed*3.) + seed * 60.);
    vA = 1. - uTwinkle * (.5 + .5 * tw);
    vColor = color;
    gl_PointSize = max(1., size * uBase * uScale * uPR / -mv.z * (1. + .15*tw*uTwinkle));
  }`;
const fragSolid = /* glsl */`
  varying vec3 vColor; varying float vA;
  void main(){
    vec2 c = gl_PointCoord - .5; float d = length(c);
    // "píxel" cuadrado, con un leve bisel como punto de bordado
    vec2 q = abs(c); float e = max(q.x, q.y);
    float bevel = 1.08 - .28 * smoothstep(.25, .5, e) + .06 * (c.y < 0. ? 1. : -1.) * step(.3, e);
    gl_FragColor = vec4(vColor * bevel * vA, 1.);
  }`;
const fragGlow = /* glsl */`
  uniform float uCross;
  varying vec3 vColor; varying float vA;
  void main(){
    vec2 c = gl_PointCoord - .5; float d = length(c);
    float a = smoothstep(.5, 0., d); a *= a;
    float cr = max(0., 1. - abs(c.x) * 14.) * max(0., 1. - abs(c.y) * 2.2) + max(0., 1. - abs(c.y) * 14.) * max(0., 1. - abs(c.x) * 2.2);
    gl_FragColor = vec4(vColor, (a + cr * .5 * uCross) * vA);
  }`;

const mats = [];
function points(data, opts) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(data.position, 3));
  g.setAttribute('color', new THREE.BufferAttribute(data.color, 3));
  g.setAttribute('size', new THREE.BufferAttribute(data.size, 1));
  g.setAttribute('seed', new THREE.BufferAttribute(data.seed, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...shared, uBase: { value: opts.base }, uTwinkle: { value: opts.twinkle },
      uDrift: { value: opts.drift || 0 }, uCross: { value: opts.cross ?? 1 } },
    vertexShader: vert, fragmentShader: opts.glow ? fragGlow : fragSolid,
    transparent: !!opts.glow, depthWrite: !opts.glow,
    blending: opts.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  mats.push(m);
  return new THREE.Points(g, m);
}

const bouquet = new THREE.Group();
bouquet.add(points(buildBouquet(), { base: 0.042, twinkle: 0.08 }));
bouquet.add(points(buildCellophane(), { base: 0.05, twinkle: 0.35, glow: true, cross: 0 }));
bouquet.add(points(buildSparkles(380), { base: 0.085, twinkle: 0.9, glow: true, drift: 0.12 }));
scene.add(bouquet);
scene.add(points(buildStars(1400), { base: 0.85, twinkle: 0.8, glow: true }));

// ---------- Carta 3D metida entre las flores ----------
function paperTexture(w, h, front) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, w, h);
  lg.addColorStop(0, '#ecd7a8'); lg.addColorStop(1, '#d2b178');
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) {                         // manchas de papel viejo
    const x = Math.random() * w, y = Math.random() * h, r = (0.1 + Math.random() * 0.3) * w;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(${Math.random() < 0.5 ? '130,85,35' : '255,245,220'},${0.08 + Math.random() * 0.12})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < w * h / 25; i++) {                 // grano
    g.fillStyle = `rgba(90,60,20,${Math.random() * 0.08})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }
  const edge = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62);
  edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(95,60,20,.5)');
  g.fillStyle = edge; g.fillRect(0, 0, w, h);
  if (front) {
    const cx = w / 2, cy = h * 0.56;
    const tri = (pts, fill, shadow) => {
      g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      if (shadow) { g.shadowColor = 'rgba(70,40,10,.45)'; g.shadowBlur = w * 0.012; g.shadowOffsetY = w * 0.004; }
      g.fillStyle = fill; g.fill(); g.restore();
    };
    tri([[0, 0], [cx * 1.04, cy - h * 0.02], [0, h]], 'rgba(255,240,210,.10)', true);
    tri([[w, 0], [cx * 0.96, cy - h * 0.02], [w, h]], 'rgba(120,80,30,.06)', true);
    tri([[0, h], [cx, cy - h * 0.08], [w, h]], 'rgba(110,70,25,.08)', true);
    tri([[0, 0], [w, 0], [cx, cy]], 'rgba(255,245,220,.14)', true);
    // sello de lacre
    const sr = h * 0.17;
    g.save(); g.translate(cx, cy);
    g.shadowColor = 'rgba(40,0,0,.6)'; g.shadowBlur = sr * 0.3; g.shadowOffsetY = sr * 0.08;
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2, rr = sr * (1 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 9));
      i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(rr, 0);
    }
    const wax = g.createRadialGradient(-sr * 0.3, -sr * 0.35, sr * 0.1, 0, 0, sr * 1.1);
    wax.addColorStop(0, '#e2444e'); wax.addColorStop(0.5, '#b0121f'); wax.addColorStop(1, '#5e0510');
    g.fillStyle = wax; g.fill();
    g.shadowColor = 'transparent';
    g.beginPath(); g.arc(0, 0, sr * 0.7, 0, Math.PI * 2);
    g.lineWidth = sr * 0.07; g.strokeStyle = 'rgba(80,0,8,.55)'; g.stroke();
    g.fillStyle = 'rgba(255,170,170,.55)';
    g.font = `${sr * 1.05}px "Great Vibes", cursive`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('J', 0, sr * 0.08);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const card = new THREE.Group();
const cardGeo = new THREE.PlaneGeometry(LETTER.w, LETTER.h);
const front = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ map: paperTexture(1024, 710, true) }));
const back = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ map: paperTexture(512, 355, false) }));
back.rotation.y = Math.PI;
const halo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,190,220,.9)'); rg.addColorStop(1, 'rgba(255,150,200,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0,
}));
halo.scale.set(LETTER.w * 2, LETTER.h * 2.4, 1);
halo.position.z = -0.08;
const hit = new THREE.Mesh(new THREE.PlaneGeometry(LETTER.w * 1.35, LETTER.h * 1.6), new THREE.MeshBasicMaterial({ visible: false }));
card.add(halo, front, back, hit);
card.position.set(...LETTER.pos);
card.rotation.x = LETTER.tiltX;
card.rotation.z = -0.04;
bouquet.add(card);
document.fonts?.ready.then(() => { front.material.map = paperTexture(1024, 710, true); front.material.needsUpdate = true; });

// ---------- Cámara orbital suave ----------
const cam = { yaw: -1.4, pitch: 0.3, tYaw: -1.4, tPitch: 0.3, vYaw: 0, vPitch: 0, dist: 20, fit: 9 };
const PITCH_MIN = -0.3, PITCH_MAX = 1.15;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  shared.uScale.value = h / (2 * t);
  cam.fit = Math.max(6.6 / (2 * t), 4.7 / (2 * t * camera.aspect));
}
window.addEventListener('resize', resize);
resize();

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let dragging = false, lastX = 0, lastY = 0, lastMove = 0, downX = 0, downY = 0, downT = 0, interacted = false, lastInteract = 0;
sceneEl.addEventListener('pointerdown', (e) => {
  if (!ready) return;
  dragging = true; lastX = downX = e.clientX; lastY = downY = e.clientY; lastMove = downT = performance.now();
  cam.vYaw = cam.vPitch = 0;
  sceneEl.setPointerCapture(e.pointerId);
});
sceneEl.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  const k = 5.2 / Math.min(window.innerWidth, 600);
  cam.tYaw -= dx * k;
  cam.tPitch = THREE.MathUtils.clamp(cam.tPitch + dy * k, PITCH_MIN, PITCH_MAX);
  const now = performance.now(), dt = Math.max(8, now - lastMove);
  cam.vYaw = (-dx * k) / dt * 16; cam.vPitch = (dy * k) / dt * 16;
  lastMove = now; lastInteract = now;
  if (!interacted && Math.hypot(e.clientX - downX, e.clientY - downY) > 30) { interacted = true; setTimeout(() => hint.classList.remove('on'), 2500); }
});
sceneEl.addEventListener('pointerup', (e) => {
  if (!dragging) return;
  dragging = false; lastInteract = performance.now();
  const tap = Math.hypot(e.clientX - downX, e.clientY - downY) < 12 && performance.now() - downT < 500;
  if (!tap) return;
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (ray.intersectObject(hit).length) { cam.vYaw = cam.vPitch = 0; openLetter(); }
});
sceneEl.addEventListener('pointercancel', () => { dragging = false; });

// ---------- Carta abierta ----------
let timers = [], openedAt = 0;
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
function openLetter() {
  timers.forEach(clearTimeout); timers = [];
  openedAt = performance.now();
  modal.className = 'show'; modal.setAttribute('aria-hidden', 'false');
  hint.classList.remove('on');
  later(750, () => modal.classList.add('opened'));
  later(1500, () => modal.classList.add('rise'));
  later(2400, () => { modal.classList.add('read'); startReveal(); });
}
// El texto aparece párrafo por párrafo conforme se baja en la carta
const letterEl = $('letter'), moreEl = letterEl.querySelector('.more');
const paras = [...letterEl.querySelectorAll('#letter-text p')];
let revealer = null;
function startReveal() {
  revealer = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.transitionDelay = `${i * 0.18}s`;
      e.target.classList.add('seen');
      revealer.unobserve(e.target);
    });
  }, { root: letterEl, rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  paras.forEach((p) => revealer.observe(p));
  updateMore();
}
function stopReveal() {
  revealer?.disconnect(); revealer = null;
  paras.forEach((p) => { p.classList.remove('seen'); p.style.transitionDelay = ''; });
  moreEl.classList.remove('gone');
}
function updateMore() {
  moreEl.classList.toggle('gone', letterEl.scrollTop + letterEl.clientHeight >= letterEl.scrollHeight - 40);
}
letterEl.addEventListener('scroll', updateMore, { passive: true });

function closeLetter() {
  timers.forEach(clearTimeout); timers = [];
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  later(520, () => { modal.className = ''; $('letter').scrollTop = 0; stopReveal(); });
}
modal.addEventListener('click', (e) => {
  if (performance.now() - openedAt < 900) return;   // el mismo toque que abrió la carta no la cierra
  if (!e.target.closest('.letter, .big')) closeLetter();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLetter(); });

// ---------- Secuencia de entrada ----------
const starText = createStarText(introEl, ['Happy Birthday', 'Jaki']);
let ready = false, t0 = 0, introOn = true, haloOn = false;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

async function begin() {
  try { await Promise.race([document.fonts.load('80px "Great Vibes"'), new Promise((r) => setTimeout(r, 2500))]); } catch {}
  t0 = performance.now();
  setTimeout(() => { glowEl.classList.add('on'); sceneEl.classList.add('dim'); }, 500);
  setTimeout(() => starText.start(performance.now()), 900);
  setTimeout(() => {
    starText.leave(performance.now());
    glowEl.classList.replace('on', 'off');
    sceneEl.classList.add('clear');
  }, 7600);
  setTimeout(() => {
    ready = true; haloOn = true;
    hint.classList.add('on');
    setTimeout(() => !interacted && hint.classList.remove('on'), 8000);
  }, 9400);
}

// ---------- Bucle ----------
let prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  shared.uTime.value = now / 1000;
  const time = now / 1000;

  // durante la intro el ramo se acerca y gira hasta quedar de frente
  const it = t0 ? Math.min(1, Math.max(0, (now - t0 - 300) / 9200)) : 0;
  const e = easeInOut(it);
  cam.dist = cam.fit * 2.1 + (cam.fit - cam.fit * 2.1) * e;

  if (!ready) {
    cam.tYaw = -1.4 + 1.4 * e;
  } else if (!dragging) {
    cam.tYaw += cam.vYaw; cam.tPitch = THREE.MathUtils.clamp(cam.tPitch + cam.vPitch, PITCH_MIN, PITCH_MAX);
    cam.vYaw *= 0.92; cam.vPitch *= 0.92;               // inercia al soltar
    if (now - lastInteract > 6000) cam.tYaw += Math.sin(time * 0.25) * dt * 0.06; // vaivén en reposo
  }
  const k = 1 - Math.pow(0.0025, dt);                  // suavizado independiente de los FPS
  cam.yaw += (cam.tYaw - cam.yaw) * k;
  cam.pitch += (cam.tPitch - cam.pitch) * k;

  const cp = Math.cos(cam.pitch);
  camera.position.set(
    TARGET.x + Math.sin(cam.yaw) * cp * cam.dist,
    TARGET.y + Math.sin(cam.pitch) * cam.dist,
    TARGET.z + Math.cos(cam.yaw) * cp * cam.dist);
  camera.lookAt(TARGET);
  bouquet.rotation.z = Math.sin(time * 0.6) * 0.01;
  halo.material.opacity += ((haloOn ? 0.35 + 0.25 * Math.sin(time * 2.4) : 0) - halo.material.opacity) * 0.08;

  if (introOn) {
    starText.draw(now);
    if (starText.done) { introOn = false; introEl.remove(); }
  }
  renderer.render(scene, camera);
}

requestAnimationFrame(frame);
begin();
// para pruebas automáticas: dónde cae la carta en pantalla
window.cardPoint = () => { const v = card.getWorldPosition(new THREE.Vector3()).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
