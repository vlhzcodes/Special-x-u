import * as THREE from 'three';
import { buildBouquet, buildSparkles, buildStars } from './bouquet.js';
import { createStarText } from './intro.js';

const $ = (id) => document.getElementById(id);
const sceneEl = $('scene'), introEl = $('intro'), glowEl = $('glow'), mini = $('mini'), hint = $('hint'), modal = $('modal');

// ---------- Three.js ----------
const renderer = new THREE.WebGLRenderer({ canvas: sceneEl, antialias: false, powerPreference: 'high-performance' });
const PR = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(PR);
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
const TARGET = new THREE.Vector3(0, -0.45, 0);

const uniforms = { uTime: { value: 0 }, uScale: { value: 400 }, uPR: { value: PR } };

const vert = /* glsl */`
  attribute float size; attribute float seed; attribute vec3 color;
  uniform float uTime, uScale, uPR, uBase, uTwinkle, uDrift;
  varying vec3 vColor; varying float vA;
  void main(){
    vec3 p = position;
    p += uDrift * vec3(sin(uTime*.7 + seed*40.), sin(uTime*.5 + seed*30.)*1.6 + uTime*.0, cos(uTime*.6 + seed*20.));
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
    if (d > .45) discard;
    float core = smoothstep(.45, .05, d);
    gl_FragColor = vec4(vColor * (.7 + .45 * core) * vA, 1.);
  }`;
const fragGlow = /* glsl */`
  varying vec3 vColor; varying float vA;
  void main(){
    vec2 c = gl_PointCoord - .5; float d = length(c);
    float a = smoothstep(.5, 0., d); a *= a;
    float cross = max(0., 1. - abs(c.x) * 14.) * max(0., 1. - abs(c.y) * 2.2) + max(0., 1. - abs(c.y) * 14.) * max(0., 1. - abs(c.x) * 2.2);
    gl_FragColor = vec4(vColor, (a + cross * .5) * vA);
  }`;

function points(data, opts) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(data.position, 3));
  g.setAttribute('color', new THREE.BufferAttribute(data.color, 3));
  g.setAttribute('size', new THREE.BufferAttribute(data.size, 1));
  g.setAttribute('seed', new THREE.BufferAttribute(data.seed, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uBase: { value: opts.base }, uTwinkle: { value: opts.twinkle }, uDrift: { value: opts.drift || 0 } },
    vertexShader: vert, fragmentShader: opts.glow ? fragGlow : fragSolid,
    transparent: !!opts.glow, depthWrite: !opts.glow,
    blending: opts.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  return new THREE.Points(g, m);
}

const bouquet = new THREE.Group();
bouquet.add(points(buildBouquet(), { base: 0.05, twinkle: 0.12 }));
bouquet.add(points(buildSparkles(420), { base: 0.085, twinkle: 0.9, glow: true, drift: 0.12 }));
scene.add(bouquet);
scene.add(points(buildStars(1400), { base: 0.85, twinkle: 0.8, glow: true }));

// La carta vive en este punto del ramo
const LETTER_POS = new THREE.Vector3(0.38, 0.05, 1.42);

// ---------- Cámara orbital con movimiento suave ----------
const cam = { yaw: -0.35, pitch: 0.12, tYaw: -0.35, tPitch: 0.12, vYaw: 0, vPitch: 0, dist: 20, fit: 9 };
const PITCH_MIN = -0.3, PITCH_MAX = 1.15;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  uniforms.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  cam.fit = Math.max(6.9 / (2 * t), 3.9 / (2 * t * camera.aspect));
}
window.addEventListener('resize', resize);
resize();
// los uniforms compartidos se copian por material; mantenerlos sincronizados
const mats = [];
scene.traverse((o) => o.material && mats.push(o.material));

let dragging = false, lastX = 0, lastY = 0, lastMove = 0, interacted = false, lastInteract = 0;
sceneEl.addEventListener('pointerdown', (e) => {
  if (!ready) return;
  dragging = true; lastX = e.clientX; lastY = e.clientY; lastMove = performance.now();
  cam.vYaw = cam.vPitch = 0;
  sceneEl.setPointerCapture(e.pointerId);
  if (!interacted) { interacted = true; setTimeout(() => hint.classList.remove('on'), 2500); }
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
});
const endDrag = () => { dragging = false; lastInteract = performance.now(); };
sceneEl.addEventListener('pointerup', endDrag);
sceneEl.addEventListener('pointercancel', endDrag);

