// Procedural 2D art: every sprite / texture is painted with canvas 2D (deterministic, seeded).
import * as THREE from 'three';

export const PPM = 420;            // pixels per metre for character sprites
const OUT = '#1d1511';             // ink colour

export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
export const tex = (c, { repeat = false, aniso = 8 } = {}) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

// ---------- helpers ----------
function pathFrom(ctx, pts, closed = true) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (closed) ctx.closePath();
}
// smooth closed blob through points (Catmull-Rom -> quadratic midpoints)
function smoothPath(ctx, pts) {
  const n = pts.length;
  ctx.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
  ctx.closePath();
}
function ellipsePts(cx, cy, rx, ry, n = 28, f = () => 1) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = f(i, a); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return pts;
}
// fur outline: spiky polygon around an ellipse-ish blob
function furPts(cx, cy, rx, ry, rand, { spikes = 36, len = 0.09, jag = 0.4 } = {}) {
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2, out = i % 2 === 0;
    const k = out ? 1 + len * (0.5 + rand() * jag * 2) : 1 - len * 0.25;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
}
// shading pass: only touches existing pixels
function shadeAtop(ctx, w, h, { light = [-0.5, -0.7], hi = 0.22, lo = 0.34, rim = 'rgba(160,200,255,0.18)' } = {}) {
  ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(w * (0.5 + light[0] * 0.6), h * (0.5 + light[1] * 0.6), w * (0.5 - light[0] * 0.6), h * (0.5 - light[1] * 0.6));
  g.addColorStop(0, `rgba(255,248,230,${hi})`); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(10,14,40,${lo})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const r = ctx.createLinearGradient(w * 0.88, 0, w, 0); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, rim);
  ctx.fillStyle = r; ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
