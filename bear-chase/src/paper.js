// Paper-cut illustration painters: flat fills, warm gradients, thick ink outlines, swirl clouds. Everything is canvas 2D, seeded.
import { cv, tex, rng } from './paint.js';

const INK = '#1c2a2a';
const stroke = (x, w = 6, c = INK) => { x.lineWidth = w; x.strokeStyle = c; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
const lg = (x, x0, y0, x1, y1, stops) => { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const grain = (x, W, H, seed, a = 0.05) => { const r = rng(seed); x.save(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < W * H / 260; i++) { x.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; x.fillRect(r() * W, r() * H, 2 + r() * 3, 1 + r() * 2); } x.restore(); };
const mk = (W, H, f, seed, opts) => { const c = cv(W, H), x = c.getContext('2d'); f(x, W, H, rng(seed)); grain(x, W, H, seed + 5); return tex(c, opts); };

// ---------- trees ----------
export function paintSpruce(seed = 1, pal = 0) {
  const P = [['#23604f', '#17463b', '#58a577'], ['#2a6b4c', '#1c4f3a', '#76b67a'], ['#1d5560', '#143d4a', '#4d9aa0']][pal % 3];
  return mk(512, 1024, (x, W, H, r) => {
    // trunk
    x.beginPath(); x.moveTo(W / 2 - 26, H); x.lineTo(W / 2 - 16, H - 230); x.lineTo(W / 2 + 16, H - 230); x.lineTo(W / 2 + 26, H); x.closePath(); x.fillStyle = lg(x, 0, 0, W, 0, [[0, '#7a4a2d'], [1, '#4e2e1e']]); x.fill(); stroke(x, 6);
    const tiers = 7; let y = H - 190;
    for (let i = 0; i < tiers; i++) {
      const k = i / (tiers - 1), hw = 230 - k * 185, th = 190 - k * 40, cy = y - th * 0.15;
      const pts = [[W / 2, cy - th]]; const n = 6 + Math.round((1 - k) * 3);
      for (let j = 0; j <= n; j++) { const u = j / n; pts.push([W / 2 + hw * (u * 2 - 1) * 1.0, cy + (j % 2 ? 18 : -4) * 1 + r() * 10]); }
      x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let j = 1; j < pts.length; j++) x.lineTo(pts[j][0], pts[j][1]); x.closePath();
      x.fillStyle = lg(x, W / 2 - hw, cy - th, W / 2 + hw, cy, [[0, P[2]], [0.45, P[0]], [1, P[1]]]); x.fill(); stroke(x, 6);
      x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 5; for (let j = 0; j < 7; j++) { const px = W / 2 - hw + r() * hw * 1.2; x.beginPath(); x.moveTo(px, cy - th * 0.6); x.lineTo(px - 30 + r() * 30, cy); x.stroke(); } x.restore();
      y -= th * 0.62;
    }
  }, seed * 7 + pal);
}
export function paintMaple(seed = 1) {
  const cols = [['#e8742a', '#c24a1c', '#f6b24c'], ['#d9a62a', '#b57a14', '#f5dd6a'], ['#c8402c', '#8f2a1e', '#ee7a4a']][seed % 3];
  return mk(640, 900, (x, W, H, r) => {
    x.beginPath(); x.moveTo(W / 2 - 34, H); x.bezierCurveTo(W / 2 - 24, H - 260, W / 2 - 50, H - 360, W / 2 - 70, H - 470); x.lineTo(W / 2 - 40, H - 470); x.bezierCurveTo(W / 2 - 10, H - 380, W / 2 + 20, H - 300, W / 2 + 34, H); x.closePath();
    x.fillStyle = lg(x, 0, 0, W, 0, [[0.2, '#8a5a3a'], [0.8, '#4e2f20']]); x.fill(); stroke(x, 6);
    const puffs = []; for (let i = 0; i < 12; i++) puffs.push([W / 2 + (r() - 0.5) * 380, 280 + r() * 240 - (i % 3) * 25, 90 + r() * 70]);
    puffs.sort((a, b) => b[1] - a[1]);
    for (const [px, py, pr] of puffs) {
      x.beginPath(); x.arc(px, py, pr, 0, 7); x.fillStyle = lg(x, px - pr, py - pr, px + pr, py + pr, [[0, cols[2]], [0.5, cols[0]], [1, cols[1]]]); x.fill(); stroke(x, 6);
      x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 4; for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(px + (r() - 0.5) * pr, py + (r() - 0.5) * pr, 14 + r() * 10, 0, 4); x.stroke(); } x.restore();
    }
  }, seed * 11 + 3);
}
export function paintBush(seed = 1, hue = 0) {
  const c = [['#4e8a4a', '#2f6238', '#8cc070'], ['#6a9a3e', '#437028', '#a8cc6a']][hue % 2];
  return mk(512, 320, (x, W, H, r) => {
    const puffs = []; for (let i = 0; i < 7; i++) puffs.push([60 + r() * (W - 120), H - 70 - r() * 80, 60 + r() * 40]); puffs.sort((a, b) => a[1] - b[1]);
    for (const [px, py, pr] of puffs) { x.beginPath(); x.arc(px, py, pr, 0, 7); x.fillStyle = lg(x, px - pr, py - pr, px + pr, py + pr, [[0, c[2]], [0.5, c[0]], [1, c[1]]]); x.fill(); stroke(x, 5); }
  }, seed * 13 + hue);
}
export function paintRock(seed = 1, cool = false) {
  const c = cool ? ['#b8c8d4', '#7f93a6', '#e6eef4'] : ['#a99f8c', '#6f6757', '#d2c9b5'];
  return mk(400, 280, (x, W, H, r) => {
    const pts = []; const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1)) * Math.PI; pts.push([W / 2 + Math.cos(a) * (W / 2 - 24) * (0.85 + r() * 0.2), H - 18 + Math.sin(a) * (H - 50) * (0.8 + r() * 0.25)]); }
    x.beginPath(); x.moveTo(24, H - 18); pts.forEach((p) => x.lineTo(p[0], p[1])); x.lineTo(W - 24, H - 18); x.closePath();
    x.fillStyle = lg(x, 0, 0, W, H, [[0, c[2]], [0.5, c[0]], [1, c[1]]]); x.fill(); stroke(x, 6);
    x.save(); x.clip(); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 4; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(60 + r() * 280, 30 + r() * 100); x.lineTo(60 + r() * 280, 120 + r() * 120); x.stroke(); } x.restore();
  }, seed * 17 + (cool ? 1 : 0));
}

