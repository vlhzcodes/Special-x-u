// Ramo como nube de puntos "pincelada": cada flor se dibuja con miles de puntos de color.
// Ejes: +y arriba, +z al frente (donde está la carta y los gatitos).

let s = 20261220;
const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const rr = (a, b) => a + (b - a) * rand();
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const TAU = Math.PI * 2;

let P, C, S, R, keep = 1;   // keep < 1 aligera las flores (menos puntos, píxeles más grandes)
function reset() { P = []; C = []; S = []; R = []; keep = 1; }
function add(x, y, z, col, size = 1, jitter = 0.07) {
  if (keep < 1 && rand() > keep) return;
  P.push(x, y, z);
  const j = 1 + rr(-jitter, jitter);
  C.push(Math.min(1, col[0] * j), Math.min(1, col[1] * j), Math.min(1, col[2] * j));
  S.push(size * rr(0.85, 1.15));
  R.push(rand());
}
function pack() {
  return { position: new Float32Array(P), color: new Float32Array(C), size: new Float32Array(S), seed: new Float32Array(R) };
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Marco local de una flor: "ly" apunta hacia donde mira la flor.
function frame(pos, dir, spin = rand() * TAU) {
  const D = norm(dir);
  const ref = Math.abs(D[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const T0 = norm(cross(ref, D)), B0 = cross(D, T0);
  const c = Math.cos(spin), sn = Math.sin(spin);
  const T = [T0[0] * c + B0[0] * sn, T0[1] * c + B0[1] * sn, T0[2] * c + B0[2] * sn];
  const B = cross(D, T);
  const vec = (lx, ly, lz) => [lx * T[0] + ly * D[0] + lz * B[0], lx * T[1] + ly * D[1] + lz * B[1], lx * T[2] + ly * D[2] + lz * B[2]];
  const pt = (lx, ly, lz) => { const v = vec(lx, ly, lz); return [pos[0] + v[0], pos[1] + v[1], pos[2] + v[2]]; };
  return { vec, pt, add: (lx, ly, lz, col, size, jit) => { const p = pt(lx, ly, lz); add(p[0], p[1], p[2], col, size, jit); } };
}
// Marco "de pie" (para los gatitos): z local = frente, y local = arriba del mundo.
function uprightFrame(pos, forward) {
  const Z = norm([forward[0], 0, forward[2]]), Y = [0, 1, 0], X = cross(Y, Z);
  return (lx, ly, lz, col, size, jit) => add(pos[0] + lx * X[0] + lz * Z[0], pos[1] + ly, pos[2] + lx * X[2] + lz * Z[2], col, size, jit);
}

// ======================= FLORES =======================

function rose(pos, dir, sc, base) {
  const f = frame(pos, dir);
  const deep = mix(base, [0.18, 0, 0.04], 0.55), light = mix(base, [1, 1, 1], 0.3);
  const n = Math.round(2600 * sc * sc);
  for (let i = 0; i < n; i++) {
    const t = Math.pow(rand(), 0.65);                      // 0 = botón central, 1 = pétalos de afuera
    const a = t * Math.PI * 14 + rr(-0.06, 0.06);
    const petalPhase = (a / TAU * 1.25) % 1;               // posición dentro de cada pétalo
    const r = sc * (0.03 + 0.25 * t) * (1 + 0.08 * Math.sin(petalPhase * Math.PI));
    const curl = t > 0.78 ? (t - 0.78) * 0.5 * sc : 0;    // los de afuera se abren
    const y = sc * (0.2 - 0.16 * t * t) - curl + rr(-0.008, 0.008);
    let col = mix(deep, base, Math.min(1, 0.25 + t * 1.2));
    if (petalPhase > 0.86) col = mix(col, light, 0.65);   // borde del pétalo iluminado
    else if (petalPhase < 0.08) col = mul(col, 0.8);      // pliegue en sombra
    f.add(Math.cos(a) * (r + curl * 0.6), y, Math.sin(a) * (r + curl * 0.6), col, 0.85);
  }
  for (let i = 0; i < 90; i++) {                           // sépalos
    const a = rand() * TAU, r = sc * rr(0.05, 0.27);
    f.add(Math.cos(a) * r, -sc * 0.03 - r * 0.3, Math.sin(a) * r, [0.16, 0.42, 0.2], 0.8);
  }
}

function peony(pos, dir, sc, base) {
  const f = frame(pos, dir);
  const deep = mix(base, [0.45, 0.05, 0.25], 0.45), edge = mix(base, [1, 1, 1], 0.45);
  const n = Math.round(4800 * sc * sc);
  const layers = 9;
  for (let i = 0; i < n; i++) {
    const L = Math.floor(Math.pow(rand(), 0.7) * layers);
    const jt = rand();
    const t = (L + jt * 0.35) / layers;
    const rs = sc * (0.07 + 0.3 * t);
    const kP = 5 + L;                                       // pétalos por capa
    const az = rand() * TAU;
    const u = ((az / TAU) * kP + L * 0.37) % 1;             // posición dentro del pétalo
    const thMax = 0.55 + 1.25 * t;
    const th = Math.pow(rand(), 0.8) * thMax * (0.85 + 0.15 * Math.sin(u * Math.PI));
    const ruffle = 1 + 0.07 * Math.sin(u * Math.PI) + 0.03 * Math.sin(az * 37 + L);
    const r = rs * Math.sin(th) * ruffle;
    const y = sc * 0.1 + rs * Math.cos(th) * 0.8 - (t > 0.8 ? (th / thMax) * 0.06 * sc : 0);
    let col = mix(deep, base, 0.35 + 0.65 * t);
    const tip = th / thMax;
    if (tip > 0.86) col = mix(col, edge, 0.7);
    if (u < 0.06 || u > 0.96) col = mul(col, 0.55);
    col = mul(col, 0.72 + 0.28 * jt);           // separa las capas de pétalos
    f.add(Math.cos(az) * r, y, Math.sin(az) * r, col, 0.85);
  }
}

function carnation(pos, dir, sc, base) {
  const f = frame(pos, dir);
  const light = mix(base, [1, 0.95, 0.85], 0.45), dark = mul(base, 0.6);
  const n = Math.round(2600 * sc * sc);
  for (let i = 0; i < n; i++) {
    const az = rand() * TAU, th = Math.acos(1 - rand() * 1.15);
    const frill = Math.sin(az * 23 + th * 17) * Math.sin(az * 11 - th * 29 + 1.3);
    const depth = rr(0.82, 1);
    const r = sc * 0.24 * (1 + 0.1 * frill) * depth;
    const col = frill > 0.45 ? light : frill < -0.4 ? dark : base;
    f.add(Math.sin(th) * Math.cos(az) * r, Math.cos(th) * r * 0.75, Math.sin(th) * Math.sin(az) * r, mul(col, 0.7 + 0.3 * depth), 0.8);
  }
}

function sunflower(pos, dir, sc) {
  const f = frame(pos, dir);
  const disk = 0.25 * sc;
  const seeds = Math.round(1400 * sc * sc);
  for (let i = 0; i < seeds; i++) {
    const q = i / seeds, r = disk * Math.sqrt(q), a = i * 2.39996;
    let col = q < 0.15 ? [0.32, 0.3, 0.08] : mix([0.2, 0.09, 0.03], [0.45, 0.2, 0.05], rand() * 0.6);
    if (q > 0.85) col = [0.75, 0.38, 0.05];
    f.add(Math.cos(a) * r, 0.05 * sc * (1 - q), Math.sin(a) * r, col, 0.75, 0.15);
  }
  for (const [count, offset, len, lift, shade] of [[21, 0, 0.5, 0.06, 0.82], [21, 0.5, 0.46, 0.12, 1]]) {
    for (let p = 0; p < count; p++) {
      const pa = ((p + offset) / count) * TAU + rr(-0.04, 0.04);
      const L = sc * len * rr(0.9, 1.08);
      for (let i = 0; i < 120 * sc; i++) {
        const u = rand(), v = rr(-1, 1);
        const w = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 0.7) * 0.075 * sc * v * (1 - u * 0.35);
        const r = disk * 0.95 + u * L, a = pa + w / r;
        let col = mix([0.98, 0.6, 0.04], [1, 0.82, 0.12], Math.min(1, u * 1.3));
        if (Math.abs(v) < 0.1) col = mul(col, 0.85);           // nervadura
        f.add(Math.cos(a) * r, (lift * u - 0.02) * sc - 0.08 * sc * u * u, Math.sin(a) * r, mul(col, shade), 0.85);
      }
    }
  }
}

function hydrangea(pos, dir, sc) {
  const f = frame(pos, dir);
  const tones = [[0.5, 0.65, 1], [0.62, 0.62, 0.98], [0.74, 0.84, 1], [0.45, 0.58, 0.95], [0.82, 0.78, 1]];
  const florets = Math.round(95 * sc * sc);
  for (let i = 0; i < 900 * sc * sc; i++) {          // relleno interior, para que no se vea hueca
    const az = rand() * TAU, th = Math.acos(1 - rand() * 1.2), R0 = sc * 0.29;
    f.add(Math.sin(th) * Math.cos(az) * R0, Math.cos(th) * R0 * 0.8, Math.sin(th) * Math.sin(az) * R0, mul(pick(tones), 0.55), 1);
  }
  for (let k = 0; k < florets; k++) {
    const az = rand() * TAU, th = Math.acos(1 - rand() * 1.2);
    const R0 = sc * 0.32 * rr(0.92, 1.02);
    const local = [Math.sin(th) * Math.cos(az) * R0, Math.cos(th) * R0 * 0.8, Math.sin(th) * Math.sin(az) * R0];
    const g = frame(f.pt(...local), f.vec(local[0], local[1] + 0.05, local[2]));
    const col = pick(tones), fr = 0.055 * sc;
    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * TAU;
      for (let i = 0; i < 16; i++) {
        const u = Math.sqrt(rand()), w = rr(-1, 1) * (1 - u) * 0.6;
        const a = pa + w;
        g.add(Math.cos(a) * u * fr, 0.004, Math.sin(a) * u * fr, mix(col, [1, 1, 1], (1 - u) * 0.35), 0.7, 0.05);
      }
    }
    g.add(0, 0.008, 0, [0.95, 0.95, 0.75], 0.6);
  }
}

function alstroemeria(pos, dir, sc, base) {
  const f = frame(pos, dir);
  for (let b = 0; b < 3; b++) {                          // racimo de 3 flores
    const ba = (b / 3) * TAU + rr(-0.3, 0.3);
    const off = [Math.cos(ba) * 0.13 * sc, rr(-0.02, 0.04) * sc, Math.sin(ba) * 0.13 * sc];
    const g = frame(f.pt(...off), f.vec(off[0] * 2.2, 0.35, off[2] * 2.2));
    for (let p = 0; p < 6; p++) {
      const inner = p % 2 === 1;
      const pa = (p / 6) * TAU;
      const L = sc * (inner ? 0.2 : 0.23), W = sc * (inner ? 0.045 : 0.075);
      for (let i = 0; i < 170 * sc; i++) {
        const u = rand(), v = rr(-1, 1);
        const w = Math.sin(Math.PI * Math.pow(u, 0.75)) * W * v;
        const r = 0.015 * sc + u * L, a = pa + w / Math.max(r, 0.02);
        const y = sc * (0.13 * u - 0.07 * u * u) + (inner ? 0.006 : 0);
        let col = inner
          ? (u < 0.55 ? mix([1, 0.86, 0.18], base, u * 0.6) : mix(base, [1, 0.85, 0.9], 0.3))
          : mix(mix(base, [1, 1, 1], 0.4 * (1 - Math.abs(v))), base, u);
        if (inner && u > 0.15 && u < 0.6 && rand() < 0.12) col = [0.35, 0.05, 0.1]; // pintitas
        g.add(Math.cos(a) * r, y, Math.sin(a) * r, col, 0.8);
      }
    }
    for (let k = 0; k < 6; k++) for (let i = 0; i < 10; i++) {   // estambres
      const a = (k / 6) * TAU, u = i / 10;
      g.add(Math.cos(a) * u * 0.05 * sc, u * 0.16 * sc, Math.sin(a) * u * 0.05 * sc, u > 0.85 ? [0.6, 0.25, 0.15] : [0.9, 0.85, 0.6], 0.55);
    }
  }
}

function veronica(pos, dir, len) {                          // espigas moradas
  const f = frame(pos, dir);
  for (let i = 0; i < 520 * len; i++) {
    const h = rand();
    const r = 0.055 * (1 - h * 0.7) * Math.sqrt(rand());
    const a = rand() * TAU;
    const col = mix(pick([[0.5, 0.32, 0.9], [0.42, 0.26, 0.82], [0.66, 0.5, 1]]), [1, 1, 1], h > 0.9 ? 0.25 : 0);
    f.add(Math.cos(a) * r, h * len, Math.sin(a) * r, col, 0.75);
  }
  for (let i = 0; i < 40; i++) f.add(0, -rand() * 0.5, 0, [0.2, 0.5, 0.22], 0.6);
}

function solidago(pos, dir, sc) {                          // varitas amarillas
  const f = frame(pos, dir);
  for (let b = 0; b < 5; b++) {
    const a = rand() * TAU, h = rr(0.02, 0.2) * sc, len = rr(0.1, 0.18) * sc;
    for (let i = 0; i < 45; i++) {
      const u = rand();
      f.add(Math.cos(a) * u * len + rr(-0.02, 0.02), h + u * len * 0.6 + rr(-0.02, 0.02), Math.sin(a) * u * len + rr(-0.02, 0.02),
        pick([[0.96, 0.86, 0.25], [0.85, 0.78, 0.2], [1, 0.93, 0.45]]), 0.55);
    }
  }
}

function babyBreath(pos, dir, sc) {
  const f = frame(pos, dir);
  for (let b = 0; b < 14; b++) {
    const a = rand() * TAU, h = rr(0, 0.25) * sc, d = rr(0.05, 0.28) * sc;
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    for (let i = 0; i < 10; i++) f.add(cx * i / 10, h * i / 10, cz * i / 10, [0.45, 0.6, 0.4], 0.4);   // tallito
    for (let k = 0; k < 6; k++) {
      const fx = cx + rr(-0.05, 0.05), fy = h + rr(-0.02, 0.05), fz = cz + rr(-0.05, 0.05);
      for (let i = 0; i < 5; i++) f.add(fx + rr(-0.01, 0.01), fy + rr(-0.01, 0.01), fz + rr(-0.01, 0.01), [1, 0.98, 0.98], 0.55, 0.03);
    }
  }
}

function eucalyptus(pos, dir, len) {
  const f = frame(pos, dir);
  for (let i = 0; i < 60; i++) f.add(0, rand() * len, 0, [0.35, 0.45, 0.35], 0.5);
  for (let k = 0; k < 7; k++) {
    const h = (k + 0.5) / 7 * len, side = k % 2 ? 1 : -1, r = 0.06 * (1.2 - h / len * 0.5);
    for (let i = 0; i < 70; i++) {
      const a = rand() * TAU, q = Math.sqrt(rand()) * r;
      const col = mix([0.38, 0.58, 0.48], [0.6, 0.75, 0.65], rand() * 0.5 + (q / r) * 0.3);
      f.add(side * (r + 0.01) + Math.cos(a) * q, h + Math.sin(a) * q, 0.01 * side, col, 0.7);
    }
  }
}

function leaf(pos, dir, len) {
  const f = frame(pos, dir);
  for (let i = 0; i < 380 * len; i++) {
    const u = rand(), v = rr(-1, 1);
    const w = Math.sin(Math.PI * Math.pow(u, 0.8)) * 0.12 * len * v;
    let col = mix([0.07, 0.33, 0.14], [0.28, 0.62, 0.28], Math.abs(v) * 0.6 + rand() * 0.25);
    if (Math.abs(v) < 0.07) col = [0.45, 0.75, 0.4];
    f.add(w, u * len, -0.12 * len * u * u + 0.03 * Math.abs(v) * len, col, 0.75);
  }
}

// ======================= MOCHI CATS =======================
// Superficie de elipsoide muestreada con una espiral de Fibonacci (cobertura pareja).
function blob(add3, c, rx, ry, rz, n, colorAt) {
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996;
    const nx = Math.cos(a) * q, nz = Math.sin(a) * q;
    const col = colorAt(nx, y, nz);
    add3(c[0] + nx * rx, c[1] + y * ry * (y < -0.5 ? 0.92 : 1), c[2] + nz * rz, mul(col, 0.86 + 0.14 * y), 0.55, 0.025);
  }
}
const inCircle = (u, v, cu, cv, r) => (u - cu) ** 2 + (v - cv) ** 2 < r * r;