function ink(ctx, w = 7) { ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = OUT; ctx.stroke(); }
function grain(ctx, w, h, seed, amt = 0.06) {
  const r = rng(seed); ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < (w * h) / 90; i++) { ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * amt})`; ctx.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  ctx.restore();
}

// =====================================================================================
//  CAMPER  (front view, cut-out parts)   sizes in metres are returned alongside textures
// =====================================================================================
const SKIN = '#F2C7A0', SKIN_D = '#D99F78';
const COAT = '#F4B72B', COAT_D = '#C98912', COAT_L = '#FFD35C';
const PANTS = '#3F6078', PANTS_D = '#2B4256';
const BOOT = '#6A4528', BOOT_D = '#432a17';

export function paintHead(expr = 'happy') {
  const W = 240, H = 270, c = cv(W, H), x = c.getContext('2d');
  const cx = 120, cy = 150, r = 82;
  // ears
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * (r - 4), cy + 8, 15, 21, 0, 0, 7); x.fillStyle = SKIN_D; x.fill(); ink(x, 6); }
  // face
  x.beginPath(); x.ellipse(cx, cy, r, r * 0.97, 0, 0, 7); x.fillStyle = SKIN; x.fill();
  shadeAtop(x, W, H, { hi: 0.16, lo: 0.2 });
  x.beginPath(); x.ellipse(cx, cy, r, r * 0.97, 0, 0, 7); ink(x, 7);
  // beanie (red accent)
  x.beginPath(); x.moveTo(cx - r - 4, cy - 12);
  x.bezierCurveTo(cx - r - 10, cy - 105, cx + r + 10, cy - 105, cx + r + 4, cy - 12);
  x.quadraticCurveTo(cx, cy - 34, cx - r - 4, cy - 12); x.closePath();
  x.fillStyle = '#D6342F'; x.fill(); shadeAtop(x, W, H, { hi: 0.25, lo: 0.3 });
  x.beginPath(); x.moveTo(cx - r - 4, cy - 12);
  x.bezierCurveTo(cx - r - 10, cy - 105, cx + r + 10, cy - 105, cx + r + 4, cy - 12);
  x.quadraticCurveTo(cx, cy - 34, cx - r - 4, cy - 12); x.closePath(); ink(x, 7);
  // knit rows
  x.save(); x.beginPath(); x.moveTo(cx - r - 4, cy - 12); x.bezierCurveTo(cx - r - 10, cy - 105, cx + r + 10, cy - 105, cx + r + 4, cy - 12); x.closePath(); x.clip();
  x.strokeStyle = 'rgba(80,10,10,0.35)'; x.lineWidth = 3;
  for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(cx - 100 + i * 25, cy - 110); x.lineTo(cx - 100 + i * 25 + 20, cy - 24); x.stroke(); }
  x.restore();
  // cuff (white stripe) + pompom
  x.beginPath(); x.roundRect(cx - r - 8, cy - 34, 2 * r + 16, 26, 10); x.fillStyle = '#F6EEDD'; x.fill(); ink(x, 6);
  x.fillStyle = '#D6342F'; for (let i = 0; i < 7; i++) x.fillRect(cx - r + 6 + i * 24, cy - 31, 10, 20);
  x.beginPath(); x.arc(cx, cy - 104, 21, 0, 7); x.fillStyle = '#F6EEDD'; x.fill(); ink(x, 6);
  x.strokeStyle = 'rgba(0,0,0,.15)'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(cx, cy - 104, 6 + i * 3, i, i + 2); x.stroke(); }

  const eye = (ex, ey, o) => {
    const { w = 17, h = 20, px = 0, py = 0, pr = 7, open = 1 } = o;
    x.beginPath(); x.ellipse(ex, ey, w, h * open, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); ink(x, 5);
    x.beginPath(); x.arc(ex + px, ey + py, pr, 0, 7); x.fillStyle = '#1b2b3a'; x.fill();
    x.beginPath(); x.arc(ex + px - pr * 0.35, ey + py - pr * 0.4, pr * 0.34, 0, 7); x.fillStyle = '#fff'; x.fill();
  };
  const brow = (bx, by, a, len = 30, w = 8) => { x.save(); x.translate(bx, by); x.rotate(a); x.beginPath(); x.moveTo(-len / 2, 0); x.lineTo(len / 2, 0); x.lineWidth = w; x.lineCap = 'round'; x.strokeStyle = '#4a2c18'; x.stroke(); x.restore(); };
  const nose = (nx, ny, s = 1) => { x.beginPath(); x.ellipse(nx, ny, 12 * s, 9 * s, 0, 0, 7); x.fillStyle = '#E9A98A'; x.fill(); ink(x, 4); };
  const cheeks = (a = 0.35) => { for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 52, cy + 34, 17, 10, 0, 0, 7); x.fillStyle = `rgba(228,100,92,${a})`; x.fill(); } };

  if (expr === 'happy') {            // humming along
    eye(cx - 28, cy + 4, { px: 1, py: 1 }); eye(cx + 28, cy + 4, { px: 1, py: 1 });
    brow(cx - 28, cy - 24, -0.08); brow(cx + 28, cy - 24, 0.08); nose(cx, cy + 26); cheeks();
    x.beginPath(); x.arc(cx, cy + 40, 26, 0.15 * Math.PI, 0.85 * Math.PI); x.lineWidth = 7; x.strokeStyle = OUT; x.stroke();
  } else if (expr === 'look') {      // glancing back over shoulder (eyes to the side)
    eye(cx - 28, cy + 4, { px: 9, py: 0, pr: 8 }); eye(cx + 28, cy + 4, { px: 9, py: 0, pr: 8 });
    brow(cx - 28, cy - 26, -0.25); brow(cx + 28, cy - 26, 0.25); nose(cx + 8, cy + 28); cheeks(0.2);
    x.beginPath(); x.moveTo(cx - 14, cy + 52); x.quadraticCurveTo(cx + 8, cy + 44, cx + 30, cy + 54); x.lineWidth = 7; x.strokeStyle = OUT; x.stroke();
  } else if (expr === 'shock') {     // eyes popped
    eye(cx - 30, cy + 2, { w: 25, h: 29, pr: 5 }); eye(cx + 30, cy + 2, { w: 25, h: 29, pr: 5 });
    brow(cx - 30, cy - 38, -0.5, 34); brow(cx + 30, cy - 38, 0.5, 34); nose(cx, cy + 30);
    x.beginPath(); x.ellipse(cx, cy + 56, 17, 22, 0, 0, 7); x.fillStyle = '#5a1a1a'; x.fill(); ink(x, 6);
    x.beginPath(); x.ellipse(cx, cy + 66, 10, 8, 0, 0, 7); x.fillStyle = '#E27A7A'; x.fill();
  } else if (expr === 'scream') {    // running for life
    eye(cx - 30, cy - 2, { w: 22, h: 26, pr: 4 }); eye(cx + 30, cy - 2, { w: 22, h: 26, pr: 4 });
    brow(cx - 30, cy - 38, -0.6, 36, 9); brow(cx + 30, cy - 38, 0.6, 36, 9); nose(cx, cy + 26);
    x.beginPath(); x.moveTo(cx - 42, cy + 40); x.quadraticCurveTo(cx, cy + 18, cx + 42, cy + 40); x.quadraticCurveTo(cx + 36, cy + 100, cx, cy + 104); x.quadraticCurveTo(cx - 36, cy + 100, cx - 42, cy + 40); x.closePath();
    x.fillStyle = '#4e1414'; x.fill(); ink(x, 6);
    x.beginPath(); x.ellipse(cx, cy + 90, 22, 13, 0, 0, 7); x.fillStyle = '#E27A7A'; x.fill();
    x.fillStyle = '#fff'; x.fillRect(cx - 28, cy + 31, 56, 10);
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 70, cy - 10); x.quadraticCurveTo(cx + s * 100, cy - 30, cx + s * 96, cy + 4); x.fillStyle = 'rgba(120,190,255,.9)'; x.fill(); ink(x, 3); }   // sweat
  } else if (expr === 'pant') {      // exhausted
    eye(cx - 28, cy + 8, { w: 17, h: 12, py: 4 }); eye(cx + 28, cy + 8, { w: 17, h: 12, py: 4 });
    brow(cx - 28, cy - 18, 0.35); brow(cx + 28, cy - 18, -0.35); nose(cx, cy + 30);
    x.beginPath(); x.ellipse(cx, cy + 58, 24, 18, 0, 0, 7); x.fillStyle = '#5a1a1a'; x.fill(); ink(x, 6);
    x.beginPath(); x.ellipse(cx + 4, cy + 68, 14, 9, 0, 0, 7); x.fillStyle = '#E27A7A'; x.fill();
  } else if (expr === 'relief') {    // closed eyes, big smile
    for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * 28, cy + 8, 15, 1.15 * Math.PI, 1.85 * Math.PI); x.lineWidth = 7; x.strokeStyle = OUT; x.stroke(); }
    brow(cx - 28, cy - 22, 0.18); brow(cx + 28, cy - 22, -0.18); nose(cx, cy + 28); cheeks(0.5);
    x.beginPath(); x.arc(cx, cy + 38, 32, 0.08 * Math.PI, 0.92 * Math.PI); x.closePath(); x.fillStyle = '#5a1a1a'; x.fill(); ink(x, 6);
    x.fillStyle = '#fff'; x.fillRect(cx - 24, cy + 40, 48, 8);
  } else if (expr === 'dread') {     // "oh no" at the end
    eye(cx - 28, cy + 4, { w: 20, h: 24, pr: 4, px: 2 }); eye(cx + 28, cy + 4, { w: 20, h: 24, pr: 4, px: 2 });
    brow(cx - 28, cy - 30, -0.45, 32); brow(cx + 28, cy - 30, 0.45, 32); nose(cx, cy + 28);
    x.beginPath(); x.moveTo(cx - 24, cy + 58); x.quadraticCurveTo(cx - 12, cy + 48, cx, cy + 58); x.quadraticCurveTo(cx + 12, cy + 68, cx + 24, cy + 58); x.lineWidth = 7; x.strokeStyle = OUT; x.stroke();
  }
  grain(x, W, H, 11, 0.04);
  return { tex: tex(c), w: W / PPM, h: H / PPM, ax: 0.5, ay: 0.3 };
}

export function paintTorso() {
  const W = 260, H = 300, c = cv(W, H), x = c.getContext('2d'), cx = W / 2;
  // coat body
  const body = () => { x.beginPath(); x.moveTo(cx - 98, 62); x.bezierCurveTo(cx - 110, 30, cx - 50, 10, cx, 14); x.bezierCurveTo(cx + 50, 10, cx + 110, 30, cx + 98, 62); x.lineTo(cx + 104, 224); x.quadraticCurveTo(cx, 250, cx - 104, 224); x.closePath(); };
  body(); x.fillStyle = COAT; x.fill();
  // fold shading
  x.save(); x.clip();
  const r = rng(5);
  for (let i = 0; i < 9; i++) { x.beginPath(); const yy = 70 + i * 18 + r() * 8; x.moveTo(cx - 100, yy); x.quadraticCurveTo(cx - 30 + r() * 60, yy + 18 + r() * 10, cx + 100, yy + r() * 8); x.strokeStyle = `rgba(150,90,0,${0.22 + r() * 0.12})`; x.lineWidth = 6; x.stroke(); }
  for (let i = 0; i < 6; i++) { x.beginPath(); const yy = 60 + i * 28; x.moveTo(cx - 90, yy); x.quadraticCurveTo(cx - 40, yy - 12, cx - 10, yy + 4); x.strokeStyle = 'rgba(255,230,140,.5)'; x.lineWidth = 5; x.stroke(); }
  x.restore();
  // pockets with flaps
  for (const s of [-1, 1]) {
    x.beginPath(); x.roundRect(cx + s * 56 - 38, 150, 76, 62, 8); x.fillStyle = COAT_D; x.fill(); ink(x, 5);
    x.beginPath(); x.roundRect(cx + s * 56 - 40, 144, 80, 26, 8); x.fillStyle = '#E3A21E'; x.fill(); ink(x, 5);
    x.beginPath(); x.arc(cx + s * 56, 160, 6, 0, 7); x.fillStyle = '#6a4a12'; x.fill();
  }
  // reflective strips
  for (const yy of [112, 226]) { x.fillStyle = '#C9D0D6'; x.fillRect(cx - 103, yy, 207, 11); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(cx - 103, yy + 1, 207, 3); x.strokeStyle = OUT; x.lineWidth = 3; x.strokeRect(cx - 103, yy, 207, 11); }
  // zipper
  x.beginPath(); x.moveTo(cx, 28); x.lineTo(cx, 246); x.strokeStyle = '#7b5a10'; x.lineWidth = 8; x.stroke();
  x.strokeStyle = '#d9d2c2'; x.lineWidth = 3; x.setLineDash([5, 5]); x.beginPath(); x.moveTo(cx, 28); x.lineTo(cx, 246); x.stroke(); x.setLineDash([]);
  x.beginPath(); x.roundRect(cx - 8, 28, 16, 28, 5); x.fillStyle = '#C9D0D6'; x.fill(); ink(x, 4);
  // hood bunched at neck + drawstrings
  x.beginPath(); x.moveTo(cx - 74, 40); x.bezierCurveTo(cx - 70, 4, cx + 70, 4, cx + 74, 40); x.bezierCurveTo(cx + 40, 56, cx - 40, 56, cx - 74, 40); x.closePath();
  x.fillStyle = COAT_L; x.fill(); ink(x, 6);
  x.strokeStyle = 'rgba(160,100,0,.5)'; x.lineWidth = 4; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(cx - 60 + i * 24, 14); x.lineTo(cx - 55 + i * 24, 46); x.stroke(); }
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 18, 52); x.quadraticCurveTo(cx + s * 26, 90, cx + s * 20, 118); x.strokeStyle = '#e8e2d2'; x.lineWidth = 5; x.stroke(); x.beginPath(); x.arc(cx + s * 20, 120, 6, 0, 7); x.fillStyle = '#e8e2d2'; x.fill(); }
  // pack straps
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 62, 26); x.quadraticCurveTo(cx + s * 76, 100, cx + s * 70, 200); x.lineWidth = 20; x.strokeStyle = '#2a2f34'; x.stroke(); x.lineWidth = 4; x.strokeStyle = '#555d66'; x.stroke(); }
  x.beginPath(); x.moveTo(cx - 70, 110); x.lineTo(cx + 70, 110); x.lineWidth = 7; x.strokeStyle = '#2a2f34'; x.stroke(); x.beginPath(); x.roundRect(cx - 9, 100, 18, 20, 4); x.fillStyle = '#d6d0c2'; x.fill(); ink(x, 3);
  // trouser top (hips)
  x.beginPath(); x.moveTo(cx - 104, 224); x.quadraticCurveTo(cx, 252, cx + 104, 224); x.lineTo(cx + 96, 262); x.quadraticCurveTo(cx, 290, cx - 96, 262); x.closePath(); x.fillStyle = PANTS; x.fill(); ink(x, 6);
  // belt
  x.beginPath(); x.moveTo(cx - 100, 232); x.quadraticCurveTo(cx, 258, cx + 100, 232); x.lineWidth = 14; x.strokeStyle = '#2b2018'; x.stroke(); x.beginPath(); x.roundRect(cx - 12, 238, 24, 18, 3); x.fillStyle = '#C9B26C'; x.fill(); ink(x, 3);
  // outline body
  body(); ink(x, 7);
  shadeAtop(x, W, H, { hi: 0.2, lo: 0.3 });
  grain(x, W, H, 21, 0.05);
  return { tex: tex(c), w: W / PPM, h: H / PPM, ax: 0.5, ay: 0.12 };
}

export function paintPack() {
  const W = 300, H = 340, c = cv(W, H), x = c.getContext('2d'), cx = W / 2;
  const base = () => { x.beginPath(); x.roundRect(cx - 116, 70, 232, 250, 36); };
  // rolled mat on top
  x.beginPath(); x.roundRect(cx - 122, 28, 244, 60, 28); x.fillStyle = '#4D87B8'; x.fill(); ink(x, 6);
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(cx - 100 + i * 40, 36); x.lineTo(cx - 100 + i * 40, 80); x.stroke(); }
  // main body
  base(); x.fillStyle = '#CF6A32'; x.fill(); x.save(); x.clip();
  const r = rng(9);
  for (let i = 0; i < 22; i++) { x.fillStyle = `rgba(90,30,0,${0.05 + r() * 0.1})`; x.fillRect(cx - 120 + r() * 240, 70 + r() * 250, 3 + r() * 3, 20 + r() * 40); }
  x.restore(); base(); ink(x, 7);
  // lid + straps
  x.beginPath(); x.roundRect(cx - 108, 80, 216, 70, 26); x.fillStyle = '#A9501F'; x.fill(); ink(x, 6);
  for (const s of [-1, 1]) { x.beginPath(); x.roundRect(cx + s * 52 - 12, 80, 24, 150, 6); x.fillStyle = '#26303a'; x.fill(); ink(x, 4); x.beginPath(); x.roundRect(cx + s * 52 - 14, 170, 28, 24, 5); x.fillStyle = '#c8bfa8'; x.fill(); ink(x, 3); }
  // side pockets + bottle + tin pot
  for (const s of [-1, 1]) { x.beginPath(); x.roundRect(cx + s * 124 - (s < 0 ? 4 : 28), 170, 34, 120, 14); x.fillStyle = '#8c3f17'; x.fill(); ink(x, 5); }
  x.beginPath(); x.roundRect(cx - 142, 150, 30, 98, 12); x.fillStyle = '#3f9ad0'; x.fill(); ink(x, 5); x.fillStyle = '#e6e6e6'; x.fillRect(cx - 142, 146, 30, 12);
  x.beginPath(); x.arc(cx + 112, 292, 30, 0, 7); x.fillStyle = '#9ba3ab'; x.fill(); ink(x, 5); x.beginPath(); x.ellipse(cx + 112, 292, 22, 10, 0, 0, 7); x.fillStyle = '#5f666d'; x.fill();
  // Canadian flag patch
  x.beginPath(); x.roundRect(cx - 38, 190, 76, 50, 6); x.fillStyle = '#F6F2EA'; x.fill(); ink(x, 4);
  x.fillStyle = '#D6342F'; x.fillRect(cx - 38, 190, 18, 50); x.fillRect(cx + 20, 190, 18, 50);
  x.save(); x.translate(cx, 215); x.scale(1.1, 1.1); x.beginPath();
  const leaf = [[0, -16], [3, -8], [10, -11], [8, -2], [15, -1], [9, 5], [11, 9], [3, 7], [1, 17], [-1, 17], [-3, 7], [-11, 9], [-9, 5], [-15, -1], [-8, -2], [-10, -11], [-3, -8]];
  pathFrom(x, leaf); x.fillStyle = '#D6342F'; x.fill(); x.restore();
  shadeAtop(x, W, H, { hi: 0.15, lo: 0.36 }); grain(x, W, H, 31, 0.05);
  return { tex: tex(c), w: W / PPM, h: H / PPM, ax: 0.5, ay: 0.12 };
}

function limbTexture(w, h, { fill, dark, cuff, cuffCol, shoe = false, glove = false, seed = 1, seam = true }) {
  const c = cv(w, h), x = c.getContext('2d'), cx = w / 2;
  const shape = () => { x.beginPath(); x.roundRect(8, 6, w - 16, h - 12, Math.min(w, h) * 0.32); };
  shape(); x.fillStyle = fill; x.fill();
  x.save(); x.clip(); const r = rng(seed);
  for (let i = 0; i < 6; i++) { x.beginPath(); const yy = 14 + r() * (h - 40); x.moveTo(6, yy); x.quadraticCurveTo(cx, yy + 10 + r() * 8, w - 6, yy + r() * 6); x.strokeStyle = `rgba(0,0,0,${0.14 + r() * 0.1})`; x.lineWidth = 4; x.stroke(); }
  if (seam) { x.beginPath(); x.moveTo(cx, 10); x.lineTo(cx, h - 10); x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 3; x.stroke(); }
  x.restore();
  shape(); ink(x, 6);
  if (cuff) { x.beginPath(); x.roundRect(6, h - 56, w - 12, 36, 10); x.fillStyle = cuffCol; x.fill(); ink(x, 5); }
  if (glove) { x.beginPath(); x.arc(cx, h - 26, w * 0.46, 0, 7); x.fillStyle = '#2f3438'; x.fill(); ink(x, 6); x.strokeStyle = '#555d63'; x.lineWidth = 4; for (const s of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx + s * 9, h - 20); x.lineTo(cx + s * 11, h - 4); x.stroke(); } }
  shadeAtop(x, w, h, { hi: 0.2, lo: 0.3 }); grain(x, w, h, seed + 3, 0.05);
  return c;
}
export function paintUpperArm() { const w = 78, h = 150; return { tex: tex(limbTexture(w, h, { fill: COAT, seed: 41, seam: true })), w: w / PPM, h: h / PPM, ax: 0.5, ay: 0.93 }; }
export function paintForeArm() { const w = 72, h = 150; return { tex: tex(limbTexture(w, h, { fill: COAT, cuff: true, cuffCol: '#2e3a44', glove: true, seed: 43 })), w: w / PPM, h: h / PPM, ax: 0.5, ay: 0.9 }; }
export function paintThigh() { const w = 92, h = 200; return { tex: tex(limbTexture(w, h, { fill: PANTS, seed: 45 })), w: w / PPM, h: h / PPM, ax: 0.5, ay: 0.95 }; }
export function paintShin() {
  const w = 100, h = 215, c = cv(w, h), x = c.getContext('2d'), cx = w / 2;
  const pant = () => { x.beginPath(); x.roundRect(14, 6, w - 28, 128, 22); }; pant(); x.fillStyle = PANTS; x.fill(); ink(x, 6);
  x.beginPath(); x.roundRect(10, 94, w - 20, 34, 10); x.fillStyle = '#35495a'; x.fill(); ink(x, 5);   // gaiter
  // boot
  const boot = () => { x.beginPath(); x.moveTo(10, 120); x.lineTo(w - 10, 120); x.lineTo(w - 6, 176); x.quadraticCurveTo(w + 2, 196, w - 14, 204); x.lineTo(14, 204); x.quadraticCurveTo(-2, 196, 6, 176); x.closePath(); };
  boot(); x.fillStyle = BOOT; x.fill(); x.save(); x.clip();
  x.fillStyle = BOOT_D; x.fillRect(0, 186, w, 30);  // sole
  const r = rng(77); for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(60,36,14,${0.3 + r() * 0.3})`; x.beginPath(); x.arc(r() * w, 130 + r() * 70, 3 + r() * 6, 0, 7); x.fill(); }
  x.restore(); boot(); ink(x, 6);
  x.beginPath(); x.roundRect(cx - 26, 168, 52, 22, 10); x.fillStyle = '#7b5230'; x.fill(); ink(x, 4);  // toe cap
  for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(cx - 14, 128 + i * 11); x.lineTo(cx + 14, 128 + i * 11); x.strokeStyle = '#e8dcc0'; x.lineWidth = 4; x.stroke(); }
  shadeAtop(x, w, h, { hi: 0.18, lo: 0.32 }); grain(x, w, h, 51, 0.05);
  return { tex: tex(c), w: w / PPM, h: h / PPM, ax: 0.5, ay: 0.97 };
}

