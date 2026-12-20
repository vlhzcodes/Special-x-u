// "Happy Birthday Jaki" escrito con estrellas sobre un canvas 2D.

export function createStarText(canvas, lines) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, parts = [], startT = 0, leaveT = -1;

  // Destello pre-renderizado (núcleo blanco, halo rosa)
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const g = glow.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,225,238,0.9)');
  grd.addColorStop(0.45, 'rgba(255,140,190,0.28)');
  grd.addColorStop(1, 'rgba(255,120,180,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);

  function sample() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const o = off.getContext('2d');
    o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle';
    const base = Math.min(W * 0.15, H * 0.11);
    const specs = [
      { text: lines[0], size: base, y: H * 0.5 - base * 0.7 },
      { text: lines[1], size: base * 1.55, y: H * 0.5 + base * 0.75 },
    ];
    for (const sp of specs) {
      o.font = `${sp.size}px "Great Vibes", cursive`;
      let fs = sp.size;
      while (o.measureText(sp.text).width > W * 0.9 && fs > 10) { fs *= 0.95; o.font = `${fs}px "Great Vibes", cursive`; }
      o.fillText(sp.text, W / 2, sp.y);
    }
    const data = o.getImageData(0, 0, W, H).data;
    const step = Math.max(2, Math.round(W / 190));
    parts = [];
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        if (data[(y * W + x) * 4 + 3] > 120) {
          const tx = x + (Math.random() - 0.5) * step, ty = y + (Math.random() - 0.5) * step;
          // la línea de arriba se "escribe" primero, de izquierda a derecha
          const line = ty < H * 0.5 ? 0 : 1;
          parts.push({
            tx, ty,
            sx: tx + (Math.random() - 0.5) * 60, sy: ty + (Math.random() - 0.5) * 60 - 20,
            delay: line * 1.7 + (tx / W) * 1.6 + Math.random() * 0.25,
            size: Math.random() < 0.08 ? 3.2 + Math.random() * 2.5 : 1.3 + Math.random() * 1.4,
            ph: Math.random() * Math.PI * 2,
            vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 50,
          });
        }
      }
    }
  }

  const ease = (t) => 1 - Math.pow(1 - t, 3);

  function draw(now) {
    const t = (now - startT) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const lt = leaveT < 0 ? 0 : (now - leaveT) / 1000;
    for (const p of parts) {
      const k = Math.min(1, Math.max(0, (t - p.delay) / 0.7));
      if (k <= 0) continue;
      const e = ease(k);
      let x = p.sx + (p.tx - p.sx) * e, y = p.sy + (p.ty - p.sy) * e;
      let a = Math.min(1, k * 1.6) * (0.65 + 0.35 * Math.sin(now * 0.004 + p.ph));
      if (lt > 0) {
        const d = Math.min(1, lt / 1.6);
        x += p.vx * lt; y += p.vy * lt;
        a *= 1 - d;
      }
      if (a <= 0.01) continue;
      // destello extra en la "punta del lápiz"
      const pop = k < 1 ? 1 + (1 - k) * 2.2 : 1;
      const sz = p.size * pop * 4;
      ctx.globalAlpha = a;
      ctx.drawImage(glow, x - sz / 2, y - sz / 2, sz, sz);
      if (p.size > 3) {                     // estrellas grandes con cruz
        ctx.globalAlpha = a * 0.6;
        ctx.fillStyle = '#ffe6f1';
        const l = p.size * 3.2 * (0.7 + 0.3 * Math.sin(now * 0.006 + p.ph));
        ctx.fillRect(x - l, y - 0.5, l * 2, 1);
        ctx.fillRect(x - 0.5, y - l, 1, l * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  return {
    start(now) { sample(); startT = now; },
    leave(now) { leaveT = now; },
    draw,
    get done() { return leaveT > 0 && performance.now() - leaveT > 2000; },
  };
}
