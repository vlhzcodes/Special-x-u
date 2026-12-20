// Genera el ramo como una nube de puntos (posición, color, tamaño, semilla).
// Todo en unidades de mundo: el ramo mide ~5.5 de alto, centrado cerca de y = -0.6.

let s = 20261220;
const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const rr = (a, b) => a + (b - a) * rand();
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const P = [], C = [], S = [], R = [];

function add(x, y, z, col, size = 1, jitter = 0.08) {
  P.push(x, y, z);
  const j = 1 + rr(-jitter, jitter);
  C.push(Math.min(1, col[0] * j), Math.min(1, col[1] * j), Math.min(1, col[2] * j));
  S.push(size * rr(0.85, 1.15));
  R.push(rand());
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Marco local: D es el "arriba" de la flor.
function frame(pos, dir, spin = rand() * Math.PI * 2) {
  const D = norm(dir);
  const ref = Math.abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let T = norm(cross(ref, D));
  let B = cross(D, T);
  const c = Math.cos(spin), sn = Math.sin(spin);
  const T2 = [T[0] * c + B[0] * sn, T[1] * c + B[1] * sn, T[2] * c + B[2] * sn];
  B = cross(D, T2); T = T2;
  return (lx, ly, lz, col, size, jit) => add(
    pos[0] + lx * T[0] + ly * D[0] + lz * B[0],
    pos[1] + lx * T[1] + ly * D[1] + lz * B[1],
    pos[2] + lx * T[2] + ly * D[2] + lz * B[2], col, size, jit);
}

// ---------- Flores ----------
function rose(pos, dir, sc, base) {
  const f = frame(pos, dir);
  const deep = mix(base, [0.25, 0, 0.05], 0.55), light = mix(base, [1, 1, 1], 0.35);
  const n = Math.round(1500 * sc * sc + 300);
  for (let i = 0; i < n; i++) {
    const t = Math.pow(rand(), 0.7);                  // 0 centro -> 1 pétalos externos
    const a = t * Math.PI * 16 + rr(-0.08, 0.08);     // espiral de pétalos
    const petal = 0.5 + 0.5 * Math.cos(a * 2.5);
    const r = sc * (0.04 + 0.42 * t) * (1 + 0.1 * petal);
    const y = sc * (0.3 - 0.3 * t * t + 0.05 * petal * t) + rr(-0.012, 0.012);
    const edge = (a / (Math.PI * 2)) % 1;
    const col = mix(mix(deep, base, Math.min(1, t * 1.6)), light, edge > 0.85 ? 0.6 : 0);
    f(Math.cos(a) * r, y, Math.sin(a) * r, col, 0.95);
  }
  // sépalos
  for (let i = 0; i < 60; i++) {
    const a = rand() * Math.PI * 2, r = sc * rr(0.05, 0.3);
    f(Math.cos(a) * r, -sc * 0.05 - r * 0.25, Math.sin(a) * r, [0.15, 0.45, 0.2], 0.8);
  }
}

function sunflower(pos, dir, sc) {
  const f = frame(pos, dir);
  const disk = 0.3 * sc;
  for (let i = 0; i < 650; i++) {               // semillas en espiral de Fibonacci
    const r = disk * Math.sqrt(i / 650), a = i * 2.39996;
    const col = mix([0.28, 0.12, 0.03], [0.75, 0.38, 0.06], (r / disk) ** 2);
    f(Math.cos(a) * r, 0.06 * sc * (1 - (r / disk) ** 2), Math.sin(a) * r, col, 0.9);
  }
  const petals = 22;
  for (let p = 0; p < petals; p++) {
    const pa = (p / petals) * Math.PI * 2 + rr(-0.05, 0.05);
    const len = sc * rr(0.42, 0.52);
    const lift = rr(-0.05, 0.12);
    for (let i = 0; i < 70; i++) {
      const u = rand(), v = rr(-1, 1);
      const w = Math.sin(Math.PI * u) * 0.09 * sc * v;
      const r = disk + u * len;
      const a = pa + w / r;
      const col = mix([1, 0.55, 0.05], [1, 0.82, 0.18], u);
      f(Math.cos(a) * r, (lift * u + 0.05 * u * u) * sc - 0.02 * sc, Math.sin(a) * r, col, 0.95);
    }
  }
}

function tulip(pos, dir, sc, base) {
  const f = frame(pos, dir);
  const light = mix(base, [1, 1, 1], 0.4);
  for (let i = 0; i < 700 * sc; i++) {
    const a = rand() * Math.PI * 2;
    const h = Math.pow(rand(), 0.8);                       // 0 base -> 1 borde
    const petal = Math.abs(Math.cos(a * 1.5));
    const top = 0.85 + 0.15 * petal;
    if (h > top) continue;
    const r = sc * 0.24 * Math.sin(Math.PI * (0.18 + h * 0.62));
    f(Math.cos(a) * r, sc * h * 0.55, Math.sin(a) * r, mix(base, light, h * 0.7), 0.95);
  }
}

function lavender(pos, dir, len) {
  const f = frame(pos, dir);
  for (let i = 0; i < 320; i++) {
    const h = rand();
    const r = 0.06 * (1 - h * 0.6) * Math.sqrt(rand());
    const a = rand() * Math.PI * 2;
    const col = pick([[0.62, 0.38, 0.98], [0.48, 0.3, 0.88], [0.78, 0.55, 1]]);
    f(Math.cos(a) * r, h * len, Math.sin(a) * r, col, 0.85);
  }
  for (let i = 0; i < 40; i++) f(rr(-0.01, 0.01), -rand() * 0.6, rr(-0.01, 0.01), [0.2, 0.5, 0.22], 0.7);
}

function daisy(pos, dir, sc) {
  const f = frame(pos, dir);
  for (let i = 0; i < 90; i++) {
    const r = 0.07 * sc * Math.sqrt(rand()), a = rand() * Math.PI * 2;
    f(Math.cos(a) * r, 0.02 * sc, Math.sin(a) * r, [1, 0.8, 0.15], 0.85);
  }
  for (let p = 0; p < 14; p++) {
    const pa = (p / 14) * Math.PI * 2;
    for (let i = 0; i < 22; i++) {
      const u = rand(), r = 0.08 * sc + u * 0.2 * sc;
      f(Math.cos(pa + rr(-0.08, 0.08)) * r, -0.03 * u * sc, Math.sin(pa + rr(-0.08, 0.08)) * r, [1, 0.97, 0.98], 0.85);
    }
  }
}

function babyBreath(pos, rad) {
  for (let k = 0; k < 16; k++) {
    const c = [pos[0] + rr(-rad, rad), pos[1] + rr(-rad, rad) * 0.7, pos[2] + rr(-rad, rad)];
    for (let i = 0; i < 9; i++) add(c[0] + rr(-0.035, 0.035), c[1] + rr(-0.035, 0.035), c[2] + rr(-0.035, 0.035), [1, 0.97, 1], 0.7);
  }
}

function leaf(pos, dir, len) {
  const f = frame(pos, dir);
  for (let i = 0; i < 260; i++) {
    const u = rand(), v = rr(-1, 1);
    const w = Math.sin(Math.PI * Math.pow(u, 0.8)) * 0.13 * len * v;
    const col = mix([0.08, 0.38, 0.16], [0.3, 0.7, 0.3], Math.abs(v) * 0.7 + rand() * 0.2);
    f(w, u * len, -0.12 * len * u * u + 0.04 * Math.abs(v) * len, Math.abs(v) < 0.08 ? [0.45, 0.8, 0.4] : col, 0.85);
  }
}

// ---------- Envoltura ----------
function wrapping() {
  const yb = -2.45, yt = 0.25;
  const R = (y) => 0.14 + ((y - yb) / (yt - yb)) * 1.5;
  // papel exterior rosa, con pliegues
  for (let i = 0; i < 9000; i++) {
    const a = rand() * Math.PI * 2;
    const topEdge = yt + 0.25 * Math.abs(Math.sin(a * 1.5)) + 0.05 * Math.sin(a * 9);
    const y = yb + Math.pow(rand(), 0.75) * (topEdge - yb);
    const fold = 1 + 0.07 * Math.sin(a * 8 + y * 0.8);
    const r = R(y) * fold;
    const shade = 0.75 + 0.25 * (0.5 + 0.5 * Math.sin(a * 8 + y * 0.8));
    const col = mix([0.98, 0.52, 0.7], [1, 0.75, 0.85], (y - yb) / 3) .map((c) => c * shade);
    add(Math.cos(a) * r, y, Math.sin(a) * r, col, 0.9, 0.04);
  }
  // papel interior blanco que asoma con borde ondulado
  for (let i = 0; i < 3500; i++) {
    const a = rand() * Math.PI * 2;
    const top = yt + 0.45 + 0.18 * Math.cos(a * 5);
    const y = rr(yt - 0.5, top);
    const r = R(Math.min(y, yt + 0.3)) * 0.94 + (y - yt) * 0.35;
    add(Math.cos(a) * r, y, Math.sin(a) * r, [1, 0.94, 0.96], 0.85, 0.03);
  }
  // listón
  const yr = -1.55, rr0 = R(yr) * 1.08;
  for (let i = 0; i < 1100; i++) {
    const a = rand() * Math.PI * 2;
    add(Math.cos(a) * rr0, yr + rr(-0.07, 0.07), Math.sin(a) * rr0, [0.95, 0.22, 0.42], 0.95);
  }
  // moño al frente
  const bc = [0, yr, rr0 + 0.04];
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 700; i++) {
      const t = rand() * Math.PI * 2, w = rr(-0.06, 0.06);
      const lx = side * (0.28 + 0.26 * Math.cos(t)), ly = 0.14 * Math.sin(t) + w;
      add(bc[0] + lx, bc[1] + ly + side * 0.02, bc[2] + 0.05 * Math.sin(t), [1, 0.3, 0.5], 0.95);
    }
    for (let i = 0; i < 260; i++) {           // colas del moño
      const u = rand();
      add(bc[0] + side * (0.05 + u * 0.22) + rr(-0.04, 0.04), bc[1] - u * 0.55, bc[2] + 0.02, [0.92, 0.2, 0.42], 0.95);
    }
  }
  for (let i = 0; i < 160; i++) add(bc[0] + rr(-0.07, 0.07), bc[1] + rr(-0.08, 0.08), bc[2] + 0.07, [0.85, 0.12, 0.35], 1);
  // tallos
  for (let k = 0; k < 9; k++) {
    const ox = rr(-0.09, 0.09), oz = rr(-0.09, 0.09);
    for (let i = 0; i < 70; i++) add(ox * 1.6 + rr(-0.012, 0.012), yb - rand() * 0.75, oz * 1.6 + rr(-0.012, 0.012), [0.2, 0.55, 0.22], 0.85);
  }
}