export function paintJar() {
  const W = 120, H = 150, c = cv(W, H), x = c.getContext('2d');
  x.beginPath(); x.roundRect(20, 34, 80, 108, 22); x.fillStyle = '#F2A81C'; x.fill();
  const g = x.createLinearGradient(20, 34, 100, 142); g.addColorStop(0, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(160,70,0,.5)'); x.fillStyle = g; x.fill(); ink(x, 6);
  x.beginPath(); x.roundRect(14, 18, 92, 26, 8); x.fillStyle = '#C7433B'; x.fill(); ink(x, 5);
  x.beginPath(); x.roundRect(30, 70, 60, 46, 6); x.fillStyle = '#F6EEDD'; x.fill(); ink(x, 4);
  x.fillStyle = '#7a4a10'; x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.fillText('HONEY', 60, 92);
  x.beginPath(); x.ellipse(60, 104, 11, 8, 0, 0, 7); x.fillStyle = '#F2A81C'; x.fill(); x.fillStyle = '#222'; x.fillRect(54, 100, 12, 3);
  x.beginPath(); x.ellipse(46, 50, 6, 18, 0.3, 0, 7); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
  return { tex: tex(c), w: W / PPM, h: H / PPM, ax: 0.5, ay: 0.5 };
}

// =====================================================================================
//  BEAR  (front view)
// =====================================================================================
const FUR = '#6B4A31', FUR_D = '#46301f', FUR_L = '#8E6945', MUZ = '#B58B5E';
function furFill(x, w, h, ptsFn, { base = FUR, dark = FUR_D, light = FUR_L, seed = 1, strokes = 520, dir = Math.PI / 2 } = {}) {
  x.beginPath(); ptsFn(); x.fillStyle = base; x.fill();
  x.save(); x.clip(); const r = rng(seed);
  for (let i = 0; i < strokes; i++) {
    const px = r() * w, py = r() * h, a = dir + (r() - 0.5) * 0.9, l = 10 + r() * 22;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.3) * l * 0.5, py + Math.sin(a + 0.3) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.strokeStyle = r() > 0.5 ? dark : light; x.globalAlpha = 0.18 + r() * 0.3; x.lineWidth = 2 + r() * 3; x.stroke();
  }
  x.globalAlpha = 1; x.restore();
}