function catFace(fur, { mouth, blush }) {
  const EYE = [0.24, 0.12, 0.08], PINK = [1, 0.62, 0.66], TONGUE = [0.95, 0.45, 0.5];
  return (nx, ny, nz) => {
    if (nz < 0.35) return fur;
    for (const sx of [-1, 1]) {
      if (inCircle(nx, ny, sx * 0.34, 0.1, 0.12)) return inCircle(nx, ny, sx * 0.34 + 0.04, 0.15, 0.035) ? [1, 1, 1] : EYE;
      if (blush && inCircle(nx, ny, sx * 0.56, -0.12, 0.11)) return mix(fur, PINK, 0.75);
    }
    if (mouth === 'open') {
      if (inCircle(nx, ny, 0, -0.17, 0.075)) return inCircle(nx, ny, 0, -0.2, 0.045) ? TONGUE : [0.55, 0.15, 0.18];
    } else {                                   // boquita ":3"
      for (const sx of [-1, 1]) {
        const d = Math.hypot(nx - sx * 0.045, ny + 0.1);
        if (d > 0.03 && d < 0.055 && ny < -0.095) return EYE;
      }
    }
    return fur;
  };
}

function ear(add3, base, side, fur) {
  for (let i = 0; i < 520; i++) {
    const h = Math.sqrt(rand()), w = (1 - h) * rr(-1, 1);
    const x = base[0] + side * (h * 0.06) + w * 0.075, y = base[1] + h * 0.11, z = base[2] + rr(-0.025, 0.025) * (1 - h);
    const innerPink = Math.abs(w) < (1 - h) * 0.55 && h < 0.75 && z > base[2] - 0.005;
    add3(x, y, z + (innerPink ? 0.012 : 0), innerPink ? [1, 0.62, 0.62] : fur, 0.55, 0.03);
  }
}
function paw(add3, c, r, fur, n = 420) { blob(add3, c, r, r * 0.85, r, n, () => fur); }