// ---------- Carta ----------
let timers = [];
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
function openLetter() {
  timers.forEach(clearTimeout); timers = [];
  modal.className = 'show'; modal.setAttribute('aria-hidden', 'false');
  later(750, () => modal.classList.add('opened'));
  later(1500, () => modal.classList.add('rise'));
  later(2400, () => modal.classList.add('read'));
}
function closeLetter() {
  timers.forEach(clearTimeout); timers = [];
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  later(520, () => { modal.className = ''; $('letter').scrollTop = 0; });
}
mini.addEventListener('click', (e) => { e.stopPropagation(); openLetter(); });
modal.addEventListener('click', (e) => { if (!e.target.closest('.letter, .big')) closeLetter(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLetter(); });

// ---------- Secuencia de entrada ----------
const starText = createStarText(introEl, ['Happy Birthday', 'Jaki']);
let ready = false, t0 = 0, introOn = true;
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
    ready = true;
    mini.style.opacity = '';
    mini.classList.add('pulse', 'live');
    hint.classList.add('on');
    setTimeout(() => !interacted && hint.classList.remove('on'), 7000);
  }, 9200);
}

// ---------- Bucle ----------
const tmp = new THREE.Vector3(), toCam = new THREE.Vector3(), toLetter = new THREE.Vector3();
let prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  const time = now / 1000;
  for (const m of mats) m.uniforms.uTime.value = time, m.uniforms.uScale.value = uniforms.uScale.value;

  // acercamiento durante la intro
  const it = t0 ? Math.min(1, Math.max(0, (now - t0 - 300) / 9200)) : 0;
  const startDist = cam.fit * 2.1;
  cam.dist = startDist + (cam.fit - startDist) * easeInOut(it);

  if (!ready) {
    cam.tYaw += dt * 0.12;                         // giro lento mientras aparece
  } else if (!dragging) {
    cam.tYaw += cam.vYaw; cam.tPitch = THREE.MathUtils.clamp(cam.tPitch + cam.vPitch, PITCH_MIN, PITCH_MAX);
    cam.vYaw *= 0.92; cam.vPitch *= 0.92;            // inercia
    if (now - lastInteract > 6000) cam.tYaw += dt * 0.08; // vaivén en reposo
  }
  const k = 1 - Math.pow(0.0025, dt);               // suavizado independiente de los FPS
  cam.yaw += (cam.tYaw - cam.yaw) * k;
  cam.pitch += (cam.tPitch - cam.pitch) * k;

  const cp = Math.cos(cam.pitch);
  camera.position.set(
    TARGET.x + Math.sin(cam.yaw) * cp * cam.dist,
    TARGET.y + Math.sin(cam.pitch) * cam.dist,
    TARGET.z + Math.cos(cam.yaw) * cp * cam.dist);
  camera.lookAt(TARGET);
  bouquet.rotation.z = Math.sin(time * 0.6) * 0.012;  // respiración muy leve

  if (ready) placeMini(time);
  if (introOn) {
    starText.draw(now);
    if (starText.done) { introOn = false; introEl.remove(); }
  }
  renderer.render(scene, camera);
}

function placeMini(time) {
  bouquet.updateMatrixWorld();
  tmp.copy(LETTER_POS).applyMatrix4(bouquet.matrixWorld);
  toCam.copy(camera.position).sub(TARGET).normalize();
  toLetter.set(tmp.x, 0, tmp.z).normalize();
  const facing = toCam.dot(toLetter) * 0.8 + Math.max(0, toCam.y) * 0.5;
  const vis = THREE.MathUtils.smoothstep(facing, 0.05, 0.4);
  const dist = camera.position.distanceTo(tmp);
  tmp.project(camera);
  const x = (tmp.x * 0.5 + 0.5) * window.innerWidth, y = (-tmp.y * 0.5 + 0.5) * window.innerHeight;
  const sc = THREE.MathUtils.clamp((cam.fit / dist) * 1.05, 0.6, 1.5);
  const bob = Math.sin(time * 1.6) * 3;
  mini.style.transform = `translate(${x}px, ${y + bob}px) rotate(${-9 + Math.sin(time) * 2}deg) scale(${sc})`;
  mini.style.opacity = vis.toFixed(3);
  mini.style.pointerEvents = vis > 0.5 ? 'auto' : 'none';
}

requestAnimationFrame(frame);
begin();