export function paintBearHead(expr = 'grumpy') {
  const W = 360, H = 340, c = cv(W, H), x = c.getContext('2d'), cx = W / 2, cy = 190;
  const r = rng(7);
  // ears
  for (const s of [-1, 1]) {
    furFill(x, W, H, () => { smoothPath(x, ellipsePts(cx + s * 104, cy - 100, 44, 44, 18)); }, { seed: 3 + s });
    x.beginPath(); smoothPath(x, ellipsePts(cx + s * 104, cy - 100, 44, 44, 18)); ink(x, 7);
    x.beginPath(); x.ellipse(cx + s * 104, cy - 98, 24, 24, 0, 0, 7); x.fillStyle = '#c99a7a'; x.fill(); ink(x, 4);
  }
  // head fur
  const hp = furPts(cx, cy, 142, 118, rng(5), { spikes: 34, len: 0.1 });
  furFill(x, W, H, () => pathFrom(x, hp), { seed: 8, strokes: 700, dir: Math.PI / 2 });
  x.beginPath(); pathFrom(x, hp); ink(x, 8);
  // muzzle
  x.beginPath(); smoothPath(x, ellipsePts(cx, cy + 52, 78, 58, 24)); x.fillStyle = MUZ; x.fill();
  shadeAtop(x, W, H, { hi: 0.12, lo: 0.1 });
  x.beginPath(); smoothPath(x, ellipsePts(cx, cy + 52, 78, 58, 24)); ink(x, 6);
  // nose
  x.beginPath(); x.moveTo(cx - 36, cy + 6); x.quadraticCurveTo(cx, cy - 12, cx + 36, cy + 6); x.quadraticCurveTo(cx + 30, cy + 40, cx, cy + 44); x.quadraticCurveTo(cx - 30, cy + 40, cx - 36, cy + 6); x.fillStyle = '#17110e'; x.fill(); ink(x, 5);
  x.beginPath(); x.ellipse(cx - 12, cy + 8, 12, 5, -0.3, 0, 7); x.fillStyle = 'rgba(255,255,255,.5)'; x.fill();

  const eyes = (o = {}) => {
    const { w = 15, h = 13, tilt = 0.35, px = 0, spiral = false, closed = false, big = false, narrow = false } = o;
    for (const s of [-1, 1]) {
      const ex = cx + s * 58, ey = cy - 30;
      if (closed) { x.beginPath(); x.arc(ex, ey + 8, 18, 1.15 * Math.PI, 1.85 * Math.PI); x.lineWidth = 8; x.strokeStyle = OUT; x.stroke(); continue; }
      if (spiral) { x.beginPath(); x.arc(ex, ey, 24, 0, 7); x.fillStyle = '#f1e8d0'; x.fill(); ink(x, 5); x.beginPath(); for (let a = 0; a < 18; a += 0.2) x.lineTo(ex + Math.cos(a) * a * 1.2, ey + Math.sin(a) * a * 1.2); x.strokeStyle = '#222'; x.lineWidth = 4; x.stroke(); continue; }
      if (big) { x.beginPath(); x.ellipse(ex, ey, 30, 34, 0, 0, 7); x.fillStyle = '#17110e'; x.fill(); ink(x, 5); for (const [dx, dy, rr] of [[-8, -10, 11], [8, 8, 5]]) { x.beginPath(); x.arc(ex + dx, ey + dy, rr, 0, 7); x.fillStyle = '#fff'; x.fill(); } continue; }
      x.beginPath(); x.ellipse(ex, ey, w + 4, narrow ? 8 : h + 4, 0, 0, 7); x.fillStyle = '#f1e8d0'; x.fill(); ink(x, 5);
      x.beginPath(); x.arc(ex + px, ey + 1, narrow ? 7 : 9, 0, 7); x.fillStyle = '#17110e'; x.fill(); x.beginPath(); x.arc(ex + px - 3, ey - 3, 3, 0, 7); x.fillStyle = '#fff'; x.fill();
      x.save(); x.translate(ex, ey - 28); x.rotate(s * tilt); x.beginPath(); x.moveTo(-26, 0); x.lineTo(26, 0); x.lineWidth = 15; x.lineCap = 'round'; x.strokeStyle = FUR_D; x.stroke(); x.restore();
    }
  };
  const mouthLine = () => { x.beginPath(); x.moveTo(cx, cy + 44); x.lineTo(cx, cy + 66); x.moveTo(cx - 44, cy + 70); x.quadraticCurveTo(cx, cy + 96, cx + 44, cy + 70); x.lineWidth = 7; x.strokeStyle = OUT; x.stroke(); };
  const maw = (open = 1, drool = true) => {
    const top = cy + 62, bot = cy + 62 + 90 * open;
    x.beginPath(); x.moveTo(cx - 74, top); x.quadraticCurveTo(cx, top - 14, cx + 74, top); x.quadraticCurveTo(cx + 66, bot + 12, cx, bot + 20); x.quadraticCurveTo(cx - 66, bot + 12, cx - 74, top); x.closePath();
    x.fillStyle = '#4a0e12'; x.fill(); ink(x, 7);
    x.beginPath(); x.ellipse(cx, bot - 4, 40, 20 * open + 6, 0, 0, Math.PI); x.fillStyle = '#E8738A'; x.fill();
    x.fillStyle = '#f8f2e2';
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 58, top + 2); x.lineTo(cx + s * 46, top + 40 * open + 6); x.lineTo(cx + s * 34, top + 2); x.fill(); ink(x, 3); x.beginPath(); x.moveTo(cx + s * 40, bot + 6); x.lineTo(cx + s * 30, bot - 26 * open - 2); x.lineTo(cx + s * 20, bot + 6); x.fill(); ink(x, 3); }
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 22, top + 2); x.lineTo(cx + s * 16, top + 18 * open + 4); x.lineTo(cx + s * 10, top + 2); x.fill(); }
    if (drool) { x.beginPath(); x.moveTo(cx + 54, bot + 8); x.quadraticCurveTo(cx + 62, bot + 52, cx + 52, bot + 66); x.quadraticCurveTo(cx + 44, bot + 40, cx + 46, bot + 12); x.fillStyle = 'rgba(190,225,255,.85)'; x.fill(); ink(x, 3); }
  };

  if (expr === 'grumpy') { eyes({ tilt: 0.4 }); mouthLine(); }
  else if (expr === 'sneak') { eyes({ narrow: true, tilt: 0.55, px: 4 }); mouthLine(); }
  else if (expr === 'roar') { maw(1, true); eyes({ w: 17, h: 11, tilt: 0.65 }); }
  else if (expr === 'chase') { maw(0.55, true); eyes({ w: 15, h: 12, tilt: 0.6 }); }
  else if (expr === 'dazed') {
    eyes({ spiral: true });
    x.beginPath(); x.moveTo(cx - 40, cy + 70); x.quadraticCurveTo(cx, cy + 88, cx + 40, cy + 70); x.lineWidth = 7; x.strokeStyle = OUT; x.stroke();
    x.beginPath(); x.roundRect(cx - 20, cy + 76, 40, 62, 18); x.fillStyle = '#E8738A'; x.fill(); ink(x, 6); x.beginPath(); x.moveTo(cx, cy + 82); x.lineTo(cx, cy + 124); x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.3)'; x.stroke();
  } else if (expr === 'happy') {
    eyes({ closed: true }); mouthLine();
    x.beginPath(); x.ellipse(cx, cy + 40, 40, 20, 0, 0, 7); x.fillStyle = '#F2A81C'; x.fill();  // honey on the snout
    for (const [dx, dy] of [[-40, 90], [30, 98], [-6, 106]]) { x.beginPath(); x.ellipse(cx + dx, cy + dy, 14, 24, 0, 0, 7); x.fillStyle = '#F2A81C'; x.fill(); ink(x, 4); }
    x.beginPath(); x.roundRect(cx - 24, cy + 74, 48, 40, 18); x.fillStyle = '#E8738A'; x.fill(); ink(x, 5);
  } else if (expr === 'plead') {
    eyes({ big: true }); x.beginPath(); x.moveTo(cx - 40, cy + 82); x.quadraticCurveTo(cx, cy + 66, cx + 40, cy + 82); x.lineWidth = 7; x.strokeStyle = OUT; x.stroke();
  }
  grain(x, W, H, 61, 0.04);
  return { tex: tex(c), w: W / PPM, h: H / PPM, ax: 0.5, ay: 0.3 };
}