function mochiCats(pos, forward, sc) {
  const fr = uprightFrame(pos, forward);
  const add3 = (x, y, z, col, size, jit) => fr(x * sc, y * sc, z * sc, col, size, jit);
  const WHITE = [1, 0.97, 0.95], GREY = [0.66, 0.61, 0.58];

  // gatito gris abrazando desde atrás
  blob(add3, [0, 0.1, -0.2], 0.21, 0.3, 0.17, 2600, () => GREY);
  blob(add3, [0, 0.56, -0.11], 0.33, 0.25, 0.25, 7200, catFace(GREY, { mouth: 'cat', blush: true }));
  ear(add3, [-0.24, 0.7, -0.1], -1, GREY); ear(add3, [0.24, 0.7, -0.1], 1, GREY);
  for (const sx of [-1, 1]) for (let i = 0; i < 900; i++) {      // bracitos
    const u = rand(), a = rand() * TAU, r = 0.055;
    const cx = sx * (0.24 - 0.13 * u), cy = 0.26 - 0.12 * u, cz = -0.08 + 0.27 * u;
    add3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + Math.sin(a + 1) * r * 0.6, GREY, 0.55, 0.03);
  }

  // gatita blanca al frente
  blob(add3, [0, 0, 0.03], 0.2, 0.19, 0.16, 2600, () => WHITE);
  blob(add3, [0, 0.3, 0.06], 0.3, 0.23, 0.23, 7200, catFace(WHITE, { mouth: 'open', blush: true }));
  ear(add3, [-0.21, 0.44, 0.06], -1, WHITE); ear(add3, [0.21, 0.44, 0.06], 1, WHITE);
  paw(add3, [-0.1, 0.06, 0.18], 0.055, WHITE); paw(add3, [0.1, 0.06, 0.18], 0.055, WHITE);
  paw(add3, [-0.11, -0.16, 0.12], 0.06, WHITE); paw(add3, [0.11, -0.16, 0.12], 0.06, WHITE);
  // corazoncito
  for (let i = 0; i < 700; i++) {
    const t = rand() * TAU, q = Math.sqrt(rand());
    const hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    add3(-0.42 + hx * q * 0.0045, 0.82 + hy * q * 0.0045, 0.05, [1, 0.36, 0.42], 0.55, 0.04);
  }
}