// ---------- sky / clouds / ranges ----------
export function paintSky(kind = 'forest') {
  return mk(256, 1024, (x, W, H) => {
    const s = kind === 'ice' ? [[0, '#14304e'], [0.35, '#2f6a86'], [0.7, '#9cd0d8'], [1, '#e8f1ee']] : kind === 'dusk' ? [[0, '#3f6f78'], [0.4, '#86b5a8'], [0.72, '#f2d8a0'], [1, '#f4a674']] : [[0, '#57878a'], [0.4, '#94b9ae'], [0.75, '#e4d6a6'], [1, '#eab284']];
    x.fillStyle = lg(x, 0, 0, 0, H, s); x.fillRect(0, 0, W, H);
  }, 3);
}
export function paintSun(col = '#e8553b') {
  return mk(512, 512, (x, W, H) => { x.beginPath(); x.arc(W / 2, H / 2, 230, 0, 7); x.fillStyle = lg(x, 0, 0, 0, H, [[0, '#f27a45'], [1, col]]); x.fill(); for (const rr of [150, 80]) { x.beginPath(); x.arc(W / 2, H / 2, rr, 0, 7); x.strokeStyle = 'rgba(255,230,190,.25)'; x.lineWidth = 10; x.stroke(); } }, 4);
}
// swirl cloud, like carved paper: scalloped puffs with spiral hearts
export function paintCloud(seed = 1, tint = 0) {
  const T = [['#fbf1d8', '#f2c892', '#fff9ea'], ['#e8ecee', '#b7c6cc', '#ffffff'], ['#f6e3d0', '#e9a98a', '#fff4e6']][tint % 3];
  return mk(1024, 360, (x, W, H, r) => {
    const base = H - 80, puffs = []; const n = 7 + (seed % 3);
    for (let i = 0; i < n; i++) { const px = 110 + (i / (n - 1)) * (W - 220), pr = 60 + Math.sin(i / (n - 1) * Math.PI) * 70 + r() * 20; puffs.push([px, base - pr * 0.55, pr]); }
    x.beginPath(); x.moveTo(40, base + 30); x.quadraticCurveTo(W / 2, base + 70, W - 40, base + 30); x.lineTo(W - 40, base); x.lineTo(40, base); x.closePath(); x.fillStyle = T[0]; x.fill(); stroke(x, 5, 'rgba(120,70,40,.65)');
    for (const [px, py, pr] of puffs) {
      x.beginPath(); x.arc(px, py, pr, 0, 7); x.fillStyle = lg(x, px, py - pr, px, py + pr, [[0, T[2]], [0.55, T[0]], [1, T[1]]]); x.fill(); stroke(x, 5, 'rgba(120,70,40,.65)');
      x.beginPath(); for (let a = 0; a < 11; a += 0.2) x.lineTo(px + Math.cos(a) * a * pr * 0.07, py + Math.sin(a) * a * pr * 0.07); stroke(x, 4, 'rgba(190,110,70,.55)');
    }
  }, seed * 19 + tint);
}
export function paintRange(seed = 1, pal = 'forest', pines = true) {
  const C = { forest: ['#6e9fb0', '#9ac2c0', '#cfe0d0'], far: ['#8fb4c4', '#b8d2d4', '#e1ece4'], ice: ['#8fb8d8', '#bfd8ea', '#eef6fb'], icefar: ['#a9c6dc', '#cfe0ee', '#f4f9fc'] }[pal];
  return mk(2048, 560, (x, W, H, r) => {
    const pts = [[0, H]]; let y = 200 + r() * 40; for (let i = 0; i <= 64; i++) { const t = i / 64; y = 130 + Math.sin(t * 9 + seed) * 70 + Math.sin(t * 23 + seed * 2) * 34 + r() * 22; pts.push([t * W, y]); } pts.push([W, H]);
    x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath();
    x.fillStyle = lg(x, 0, 100, 0, H, [[0, C[0]], [0.6, C[1]], [1, C[2]]]); x.fill(); stroke(x, 5, 'rgba(40,70,90,.55)');
    x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 6; for (let i = 0; i < 26; i++) { const px = r() * W; x.beginPath(); x.moveTo(px, 120 + r() * 80); x.lineTo(px + 60 + r() * 60, 330 + r() * 120); x.stroke(); }
    if (pines) { x.fillStyle = 'rgba(30,86,86,.55)'; for (let i = 0; i < 90; i++) { const px = r() * W, py = 210 + r() * 260, s = 14 + r() * 18; x.beginPath(); x.moveTo(px, py - s * 2); x.lineTo(px + s, py); x.lineTo(px - s, py); x.fill(); } }
    x.restore();
  }, seed * 23 + pal.length);
}
export function paintMistBand(seed = 1) { return mk(1024, 256, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(255,244,222,.85)'); g.addColorStop(1, 'rgba(255,244,222,0)'); x.save(); x.scale(1, H / W * 1.9); x.fillStyle = g; x.fillRect(0, -W / 2, W, W * 2); x.restore(); }, seed); }

// ---------- ground ----------
export function paintGroundMoss() {
  return mk(1024, 1024, (x, W, H, r) => {
    x.fillStyle = lg(x, 0, 0, W, H, [[0, '#5f8f4c'], [1, '#4a7a42']]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 520; i++) { const px = r() * W, py = r() * H, s = 16 + r() * 26; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 4, py - s * 0.6, px + (r() - 0.5) * 12, py - s); x.strokeStyle = r() > 0.5 ? 'rgba(160,210,110,.55)' : 'rgba(30,70,40,.5)'; x.lineWidth = 4; x.stroke(); }
    for (let i = 0; i < 26; i++) { const px = r() * W, py = r() * H; x.beginPath(); x.arc(px, py, 18 + r() * 24, 0, 7); x.fillStyle = 'rgba(40,90,50,.4)'; x.fill(); }
  }, 31, { repeat: true });
}
export function paintPath() {
  return mk(512, 1024, (x, W, H, r) => {
    x.clearRect(0, 0, W, H);
    const L = (i) => 40 + Math.sin(i * 1.7) * 14 + (r() - 0.5) * 0, R = (i) => W - 40 + Math.sin(i * 2.1) * 14;
    x.beginPath(); for (let i = 0; i <= 16; i++) x.lineTo(L(i % 16), i * H / 16); for (let i = 16; i >= 0; i--) x.lineTo(R(i % 16), i * H / 16); x.closePath();
    x.fillStyle = lg(x, 0, 0, W, 0, [[0, '#c98f55'], [0.5, '#e0b67a'], [1, '#b87d48']]); x.fill();
    x.save(); x.clip(); for (let i = 0; i < 110; i++) { x.beginPath(); x.ellipse(60 + r() * (W - 120), r() * H, 8 + r() * 14, 5 + r() * 6, r(), 0, 7); x.fillStyle = r() > 0.5 ? 'rgba(120,70,35,.45)' : 'rgba(255,232,185,.4)'; x.fill(); }
    for (const px of [W * 0.34, W * 0.66]) { x.strokeStyle = 'rgba(100,58,28,.55)'; x.lineWidth = 9; x.beginPath(); x.moveTo(px, -4); x.lineTo(px, H + 4); x.stroke(); } x.restore();
    for (const f of [L, R]) { x.beginPath(); for (let i = 0; i <= 16; i++) x.lineTo(f(i % 16), i * H / 16); stroke(x, 7, 'rgba(70,40,20,.75)'); }
  }, 33);
}
export function paintSnowGround() {
  return mk(1024, 1024, (x, W, H, r) => {
    x.fillStyle = lg(x, 0, 0, W, H, [[0, '#f4fafd'], [1, '#d4e6f2']]); x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const px = r() * W, py = r() * H, s = 40 + r() * 90; x.beginPath(); x.ellipse(px, py, s, s * 0.22, 0, 0, 7); x.fillStyle = 'rgba(160,195,225,.35)'; x.fill(); }
    for (let i = 0; i < 420; i++) { x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(r() * W, r() * H, 3, 3); }
  }, 35, { repeat: true });
}