export function paintBearBody() {
  const W = 620, H = 560, c = cv(W, H), x = c.getContext('2d'), cx = W / 2;
  // shoulder hump behind head + torso mass
  const pts = furPts(cx, 300, 290, 250, rng(12), { spikes: 52, len: 0.075 });
  furFill(x, W, H, () => pathFrom(x, pts), { seed: 14, strokes: 1900, dir: Math.PI * 0.5 });
  x.beginPath(); pathFrom(x, pts); ink(x, 9);
  // lighter chest / belly
  x.save(); x.beginPath(); pathFrom(x, pts); x.clip();
  const ch = x.createRadialGradient(cx, 380, 20, cx, 380, 190); ch.addColorStop(0, 'rgba(168,128,88,.75)'); ch.addColorStop(1, 'rgba(168,128,88,0)'); x.fillStyle = ch; x.fillRect(0, 0, W, H);
  const r = rng(99); for (let i = 0; i < 160; i++) { const px = cx + (r() - 0.5) * 300, py = 300 + r() * 240, a = Math.PI / 2 + (r() - 0.5) * 1.1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 28, py + Math.sin(a) * 28); x.strokeStyle = 'rgba(205,165,120,.45)'; x.lineWidth = 3; x.stroke(); }
  x.restore();
  // scar + muddy streaks
  x.beginPath(); x.moveTo(cx + 120, 180); x.lineTo(cx + 168, 250); x.moveTo(cx + 138, 172); x.lineTo(cx + 184, 238); x.strokeStyle = 'rgba(230,200,170,.55)'; x.lineWidth = 6; x.stroke();
  shadeAtop(x, W, H, { hi: 0.14, lo: 0.4 });
  return { tex: tex(c), w: W / PPM, h: H / PPM, ax: 0.5, ay: 0.05 };
}