// ======================= ENVOLTURA =======================
const YB = -2.1;
const coneR = (y) => 0.16 + ((y - YB) / (0 - YB)) * 1.3;

function wrapping() {
  const sheets = 9;
  for (let k = 0; k < sheets; k++) {
    const ac = (k / sheets) * TAU + rr(-0.1, 0.1), hw = 0.62;
    const peak = rr(0.15, 0.35), shade = rr(0.88, 1.05), off = (k % 3) * 0.03;
    const tone = mix([0.93, 0.66, 0.48], [0.98, 0.8, 0.62], rand());
    for (let i = 0; i < 4600; i++) {
      const a = rr(-hw, hw), az = ac + a;
      const front = Math.cos(az);                              // 1 = frente (+z)
      const top = 0.2 - 0.25 * front + peak * (1 - Math.abs(a) / hw) * (0.75 - 0.35 * front);
      const y = YB + Math.pow(rand(), 0.7) * (top - YB);
      const r = (y <= 0 ? coneR(y) : coneR(0) + y * 0.35) + off;
      const crease = 0.86 + 0.14 * Math.cos((a / hw) * Math.PI);
      let col = mul(tone, shade * crease);
      if (top - y < 0.035) col = mix(col, [1, 0.92, 0.8], 0.6);
      add(Math.sin(az) * r, y, Math.cos(az) * r, col, 1.15, 0.04);
    }
  }
  // listón dorado
  const yr = -1.4, rb = coneR(yr) + 0.08;
  const GOLD = [0.93, 0.8, 0.52], GOLD_D = [0.72, 0.56, 0.3];
  for (let i = 0; i < 1500; i++) {
    const a = rand() * TAU, v = rr(-1, 1);
    add(Math.sin(a) * rb, yr + v * 0.07, Math.cos(a) * rb, mix(GOLD_D, GOLD, 0.5 + 0.5 * Math.sin(a * 3 + v)), 0.85);
  }
  const bc = [0, yr, rb + 0.04];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 1100; i++) {                            // lazos
      const t = rand() * TAU, w = rr(-1, 1);
      const lx = side * (0.27 + 0.25 * Math.cos(t)), ly = 0.13 * Math.sin(t) + w * 0.06;
      add(bc[0] + lx, bc[1] + ly + 0.03, bc[2] + 0.06 * Math.sin(t), mix(GOLD_D, GOLD, 0.45 + 0.55 * Math.sin(t + w)), 0.85);
    }
    for (let i = 0; i < 520; i++) {                             // colas
      const u = rand(), w = rr(-1, 1);
      add(bc[0] + side * (0.04 + u * 0.24) + w * 0.045, bc[1] - u * 0.75, bc[2] + 0.02 + u * 0.05,
        mix(GOLD_D, GOLD, 0.5 + 0.5 * Math.sin(u * 9 + w)), 0.85);
    }
  }
  for (let i = 0; i < 260; i++) add(bc[0] + rr(-0.07, 0.07), bc[1] + rr(-0.08, 0.08), bc[2] + 0.08, GOLD_D, 0.9);
  // tallos
  for (let k = 0; k < 14; k++) {
    const a = rand() * TAU, d = rr(0, 0.15);
    for (let i = 0; i < 80; i++) add(Math.cos(a) * d + rr(-0.01, 0.01), YB - rand() * 0.85, Math.sin(a) * d + rr(-0.01, 0.01), [0.22, 0.5, 0.22], 0.75);
  }
}