// ---------- Composición ----------
export function buildBouquet() {
  P.length = C.length = S.length = R.length = 0;
  wrapping();
  const center = [0, 0.2, 0];
  const RED = [0.86, 0.06, 0.16], PINK = [1, 0.36, 0.6], BLUSH = [1, 0.68, 0.8], CREAM = [1, 0.92, 0.9];
  const CORAL = [1, 0.45, 0.32], MAGENTA = [0.9, 0.22, 0.6];

  // Flores sobre un domo (Fibonacci)
  const N = 24;
  const types = ['rose', 'rose', 'sun', 'rose', 'tulip', 'rose', 'daisy', 'rose', 'sun', 'rose', 'tulip', 'rose',
    'rose', 'daisy', 'rose', 'tulip', 'rose', 'sun', 'rose', 'rose', 'daisy', 'rose', 'tulip', 'rose'];
  const roseCols = [RED, PINK, RED, BLUSH, CREAM, PINK, RED, BLUSH];
  let rc = 0;
  for (let i = 0; i < N; i++) {
    const k = i + 0.5;
    const polar = Math.acos(1 - (k / N) * 1.25);          // casquete hasta ~ 105°
    const az = k * 2.39996;
    const d = [Math.sin(polar) * Math.cos(az), Math.cos(polar), Math.sin(polar) * Math.sin(az)];
    const rad = 1.25 + rr(-0.05, 0.12);
    const pos = [center[0] + d[0] * rad, center[1] + d[1] * rad * 0.85, center[2] + d[2] * rad];
    const dir = norm([d[0], d[1] + 0.35, d[2]]);
    const t = types[i];
    if (t === 'rose') rose(pos, dir, rr(1.05, 1.3), roseCols[rc++ % roseCols.length]);
    else if (t === 'sun') sunflower(pos, dir, rr(1.1, 1.25));
    else if (t === 'tulip') tulip(pos, dir, rr(0.9, 1.1), pick([CORAL, MAGENTA, PINK]));
    else daisy(pos, dir, rr(0.9, 1.2));
  }
  // relleno interior para que no se vea hueco
  for (let i = 0; i < 6; i++) {
    const a = rand() * Math.PI * 2, r = rr(0.2, 0.6);
    rose([Math.cos(a) * r, 0.75 + rr(0, 0.3), Math.sin(a) * r], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], 0.8, pick(roseCols));
  }
  // lavandas que sobresalen
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rr(-0.2, 0.2);
    const base = [Math.cos(a) * 0.55, 1.2, Math.sin(a) * 0.55];
    lavender(base, [Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45], rr(0.7, 1.05));
  }
  // nubes de flor de nube (gypsophila)
  for (let i = 0; i < 6; i++) {
    const a = rand() * Math.PI * 2, polar = rr(0.3, 1.3);
    babyBreath([Math.sin(polar) * Math.cos(a) * 1.35, 0.2 + Math.cos(polar) * 1.2, Math.sin(polar) * Math.sin(a) * 1.35], 0.22);
  }
  // hojas en el borde
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rr(-0.15, 0.15);
    leaf([Math.cos(a) * 1.25, 0.2, Math.sin(a) * 1.25], [Math.cos(a) * 1.1, rr(0.2, 0.7), Math.sin(a) * 1.1], rr(0.55, 0.8));
  }

  return {
    position: new Float32Array(P), color: new Float32Array(C),
    size: new Float32Array(S), seed: new Float32Array(R),
  };
}

// Brillos flotando alrededor y estrellas del fondo
export function buildSparkles(count) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count), seed = new Float32Array(count);
  const tones = [[1, 0.85, 0.95], [1, 0.75, 0.88], [1, 0.95, 0.75], [1, 1, 1]];
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2, r = rr(1.6, 4.2);
    pos.set([Math.cos(a) * r, rr(-3.5, 3.2), Math.sin(a) * r], i * 3);
    col.set(pick(tones), i * 3);
    size[i] = rr(0.5, 1.6); seed[i] = rand();
  }
  return { position: pos, color: col, size, seed };
}

export function buildStars(count) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const u = rr(-1, 1), a = rand() * Math.PI * 2, r = rr(30, 60);
    const q = Math.sqrt(1 - u * u);
    pos.set([q * Math.cos(a) * r, u * r, q * Math.sin(a) * r], i * 3);
    col.set(pick([[1, 1, 1], [1, 0.85, 0.92], [0.85, 0.9, 1]]), i * 3);
    size[i] = rr(0.6, 2.2); seed[i] = rand();
  }
  return { position: pos, color: col, size, seed };
}