function paintLegTexture(w, h, { paw = true, seed = 3, clawLen = 26 }) {
  const c = cv(w, h), x = c.getContext('2d'), cx = w / 2, r = rng(seed);
  const limb = () => { x.beginPath(); x.moveTo(cx - w * 0.3, 6); x.quadraticCurveTo(cx - w * 0.5, h * 0.45, cx - w * 0.44, h * 0.78); x.quadraticCurveTo(cx - w * 0.5, h - 22, cx - w * 0.3, h - 6); x.lineTo(cx + w * 0.3, h - 6); x.quadraticCurveTo(cx + w * 0.5, h - 22, cx + w * 0.44, h * 0.78); x.quadraticCurveTo(cx + w * 0.5, h * 0.45, cx + w * 0.3, 6); x.closePath(); };
  furFill(x, w, h, limb, { seed, strokes: 420 });
  x.beginPath(); limb(); ink(x, 8);
  if (paw) {
    // claws
    for (let i = -2; i <= 2; i++) { const px = cx + i * (w * 0.15), py = h - 12; x.beginPath(); x.moveTo(px - 11, py); x.quadraticCurveTo(px - 9, py + clawLen, px + 4, py + clawLen + 10); x.quadraticCurveTo(px + 11, py + clawLen * 0.4, px + 11, py); x.closePath(); x.fillStyle = '#EDE2C8'; x.fill(); ink(x, 4); }
    // toe lines
    for (let i = -1; i <= 1; i += 2) { x.beginPath(); x.moveTo(cx + i * w * 0.075, h - 62); x.lineTo(cx + i * w * 0.075, h - 14); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 5; x.stroke(); }
  }
  shadeAtop(x, w, h, { hi: 0.12, lo: 0.36 });
  return c;
}
export function paintBearArm() { const w = 190, h = 330; return { tex: tex(paintLegTexture(w, h, { seed: 21 })), w: w / PPM, h: h / PPM, ax: 0.5, ay: 0.95 }; }
export function paintBearLeg() { const w = 210, h = 250; return { tex: tex(paintLegTexture(w, h, { seed: 23, clawLen: 20 })), w: w / PPM, h: h / PPM, ax: 0.5, ay: 0.9 }; }

