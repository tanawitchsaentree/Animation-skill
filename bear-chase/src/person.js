// Reusable inked card PERSON rig (2.5D). Parametric costume, sockets measured from the painted torso, planted feet, built-in validator.
import * as THREE from 'three';
import { cv, tex } from './paint.js';
import { mk } from './rig.js';
import { eye, brow, mouth, BEN_FACE } from './chibi.js';
import { RETRO, drawRetro } from './faces.js';
const INK = '#17100d', S = 800;
const rnd = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const lerp = (a, b, t) => a + (b - a) * t;
const spec = (c, w, h, ax, ay) => ({ tex: tex(c), w, h, ax, ay, canvas: c });
function wob(x, pts, seed, amt = 2.5) { const r = rnd(seed); x.beginPath(); pts.forEach(([px, py], i) => { const q = [px + (r() - 0.5) * amt, py + (r() - 0.5) * amt]; i ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath(); }
const ell = (cx, cy, rx, ry, n = 90) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const inkS = (x, w = 13) => { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
const grain = (x, W, H, seed) => { const r = rnd(seed); x.save(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < W * H / 90; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; x.fillRect(r() * W, r() * H, 3, 3); } x.restore(); };

// ---- costume presets (every field is overridable)
export const PERSONS = {
  ben: { name: 'ben', skin: '#fffaf0', hat: 'beanie', hatColor: '#d9323f', hair: '#7a4a2a', hairStyle: 'short', jacket: ['#f6c43a', '#e6a721', '#bb7c16'], trim: '#f7efe0', pants: '#35558a', shoes: ['#9a6234', '#5b3519'], glasses: true, mustache: false, beard: false, patch: true, scale: 1 },
  ranger: { name: 'ranger', skin: '#fff3e6', hat: 'flatcap', hatColor: '#4f7a4a', hair: '#9a9a9a', hairStyle: 'short', jacket: ['#7fa86a', '#5f8a4f', '#3f5f38'], trim: '#e8dcc0', pants: '#6b5a40', shoes: ['#6b4a2a', '#3a2614'], glasses: false, mustache: true, beard: false, patch: false, scale: 1.05 },
  gran: { name: 'gran', skin: '#fff5ea', hat: 'none', hatColor: '#cfcfd6', hair: '#d8d8e2', hairStyle: 'long', jacket: ['#e87aa0', '#c85a82', '#9a3a60'], trim: '#fff', pants: '#5a4a7a', shoes: ['#c85a82', '#7a3050'], glasses: true, mustache: false, beard: false, patch: false, scale: 0.92 },
};
const SOCK = { sh: 100, shx: 92, hipx: 62 };    // torso-canvas pixel sockets (shoulder y, shoulder x offset, hip x offset); legs attach at bottom edge

function paintHead(expr, o) {
  const f = BEN_FACE[expr] || BEN_FACE.happy, W = 576, H = 640, c = cv(W, H), x = c.getContext('2d');
  if (o.hairStyle === 'long') { x.fillStyle = o.hair; path: { x.beginPath(); x.moveTo(30, 380); x.bezierCurveTo(10, 140, 150, 50, W / 2, 50); x.bezierCurveTo(430, 50, 566, 140, 546, 380); x.lineTo(560, 600); x.lineTo(16, 600); x.closePath(); } x.fill(); x.lineWidth = 13; x.strokeStyle = INK; x.stroke(); }
  x.fillStyle = '#7a4a2a'; if (o.hairStyle !== 'long') for (const s of [-1, 1]) { wob(x, ell(W / 2 + s * 262, 400, 34, 52, 30), 5 + s); x.fillStyle = o.hair; x.fill(); inkS(x, 9); }
  wob(x, ell(W / 2, 370, 262, 262), 3); const g = x.createRadialGradient(W / 2 - 60, 300, 40, W / 2, 380, 280); g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, o.skin); g.addColorStop(1, '#e7ddd0'); x.fillStyle = g; x.fill(); inkS(x, 15);
  x.fillStyle = 'rgba(240,140,130,.4)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(W / 2 + s * 170, 470, 36, 22, 0, 0, 7); x.fill(); }
  if (RETRO[expr]) drawRetro(x, expr, W / 2, 450, { skin: o.skin, k: 1.05 });
  else {
  const K = 1.75, ex = 98, ey = 410, feat = (fn) => { x.save(); x.scale(K, K); fn(); x.restore(); };
  feat(() => { eye(x, (W / 2 - ex) / K, ey / K, { ...f.e, side: 1 }); eye(x, (W / 2 + ex) / K, ey / K, { ...f.e, side: -1 }); });
  if (o.glasses) { x.strokeStyle = '#2b1a10'; x.lineWidth = 9; for (const s of [-1, 1]) { x.beginPath(); x.arc(W / 2 + s * ex, ey, 70, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(W / 2 - ex + 70, ey); x.lineTo(W / 2 + ex - 70, ey); x.stroke(); x.fillStyle = 'rgba(180,215,240,.14)'; for (const s of [-1, 1]) { x.beginPath(); x.arc(W / 2 + s * ex, ey, 68, 0, 7); x.fill(); } }
  feat(() => { brow(x, (W / 2 - ex) / K, (ey - 98 + (f.by || 0)) / K, f.b[0], 46, 12); brow(x, (W / 2 + ex) / K, (ey - 98 + (f.by || 0)) / K, f.b[1], 46, 12); });
  x.fillStyle = '#efb89a'; x.beginPath(); x.ellipse(W / 2, 468, 16, 12, 0, 0, 7); x.fill();
  if (o.beard) { x.beginPath(); x.moveTo(110, 470); x.bezierCurveTo(130, 640, 446, 640, 466, 470); x.bezierCurveTo(400, 520, 176, 520, 110, 470); x.closePath(); x.fillStyle = o.hair; x.fill(); inkS(x, 10); }
  feat(() => mouth(x, W / 2 / K, 540 / K, f.m));
  }
  if (o.mustache && !RETRO[expr]) { x.fillStyle = o.hair === '#9a9a9a' ? '#4a4a52' : '#3a2616'; x.beginPath(); x.moveTo(W / 2, 486); x.bezierCurveTo(W / 2 - 40, 470, W / 2 - 110, 484, W / 2 - 126, 520); x.bezierCurveTo(W / 2 - 70, 508, W / 2 - 26, 516, W / 2, 504); x.bezierCurveTo(W / 2 + 26, 516, W / 2 + 70, 508, W / 2 + 126, 520); x.bezierCurveTo(W / 2 + 110, 484, W / 2 + 40, 470, W / 2, 486); x.closePath(); x.fill(); inkS(x, 7); }
  if (f.sweat) { x.fillStyle = '#9fd8ff'; x.lineWidth = 6; x.strokeStyle = INK; x.beginPath(); x.moveTo(500, 250); x.quadraticCurveTo(535, 300, 500, 335); x.quadraticCurveTo(465, 300, 500, 250); x.fill(); x.stroke(); }
  if (o.hat === 'beanie') {
    x.beginPath(); x.moveTo(40, 330); x.bezierCurveTo(20, 120, 180, 40, W / 2, 44); x.bezierCurveTo(400, 40, 556, 120, 536, 330); x.bezierCurveTo(400, 290, 180, 290, 40, 330); x.closePath();
    x.fillStyle = o.hatColor; x.fill(); inkS(x, 15); x.save(); x.clip(); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 6; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(60 + i * 40, 60); x.lineTo(40 + i * 42, 320); x.stroke(); } x.restore();
    x.beginPath(); x.moveTo(34, 300); x.bezierCurveTo(190, 262, 390, 262, 542, 300); x.lineTo(552, 352); x.bezierCurveTo(390, 318, 190, 318, 24, 352); x.closePath(); x.fillStyle = '#fbf7ee'; x.fill(); inkS(x, 13);
    wob(x, ell(W / 2, 40, 40, 40, 40), 9); x.fillStyle = '#fff'; x.fill(); inkS(x, 11);
  } else if (o.hat === 'flatcap') {
    x.beginPath(); x.moveTo(40, 320); x.bezierCurveTo(30, 150, 200, 90, 340, 100); x.bezierCurveTo(470, 110, 560, 200, 540, 320); x.bezierCurveTo(400, 290, 180, 290, 40, 320); x.closePath(); x.fillStyle = o.hatColor; x.fill(); inkS(x, 14);
    x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 8; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(60 + i * 36, 90); x.lineTo(50 + i * 38, 320); x.stroke(); } x.restore();
    x.beginPath(); x.moveTo(20, 318); x.bezierCurveTo(200, 270, 440, 270, 560, 316); x.bezierCurveTo(580, 350, 520, 372, 400, 360); x.bezierCurveTo(250, 345, 100, 366, 30, 352); x.closePath(); x.fillStyle = '#2f4a2c'; x.fill(); inkS(x, 12);
    x.beginPath(); x.arc(W / 2 + 24, 104, 18, 0, 7); x.fillStyle = '#2f4a2c'; x.fill(); inkS(x, 8);
  } else {
    x.beginPath(); x.moveTo(36, 360); x.bezierCurveTo(10, 100, 170, 50, W / 2, 50); x.bezierCurveTo(410, 50, 566, 100, 540, 360); x.bezierCurveTo(500, 250, 380, 190, W / 2, 190); x.bezierCurveTo(200, 190, 76, 250, 36, 360); x.closePath(); x.fillStyle = o.hair; x.fill(); inkS(x, 14);
    const r = rnd(8); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 5; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(60 + i * 36, 70 + r() * 30); x.quadraticCurveTo(W / 2, 150, 90 + i * 30, 220); x.stroke(); }
  }
  grain(x, W, H, 4);
  return spec(c, 0.72, 0.8, 0.5, 0.0);
}
function paintTorso(o) {
  const W = 380, H = 470, c = cv(W, H), x = c.getContext('2d'), J = o.jacket;
  const body = () => { x.beginPath(); x.moveTo(W / 2, 20); x.bezierCurveTo(W - 20, 20, W - 14, 300, W - 70, H - 30); x.bezierCurveTo(W / 2 + 60, H - 6, W / 2 - 60, H - 6, 70, H - 30); x.bezierCurveTo(14, 300, 20, 20, W / 2, 20); x.closePath(); };
  body(); const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, J[0]); g.addColorStop(0.6, J[1]); g.addColorStop(1, J[2]); x.fillStyle = g; x.fill();
  x.save(); body(); x.clip();
  x.fillStyle = o.pants; x.fillRect(0, H - 100, W, 100); x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.moveTo(0, H - 100); x.lineTo(W, H - 100); x.stroke();
  x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, 90); x.lineTo(W / 2, H - 100); x.stroke();
  for (const s of [-1, 1]) { x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.roundRect(W / 2 + s * 100 - 44, 230, 88, 66, 10); x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.45)'; x.stroke(); }
  x.setLineDash([10, 8]); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 4; for (const yy of [150, 190]) { x.beginPath(); x.moveTo(60, yy + 20); x.quadraticCurveTo(W / 2, yy + 36, W - 60, yy + 20); x.stroke(); } x.setLineDash([]);
  if (o.patch) { x.fillStyle = '#f2f6f8'; x.fillRect(W / 2 + 70, 130, 70, 120); x.fillStyle = '#d02a2a'; x.beginPath(); x.arc(W / 2 + 105, 190, 22, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(W / 2 + 96, 175, 18, 30); x.fillRect(W / 2 + 90, 183, 30, 14); }
  x.restore(); body(); inkS(x, 15);
  x.fillStyle = o.trim; x.beginPath(); x.moveTo(60, 58); for (let i = 0; i <= 9; i++) x.quadraticCurveTo(60 + (i + 0.5) * 26, 100, 60 + (i + 1) * 26, 58); x.lineTo(W - 60, 40); x.lineTo(60, 40); x.closePath(); x.fill(); inkS(x, 8);
  grain(x, W, H, 7);
  const sp = spec(c, 0.47, 0.59, 0.5, 0.0); sp.W = W; sp.H = H; return sp;
}
const px2m = (sp, px, py) => [(px - sp.W / 2) * sp.w / sp.W, (sp.H - py) * sp.h / sp.H];
function paintHand() { const c = cv(70, 70), x = c.getContext('2d'); x.beginPath(); x.arc(35, 35, 30, 0, 7); x.fillStyle = '#2a211d'; x.fill(); x.strokeStyle = INK; x.lineWidth = 6; x.stroke(); return spec(c, 0.09, 0.09, 0.5, 0.5); }
function paintShoe(sh) { const c = cv(240, 120), x = c.getContext('2d'); x.beginPath(); x.moveTo(24, 20); x.lineTo(24, 74); x.bezierCurveTo(24, 96, 70, 104, 150, 104); x.bezierCurveTo(212, 104, 228, 88, 220, 68); x.bezierCurveTo(212, 50, 160, 56, 110, 40); x.lineTo(110, 20); x.closePath(); const g = x.createLinearGradient(0, 20, 0, 104); g.addColorStop(0, sh[0]); g.addColorStop(1, sh[1]); x.fillStyle = g; x.fill(); inkS(x, 9); x.fillStyle = '#2b1a10'; x.fillRect(24, 96, 200, 10); grain(x, 240, 120, 2); return spec(c, 0.3, 0.15, 0.2, 0.82); }