// ---------- ice set ----------
export function paintIceberg(seed = 1) {
  return mk(700, 760, (x, W, H, r) => {
    const peaks = 4 + (seed % 2), pts = [[20, H - 30]]; for (let i = 0; i < peaks; i++) { const u = (i + 0.5) / peaks; pts.push([40 + u * (W - 80) - 40, H - 60 - (0.35 + r() * 0.65) * (H - 130)]); pts.push([40 + u * (W - 80) + 30, H - 120 - r() * 90]); } pts.push([W - 20, H - 30]);
    x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath();
    x.fillStyle = lg(x, 0, 0, W, H, [[0, '#f2fbff'], [0.5, '#a9dcee'], [1, '#4f9bc0']]); x.fill(); stroke(x, 7, '#17496a');
    x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 8; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(60 + r() * 560, 100 + r() * 200); x.lineTo(40 + r() * 600, 400 + r() * 260); x.stroke(); } x.restore();
  }, seed * 29 + 1);
}
export function paintSnowMound(seed = 1) { return mk(700, 260, (x, W, H, r) => { x.beginPath(); x.moveTo(0, H - 8); x.bezierCurveTo(W * 0.15, 30, W * 0.55, 10, W, H - 8); x.closePath(); x.fillStyle = lg(x, 0, 0, 0, H, [[0, '#ffffff'], [1, '#cfe3f1']]); x.fill(); stroke(x, 6, '#6f98b8'); }, seed * 31); }
export function paintAurora() {
  return mk(1024, 512, (x, W, H) => {
    x.clearRect(0, 0, W, H); const cols = [['rgba(90,255,170,0)', 'rgba(90,255,170,.55)', 'rgba(60,200,150,0)'], ['rgba(170,120,255,0)', 'rgba(170,120,255,.4)', 'rgba(120,80,230,0)']];
    cols.forEach((c, k) => { for (let i = 0; i < 6; i++) { const px = 80 + i * 160 + k * 60, g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c[0]); g.addColorStop(0.45, c[1]); g.addColorStop(1, c[2]); x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 90, H * 0.3, px - 60, H * 0.6, px + 60, H); x.lineTo(px + 150, H); x.bezierCurveTo(px + 70, H * 0.55, px + 160, H * 0.3, px + 80, 0); x.closePath(); x.fillStyle = g; x.fill(); } });
  }, 37);
}
export function paintIceSpikes(seed = 1) {
  return mk(520, 600, (x, W, H, r) => {
    const n = 5; for (let i = 0; i < n; i++) { const px = 70 + i * 90 + (r() - 0.5) * 30, h = 220 + r() * 300, w = 50 + r() * 40; x.beginPath(); x.moveTo(px - w, H - 20); x.lineTo(px - w * 0.2, H - h); x.lineTo(px + w * 0.5, H - 20); x.closePath(); x.fillStyle = lg(x, px - w, 0, px + w, 0, [[0, '#e9f8ff'], [0.5, '#9ad4ec'], [1, '#5aa6c8']]); x.fill(); stroke(x, 6, '#1b5878'); }
  }, seed * 41);
}
export function paintFgLeaf(seed = 1, snow = false) {
  return mk(700, 900, (x, W, H, r) => {
    const c = snow ? ['#cfe6f4', '#8fb6d0'] : ['#1f4a38', '#0f2a22'];
    for (let i = 0; i < 4; i++) { const ang = -0.5 + i * 0.35 + r() * 0.1; x.save(); x.translate(W * 0.15 + i * 40, H); x.rotate(ang); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-90, -H * 0.35, 30, -H * 0.7, 20, -H * 0.95); x.bezierCurveTo(120, -H * 0.6, 90, -H * 0.3, 0, 0); x.fillStyle = lg(x, 0, 0, 0, -H, [[0, c[1]], [1, c[0]]]); x.fill(); stroke(x, 8, snow ? '#4a7090' : '#07140f'); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(14, -H * 0.5, 20, -H * 0.9); stroke(x, 5, 'rgba(255,255,255,.2)'); x.restore(); }
  }, seed * 43);
}
export function paintSignCard(boardTex) {
  const c = cv(560, 700), x = c.getContext('2d');
  for (const px of [120, 440]) { x.beginPath(); x.roundRect(px - 24, 250, 48, 440, 8); x.fillStyle = lg(x, px - 24, 0, px + 24, 0, [[0, '#8a5a36'], [1, '#573621']]); x.fill(); stroke(x, 6); }
  x.save(); x.translate(280, 230); x.rotate(-0.02); x.beginPath(); x.roundRect(-250, -200, 500, 400, 22); x.fillStyle = '#7a5130'; x.fill(); stroke(x, 8);
  if (boardTex) x.drawImage(boardTex.image, -230, -180, 460, 360); x.restore();
  return tex(c);
}