// =====================================================================================
//  small FX sprites
// =====================================================================================
export function paintBang() {
  const W = 130, H = 190, c = cv(W, H), x = c.getContext('2d');
  x.beginPath(); x.moveTo(40, 8); x.lineTo(92, 8); x.lineTo(80, 120); x.lineTo(52, 120); x.closePath(); x.fillStyle = '#FFD32A'; x.fill(); ink(x, 9);
  x.beginPath(); x.arc(66, 156, 20, 0, 7); x.fillStyle = '#FFD32A'; x.fill(); ink(x, 9);
  x.beginPath(); x.moveTo(52, 22); x.lineTo(60, 100); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 7; x.stroke();
  return { tex: tex(c), w: 0.34, h: 0.5, ax: 0.5, ay: 0.05 };
}
export function paintStar() {
  const c = cv(110, 110), x = c.getContext('2d'); x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 22 : 48; x.lineTo(55 + Math.cos(a) * rr, 55 + Math.sin(a) * rr); }
  x.closePath(); x.fillStyle = '#FFE14A'; x.fill(); ink(x, 7); return { tex: tex(c), w: 0.26, h: 0.26, ax: 0.5, ay: 0.5 };
}
export function paintPuff(seed = 1) {
  const c = cv(200, 200), x = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(100 + (r() - 0.5) * 90, 100 + (r() - 0.5) * 70, 34 + r() * 24, 0, 7); x.fillStyle = 'rgba(214,206,190,.95)'; x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(70,60,50,.7)'; x.stroke(); }
  for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(100 + (r() - 0.5) * 80, 96 + (r() - 0.5) * 60, 26 + r() * 20, 0, 7); x.fillStyle = 'rgba(238,232,220,.95)'; x.fill(); }
  return tex(c);
}
export function paintSplash() {
  const c = cv(256, 200), x = c.getContext('2d');
  x.fillStyle = 'rgba(120,150,150,.9)'; x.strokeStyle = 'rgba(30,40,40,.85)'; x.lineWidth = 6;
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI, l = 70 + ((i * 37) % 50), px = 128 + Math.cos(a) * 20, py = 180; x.beginPath(); x.moveTo(px - 12, py); x.quadraticCurveTo(128 + Math.cos(a) * l * 1.1, 180 + Math.sin(a) * l * 1.8, 128 + Math.cos(a) * l * 1.2, 180 + Math.sin(a) * l * 1.3); x.quadraticCurveTo(px + 12, py - 10, px + 12, py); x.fill(); x.stroke(); }
  return tex(c);
}