// Celofán transparente: se dibuja con brillo aditivo, así parece plástico translúcido.
export function buildCellophane() {
  reset();
  for (let i = 0; i < 7000; i++) {
    const az = rand() * TAU, front = Math.cos(az);
    const top = 0.75 - 0.35 * front + 0.2 * Math.sin(az * 5) + 0.1 * Math.sin(az * 13);
    const y = YB + 0.1 + Math.pow(rand(), 0.6) * (top - YB);
    const r = (y <= 0 ? coneR(y) : coneR(0) + y * 0.75) * 1.1 + 0.05 * Math.sin(az * 7 + y * 3);
    const glint = Math.sin(az * 7 + y * 3) > 0.9;
    add(Math.sin(az) * r, y, Math.cos(az) * r, glint ? [0.6, 0.58, 0.55] : [0.16, 0.15, 0.15], glint ? 1.3 : 0.9, 0.2);
  }
  return pack();
}

// ======================= COMPOSICIÓN =======================
const DOME_C = [0, 0.3, 0], DOME_R = 1.62;

// La carta va al centro, metida entre las flores (como en la foto de ejemplo).
export const LETTER = { pos: [-0.05, 1.34, 1.16], tiltX: -0.22, w: 1.15, h: 0.8 };
const CATS = { pos: [1.1, 0.72, 1.12], forward: [0.6, 0, 1], sc: 1.25 };