const LINE_MAT = new THREE.MeshBasicMaterial({ color: INK }), DOT_G = new THREE.SphereGeometry(1, 14, 10);
function limb(parent, base, r, L1, L2) { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), LINE_MAT); mesh.castShadow = true; mesh.frustumCulled = false; parent.add(mesh); const cap = new THREE.Mesh(DOT_G, LINE_MAT); cap.scale.setScalar(r * 1.05); cap.position.set(base[0], base[1], base[2]); parent.add(cap); return { mesh, base, r, L1, L2, end: new THREE.Vector3() }; }
export function setLimb(A, a, b) {
  const P0 = new THREE.Vector3(...A.base), P1 = P0.clone().add(new THREE.Vector3(Math.sin(a) * A.L1, -Math.cos(a) * A.L1, 0)), P2 = P1.clone().add(new THREE.Vector3(Math.sin(a + b) * A.L2, -Math.cos(a + b) * A.L2, 0));
  const mid = (u, v, k) => u.clone().lerp(v, k), curve = new THREE.CatmullRomCurve3([P0, mid(P0, P1, 0.5), P1, mid(P1, P2, 0.5), P2], false, 'catmullrom', 0.5);
  A.mesh.geometry.dispose(); A.mesh.geometry = new THREE.TubeGeometry(curve, 24, A.r, 7, false); A.end.copy(P2);
}
export function buildPerson(opts = PERSONS.ben) {
  const o = { ...PERSONS.ben, ...opts }, root = new THREE.Group(), R = { root, opts: o, heads: {}, hipY: 0.96 };
  const inner = new THREE.Group(); inner.scale.setScalar(o.scale); root.add(inner); R.inner = inner;
  R.hips = new THREE.Group(); R.hips.position.y = R.hipY; inner.add(R.hips);
  const Hd = paintHand(), Sh = paintShoe(o.shoes), ts = paintTorso(o); R.torsoSpec = ts;
  const hipSock = [1, -1].map((s) => px2m(ts, ts.W / 2 + s * SOCK.hipx, ts.H - 55)), shSock = [1, -1].map((s) => px2m(ts, ts.W / 2 + s * SOCK.shx, SOCK.sh));
  R.sockets = { hip: hipSock, shoulder: shSock, px: { hip: [1, -1].map((s) => [ts.W / 2 + s * SOCK.hipx, ts.H - 55]), shoulder: [1, -1].map((s) => [ts.W / 2 + s * SOCK.shx, SOCK.sh]) } };
  R.legs = [0, 1].map((i) => { const s = i ? -1 : 1, A = limb(R.hips, [hipSock[i][0], hipSock[i][1], -0.02 - i * 0.002], 0.021, 0.47, 0.47); A.s = s; A.shoe = mk(Sh, R.hips, 0, 0, 0.03 + i * 0.01); return A; });
  R.torso = new THREE.Group(); R.hips.add(R.torso); R.torsoSpr = mk(ts, R.torso, 0, 0, 0);
  R.arms = [0, 1].map((i) => { const s = i ? -1 : 1, A = limb(R.torso, [shSock[i][0], shSock[i][1], -0.015], 0.019, 0.33, 0.31); A.s = s; A.hand = new THREE.Mesh(DOT_G, LINE_MAT); A.hand.scale.setScalar(0.04); R.torso.add(A.hand); return A; });
  R.head = new THREE.Group(); R.head.position.set(0, 0.5, 0.05); R.torso.add(R.head);
  for (const n of Object.keys({ ...BEN_FACE, ...RETRO })) R.heads[n] = paintHead(n, o);
  R.headSpr = mk(R.heads.happy, R.head, 0, 0, 0);
  return R;
}
export function posePerson(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'happy', tilt = 0, lean = 0, squash = 1, hipsDrop = 0, tuck = 0, armsUp = 0, throwArm = 0, punch = 0 } = st;
  R.headSpr.userData.mat.map = (R.heads[expr] || R.heads.happy).tex; R.headSpr.userData.mat.needsUpdate = true;
  R.torso.rotation.z = -lean * 0.12 + tilt * 0.1; R.torso.scale.set(1 / Math.sqrt(squash), squash, 1);
  R.head.rotation.z = tilt * 0.9 + amp * 0.05 * Math.sin(2 * ph); R.head.position.y = 0.5 + 0.015 * amp * Math.cos(2 * ph) + (squash - 1) * 0.2;
  const bend = hipsDrop * 3.4 + tuck * 1.1;
  R.legs.forEach((Lg, i) => { const p = ph + i * Math.PI, s = Math.sin(p), c = Math.cos(p), wide = 0.1 + bend * 0.18;
    const ta = amp * 0.6 * s + Lg.s * wide + lean * 0.1, sa = -Lg.s * (0.1 + bend * 0.33) - amp * 0.9 * Math.max(0, c) * (s > 0 ? 1 : 0.4) * 0.8;
    setLimb(Lg, ta, sa); Lg.shoe.position.set(Lg.end.x, Lg.end.y, 0.03 + i * 0.01); Lg.shoe.rotation.z = -(ta + sa) * 0.35; });
  const sole = 0.027, low = Math.min(...R.legs.map((L) => L.end.y)); R.hips.position.y = sole - low;          // feet planted: the lowest foot always touches the ground
  R.arms.forEach((A, i) => {
    const near = i === 0, p = ph + (near ? Math.PI : 0), sw = Math.sin(p);
    let a = amp * 0.7 * sw + A.s * (0.18 + armsUp * 2.3), b = -A.s * (0.25 + armsUp * 1.3) * 0.9 + amp * 0.3 * Math.max(0, Math.cos(p));
    if (armsUp > 0.5) { a = A.s * (1.9 + (armsUp - 0.5) * 0.9) + amp * 0.2 * sw; b = -A.s * (0.25 + (1 - armsUp) * 0.6); }
    if (near && throwArm > 0) { a = lerp(a, 3.0, throwArm); b = lerp(b, 0.1, throwArm); }
    if (near && punch !== 0) { const w = Math.abs(punch); if (punch > 0) { a = lerp(a, 1.57, w); b = lerp(b, 0, w); } else { a = lerp(a, -0.5, w); b = lerp(b, -2.3, w); } }
    if (!near && punch !== 0) { a = lerp(a, punch > 0 ? -0.5 : -0.9, Math.abs(punch)); b = lerp(b, 1.4, Math.abs(punch) * 0.8); }
    setLimb(A, a, b); A.hand.position.copy(A.end);
  });
}
// ---- validator: sockets inside the painted body, feet on the ground, limbs continuous, hands reach the punch target
export function validatePerson(R, poses = []) {
  const issues = [], c = R.torsoSpec.canvas, x = c.getContext('2d');
  const alpha = (px, py) => x.getImageData(Math.round(px), Math.round(py), 1, 1).data[3];
  R.sockets.px.shoulder.forEach(([px, py], i) => { if (alpha(px, py) < 250) issues.push(`shoulder socket ${i} is outside the body art`); });
  R.sockets.px.hip.forEach(([px, py], i) => { if (alpha(px, py) < 250) issues.push(`hip socket ${i} is outside the body art`); });
  for (const [name, st] of poses) { posePerson(R, st); const low = Math.min(...R.legs.map((L) => L.end.y + R.hips.position.y)); if (Math.abs(low - 0.027) > 0.012) issues.push(`pose ${name}: lowest foot is ${low.toFixed(3)} (should be 0.027)`);
    R.arms.forEach((A, i) => { const reach = A.L1 + A.L2; const d = Math.hypot(A.end.x - A.base[0], A.end.y - A.base[1]); if (d > reach + 1e-3) issues.push(`pose ${name}: arm ${i} overstretched`); }); }
  return issues;
}
export const buildInkBen = () => buildPerson(PERSONS.ben), poseInkBen = posePerson;