// =====================================================================================
//  environment textures
// =====================================================================================
export function paintBark() {
  const W = 256, H = 512, c = cv(W, H), x = c.getContext('2d'), r = rng(4);
  x.fillStyle = '#4a3828'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { const px = r() * W, w = 6 + r() * 14, l = 60 + r() * 220, py = r() * H; x.fillStyle = `rgba(${r() > 0.5 ? '20,12,8' : '110,86,60'},${0.25 + r() * 0.35})`; x.beginPath(); x.roundRect(px, py, w, l, 4); x.fill(); }
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(80,110,60,${r() * 0.35})`; x.beginPath(); x.ellipse(r() * W, r() * H, 8 + r() * 14, 12 + r() * 30, 0, 0, 7); x.fill(); }
  const t = tex(c, { repeat: true }); return t;
}
export function paintFern() {
  const S = 256, c = cv(S, S), x = c.getContext('2d'), r = rng(8);
  const frond = (ang, len, col) => {
    x.save(); x.translate(S / 2, S - 6); x.rotate(ang); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(10, -len * 0.5, 0, -len); x.lineWidth = 4; x.strokeStyle = '#2c4a22'; x.stroke();
    for (let i = 1; i < 22; i++) { const t = i / 22, yy = -len * t, ll = 38 * Math.sin(Math.PI * (0.1 + 0.9 * (1 - t))) + 6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, yy); x.quadraticCurveTo(s * ll * 0.6, yy - 10, s * ll, yy - 4 + 8 * t); x.quadraticCurveTo(s * ll * 0.5, yy + 4, 0, yy + 2); x.fillStyle = col; x.fill(); } }
    x.restore();
  };
  for (let i = 0; i < 7; i++) frond(-1.2 + (i / 6) * 2.4 + (r() - 0.5) * 0.2, 150 + r() * 60, `hsl(${100 + r() * 24},${42 + r() * 12}%,${24 + r() * 14}%)`);
  return tex(c);
}
export function paintGrass() {
  const S = 256, c = cv(S, S), x = c.getContext('2d'), r = rng(9);
  for (let i = 0; i < 46; i++) { const bx = 20 + r() * 216, h = 80 + r() * 150, lean = (r() - 0.5) * 70; x.beginPath(); x.moveTo(bx - 5, S); x.quadraticCurveTo(bx, S - h * 0.6, bx + lean, S - h); x.quadraticCurveTo(bx + 4, S - h * 0.55, bx + 5, S); x.fillStyle = `hsl(${70 + r() * 40},${35 + r() * 20}%,${22 + r() * 22}%)`; x.fill(); }
  return tex(c);
}
export function paintLeaf(hue = 28) {
  const c = cv(96, 96), x = c.getContext('2d');
  const leaf = [[0, -42], [8, -22], [26, -30], [20, -6], [40, -4], [22, 12], [28, 28], [6, 22], [2, 42], [-2, 42], [-6, 22], [-28, 28], [-22, 12], [-40, -4], [-20, -6], [-26, -30], [-8, -22]];
  x.translate(48, 50); pathFrom(x, leaf); x.fillStyle = `hsl(${hue},80%,48%)`; x.fill(); x.lineWidth = 3; x.strokeStyle = `hsl(${hue},80%,24%)`; x.stroke();
  x.beginPath(); x.moveTo(0, -36); x.lineTo(0, 44); x.moveTo(0, -10); x.lineTo(-20, -20); x.moveTo(0, -10); x.lineTo(20, -20); x.strokeStyle = `hsl(${hue},70%,28%)`; x.lineWidth = 2; x.stroke();
  return tex(c);
}
export function paintSoft(color = '255,255,255') {
  const S = 256, c = cv(S, S), x = c.getContext('2d'), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, `rgba(${color},1)`); g.addColorStop(0.5, `rgba(${color},0.35)`); g.addColorStop(1, `rgba(${color},0)`); x.fillStyle = g; x.fillRect(0, 0, S, S);
  return tex(c);
}
export function paintRing() {
  const S = 128, c = cv(S, S), x = c.getContext('2d'); x.beginPath(); x.ellipse(64, 64, 52, 52, 0, 0, 7); x.lineWidth = 6; x.strokeStyle = 'rgba(215,230,240,.9)'; x.stroke();
  return tex(c);
}

// layered misty mountains (alpha PNG-like canvas); layer 0 = far/pale
export function paintMountains(layer = 0) {
  const W = 2048, H = 512, c = cv(W, H), x = c.getContext('2d'), r = rng(30 + layer);
  const cols = ['#9db0bf', '#7f97a6', '#5f7a86'][layer];
  x.beginPath(); x.moveTo(0, H);
  let y = 250 - layer * 40;
  for (let px = 0; px <= W; px += 8) { y = 230 - layer * 40 + Math.sin(px * 0.006 + layer) * 70 + Math.sin(px * 0.017 + layer * 2) * 34 + Math.sin(px * 0.05) * 10 + (r() - 0.5) * 6; x.lineTo(px, y); }
  x.lineTo(W, H); x.closePath(); x.fillStyle = cols; x.fill();
  // snow caps
  x.save(); x.clip(); x.fillStyle = 'rgba(240,246,250,.85)';
  for (let px = 0; px < W; px += 8) { const yy = 230 - layer * 40 + Math.sin(px * 0.006 + layer) * 70 + Math.sin(px * 0.017 + layer * 2) * 34 + Math.sin(px * 0.05) * 10; if (yy < 215 - layer * 20) { x.beginPath(); x.moveTo(px, yy); x.lineTo(px + 10, yy + 26 + r() * 30); x.lineTo(px - 10, yy + 22 + r() * 22); x.fill(); } }
  // conifer ridge in front
  x.fillStyle = ['#7a919d', '#5d7783', '#445e68'][layer];
  for (let px = 0; px < W; px += 9) { const base = 330 - layer * 12 + Math.sin(px * 0.01) * 14, h = 36 + r() * 40; x.beginPath(); x.moveTo(px, base + 80); x.lineTo(px + 5, base - h); x.lineTo(px + 10, base + 80); x.fill(); }
  x.restore();
  const g = x.createLinearGradient(0, 100, 0, H); g.addColorStop(0, 'rgba(190,206,214,0)'); g.addColorStop(0.7, 'rgba(190,206,214,.8)'); g.addColorStop(1, 'rgba(190,206,214,1)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  return tex(c, { aniso: 4 });
}

export function paintSign() {
  const W = 512, H = 400, c = cv(W, H), x = c.getContext('2d'), r = rng(2);
  x.fillStyle = '#6b4a2a'; x.beginPath(); x.roundRect(8, 8, W - 16, H - 16, 22); x.fill();
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${r() > 0.5 ? '30,18,8' : '150,110,70'},${0.15 + r() * 0.2})`; x.fillRect(r() * W, r() * H, 60 + r() * 120, 3 + r() * 3); }
  x.beginPath(); x.roundRect(26, 26, W - 52, H - 52, 14); x.fillStyle = '#F2E4C0'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#2a1a10'; x.stroke();
  x.fillStyle = '#C5322D'; x.fillRect(26, 26, W - 52, 92); x.fillStyle = '#fff'; x.font = 'bold 66px "Helvetica Neue", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('WARNING', W / 2, 100);
  x.fillStyle = '#2a1a10'; x.font = 'bold 54px "Helvetica Neue", Arial, sans-serif'; x.fillText('BEAR COUNTRY', W / 2, 186);
  // paw
  x.fillStyle = '#2a1a10'; x.beginPath(); x.ellipse(W / 2 - 70, 284, 40, 34, 0, 0, 7); x.fill();
  for (const [dx, dy] of [[-48, -38], [-16, -52], [16, -52], [48, -38]]) { x.beginPath(); x.ellipse(W / 2 - 70 + dx * 0.9, 284 + dy * 0.9, 12, 16, dx * 0.01, 0, 7); x.fill(); }
  x.font = 'bold 30px "Helvetica Neue", Arial, sans-serif'; x.textAlign = 'left'; x.fillText('Keep food sealed.', W / 2 - 10, 270); x.fillText('Stay calm. Do NOT run.', W / 2 - 10, 312);
  // claw scratches
  x.strokeStyle = 'rgba(40,20,10,.85)'; x.lineWidth = 9; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(330 + i * 28, 130); x.lineTo(380 + i * 28, 380); x.stroke(); }
  x.strokeStyle = 'rgba(255,240,200,.8)'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(328 + i * 28, 130); x.lineTo(378 + i * 28, 380); x.stroke(); }
  return tex(c);
}

export function paintMoose() {
  const W = 360, H = 360, c = cv(W, H), x = c.getContext('2d');
  x.fillStyle = '#2f2a28'; x.strokeStyle = '#17120f'; x.lineWidth = 5;
  const body = [[90, 150], [220, 140], [270, 190], [262, 270], [236, 270], [228, 210], [130, 214], [124, 270], [100, 270], [96, 200]];
  pathFrom(x, body); x.fill();
  x.beginPath(); x.moveTo(236, 150); x.quadraticCurveTo(290, 110, 300, 70); x.lineTo(332, 84); x.quadraticCurveTo(334, 130, 262, 190); x.closePath(); x.fill();
  x.beginPath(); x.ellipse(322, 96, 38, 24, 0.5, 0, 7); x.fill();  // long snout
  for (const s of [0, 1]) { x.beginPath(); x.moveTo(298 - s * 22, 58); x.lineTo(278 - s * 44, 16); for (let i = 0; i < 4; i++) { x.lineTo(268 - s * 44 - i * 12, 24 + i * 10); x.lineTo(284 - s * 44 - i * 12, 28 + i * 10); } x.lineWidth = 11; x.stroke(); }
  x.fillStyle = '#c9b68a'; x.beginPath(); x.arc(310, 82, 5, 0, 7); x.fill();
  return { tex: tex(c), w: 3.0, h: 3.0, ax: 0.5, ay: 0.25 };
}