function blocked(p, extra = 0, ex = extra) {
  const L = LETTER.pos, Cp = CATS.pos;
  const nearLetter = Math.abs(p[0] - L[0]) < 0.55 + ex && p[1] > L[1] - 0.17 - extra && p[2] > 0.72;
  const nearCats = Math.hypot(p[0] - Cp[0], p[1] - (Cp[1] + 0.35), p[2] - Cp[2]) < 0.5;
  return nearLetter || nearCats;
}

export function buildBouquet() {
  reset();
  wrapping();
  const flowerStart = P.length / 3;
  keep = 0.62;

  // base tupida bajo las flores: follaje oscuro con florecitas, para que nunca se vea un hueco
  const UNDER = [[0.08, 0.26, 0.12], [0.12, 0.34, 0.15], [0.05, 0.18, 0.09], [0.2, 0.4, 0.18]];
  const SPECK = [[1, 0.98, 0.98], [1, 0.6, 0.75], [0.6, 0.45, 0.95], [1, 0.85, 0.3], [0.6, 0.7, 1]];
  for (let i = 0; i < 42000; i++) {
    const az = rand() * TAU, polar = Math.acos(1 - rand() * 1.12);
    const r = DOME_R - rr(0.08, 0.3);
    const pos = [Math.sin(polar) * Math.sin(az) * r, DOME_C[1] + Math.cos(polar) * r * 0.82, Math.sin(polar) * Math.cos(az) * r];
    add(pos[0], pos[1], pos[2], rand() < 0.14 ? pick(SPECK) : pick(UNDER), 1, 0.15);
  }

  const RED = [0.82, 0.04, 0.14], WHITE_R = [1, 0.95, 0.88], PEONY = [1, 0.52, 0.7], PEONY2 = [0.98, 0.62, 0.76];
  const CARN = [1, 0.5, 0.32], ALST = [1, 0.45, 0.62], ALST2 = [1, 0.55, 0.45];
  const types = ['peony', 'red', 'hyd', 'alst', 'sun', 'white', 'carn', 'peony', 'alst', 'red', 'hyd', 'white', 'carn', 'peony', 'alst', 'red'];

  const N = 58;
  let ti = 0;
  for (let i = 0; i < N; i++) {
    const k = i + 0.5;
    const polar = Math.acos(1 - (k / N) * 1.0);
    const az = k * 2.39996;
    const d = [Math.sin(polar) * Math.sin(az), Math.cos(polar), Math.sin(polar) * Math.cos(az)];
    const rad = DOME_R + rr(-0.05, 0.06);
    const pos = [DOME_C[0] + d[0] * rad, DOME_C[1] + d[1] * rad * 0.82, DOME_C[2] + d[2] * rad];
    if (blocked(pos, 0.28, 0.02)) continue;
    const dir = norm([d[0], d[1] + 0.3, d[2]]);
    const t = types[ti++ % types.length];
    if (t === 'sun') sunflower(pos, dir, rr(1.1, 1.2));
    else if (t === 'peony') peony(pos, dir, rr(1.1, 1.25), rand() < 0.5 ? PEONY : PEONY2);
    else if (t === 'red') rose(pos, dir, rr(1.1, 1.25), RED);
    else if (t === 'white') rose(pos, dir, rr(1.1, 1.25), WHITE_R);
    else if (t === 'carn') carnation(pos, dir, rr(1.05, 1.2), CARN);
    else if (t === 'hyd') hydrangea(pos, dir, rr(1.15, 1.3));
    else alstroemeria(pos, dir, rr(1.05, 1.2), rand() < 0.6 ? ALST : ALST2);
  }
  // flores al pie de la carta, tapándola un poquito (como en la foto)
  rose([-0.3, 0.78, 1.5], [-0.1, 0.8, 1], 1.25, RED);
  carnation([0.32, 0.74, 1.52], [0.15, 0.7, 1], 1.2, CARN);
  sunflower([0.05, 0.4, 1.66], [0, 0.35, 1], 1.15);
  babyBreath([0.05, 0.9, 1.45], [0, 1, 0.6], 0.9);
  // capa interior para tapar huecos
  for (let i = 0; i < 12; i++) {
    const a = rand() * TAU, r = rr(0.1, 0.9);
    const pos = [Math.sin(a) * r * 1.1, 1.0 + rr(0, 0.35) - r * 0.3, Math.cos(a) * r * 1.1];
    if (blocked(pos, 0.3)) continue;
    const dir = [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5];
    pick([() => rose(pos, dir, 1, pick([RED, WHITE_R])), () => peony(pos, dir, 1, PEONY), () => carnation(pos, dir, 1, CARN), () => hydrangea(pos, dir, 1)])();
  }
  // detrás de la carta: nube y hojitas bajas para que no quede hueco visto desde arriba
  for (let i = 0; i < 5; i++) {
    const pos = [LETTER.pos[0] + rr(-0.45, 0.45), 0.85 + rr(0, 0.15), rr(0.45, 0.85)];
    babyBreath(pos, [0, 1, 0.2], 0.9);
    if (i % 2) eucalyptus(pos, [rr(-0.3, 0.3), 1, 0.3], 0.4);
  }
  // relleno: nube, varitas amarillas, espigas, eucalipto
  for (let i = 0; i < 26; i++) {
    const a = rand() * TAU, polar = rr(0.15, 1.4);
    const d = [Math.sin(polar) * Math.sin(a), Math.cos(polar), Math.sin(polar) * Math.cos(a)];
    const pos = [d[0] * (DOME_R + 0.05), DOME_C[1] + d[1] * (DOME_R + 0.05) * 0.82, d[2] * (DOME_R + 0.05)];
    if (blocked(pos)) continue;
    if (blocked(pos, 0.3)) continue;
    if (i % 3) babyBreath(pos, d, 1); else if (!blocked(pos, 0.7)) solidago(pos, d, 1);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + rr(-0.2, 0.2);
    const base = [Math.sin(a) * 0.85, 1.25, Math.cos(a) * 0.85];
    if (blocked(base, 0.2)) continue;
    veronica(base, [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5], rr(0.55, 0.8));
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + rr(-0.12, 0.12);
    const base = [Math.sin(a) * 1.55, 0.25, Math.cos(a) * 1.55];
    if (blocked(base)) continue;
    if (i % 2) eucalyptus(base, [Math.sin(a), rr(0.3, 0.8), Math.cos(a)], rr(0.5, 0.7));
    else leaf(base, [Math.sin(a), rr(0.2, 0.6), Math.cos(a)], rr(0.55, 0.75));
  }

  // sombra entre flores: lo más hundido en el domo se oscurece; luz suave desde arriba a la izquierda
  const Ld = norm([-0.4, 0.8, 0.5]);
  for (let i = flowerStart; i < P.length / 3; i++) {
    const x = P[i * 3] - DOME_C[0], y = P[i * 3 + 1] - DOME_C[1], z = P[i * 3 + 2] - DOME_C[2];
    const dist = Math.hypot(x, y / 0.82, z);
    const n = norm([x, y, z]);
    const k = (0.5 + 0.5 * smooth(0.95, 1.45, dist)) * (0.85 + 0.25 * Math.max(0, n[0] * Ld[0] + n[1] * Ld[1] + n[2] * Ld[2]));
    C[i * 3] *= k; C[i * 3 + 1] *= k; C[i * 3 + 2] *= k;
  }

  // los gatitos van al final, sin la sombra del domo
  keep = 1;
  mochiCats(CATS.pos, CATS.forward, CATS.sc);
  return pack();
}

export function buildSparkles(count) {
  reset();
  const tones = [[1, 0.85, 0.95], [1, 0.78, 0.88], [1, 0.95, 0.75], [1, 1, 1]];
  for (let i = 0; i < count; i++) {
    const a = rand() * TAU, r = rr(1.9, 4.4);
    add(Math.cos(a) * r, rr(-3.5, 3.2), Math.sin(a) * r, pick(tones), rr(0.5, 1.6), 0);
  }
  return pack();
}

export function buildStars(count) {
  reset();
  for (let i = 0; i < count; i++) {
    const u = rr(-1, 1), a = rand() * TAU, r = rr(30, 60), q = Math.sqrt(1 - u * u);
    add(q * Math.cos(a) * r, u * r, q * Math.sin(a) * r, pick([[1, 1, 1], [1, 0.85, 0.92], [0.85, 0.9, 1]]), rr(0.6, 2.2), 0);
  }
  return pack();
}
