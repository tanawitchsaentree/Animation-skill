// Ink-style cartoon bear: big painted head card, potato body card, thick one-stroke limbs with an ink outline. Faces the camera, moves sideways.
import * as THREE from 'three';
import { cv, tex } from './paint.js';
import { mk } from './rig.js';
import { eye, brow } from './chibi.js';
const INK = '#17100d', rnd = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const lerp = (a, b, t) => a + (b - a) * t;
const spec = (c, w, h, ax, ay) => ({ tex: tex(c), w, h, ax, ay });
const PAL = { black: { f: '#4a352a', d: '#2b1d16', l: '#6b4e3b', m: '#a98262', cl: '#e8dcc8' }, polar: { f: '#f4f1ea', d: '#cfc8bc', l: '#ffffff', m: '#e8d6bd', cl: '#8d8478' } };
const furEdge = (x, cx, cy, rx, ry, seed, n = 70, amp = 7) => { const r = rnd(seed); x.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, k = 1 + (i % 2 ? 0.0 : amp / rx) + (r() - 0.5) * 0.01; x.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k); } x.closePath(); };
const ink = (x, w = 14) => { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
function mouthBear(x, cx, cy, kind, P) {
  x.lineWidth = 8; x.strokeStyle = INK; x.lineCap = 'round'; x.lineJoin = 'round';
  const fang = (px, py, d) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px - 12, py); x.lineTo(px + 12, py); x.lineTo(px, py + d); x.closePath(); x.fill(); x.lineWidth = 5; x.stroke(); };
  if (kind === 'roar') { x.beginPath(); x.moveTo(cx - 78, cy - 24); x.quadraticCurveTo(cx, cy - 40, cx + 78, cy - 24); x.quadraticCurveTo(cx + 86, cy + 90, cx, cy + 100); x.quadraticCurveTo(cx - 86, cy + 90, cx - 78, cy - 24); x.closePath(); x.fillStyle = '#6b1220'; x.fill(); x.stroke(); x.fillStyle = '#e8606a'; x.beginPath(); x.ellipse(cx, cy + 74, 44, 22, 0, 0, 7); x.fill(); fang(cx - 52, cy - 22, 34); fang(cx + 52, cy - 22, 34); }
  else if (kind === 'chase') { x.beginPath(); x.moveTo(cx - 70, cy - 10); x.quadraticCurveTo(cx, cy + 70, cx + 70, cy - 10); x.closePath(); x.fillStyle = '#6b1220'; x.fill(); x.stroke(); fang(cx - 40, cy - 6, 26); fang(cx + 40, cy - 6, 26); }
  else if (kind === 'wavy') { x.beginPath(); x.moveTo(cx - 44, cy + 8); x.bezierCurveTo(cx - 20, cy - 12, cx - 6, cy + 20, cx + 10, cy + 6); x.bezierCurveTo(cx + 24, cy - 6, cx + 34, cy + 10, cx + 46, cy + 2); x.stroke(); }
  else if (kind === 'smile') { x.beginPath(); x.arc(cx, cy - 16, 44, 0.25, Math.PI - 0.25); x.stroke(); }
  else if (kind === 'small') { x.beginPath(); x.ellipse(cx, cy + 14, 22, 18, 0, 0, 7); x.fillStyle = '#6b1220'; x.fill(); x.stroke(); }
  else { x.beginPath(); x.moveTo(cx - 36, cy + 6); x.quadraticCurveTo(cx, cy + 20, cx + 36, cy + 6); x.stroke(); }
}
const FACE = { chase: { e: { kind: 'open', r: 0.95, px: 0.8 }, b: [0.55, -0.55], m: 'chase' }, roar: { e: { kind: 'squeeze' }, b: [0.5, -0.5], m: 'roar' }, dazed: { e: { kind: 'spiral' }, b: [-0.1, 0.1], m: 'wavy' }, plead: { e: { kind: 'watery' }, b: [-0.55, 0.55], m: 'small' }, sneak: { e: { kind: 'half', px: 0.5 }, b: [0.3, -0.3], m: 'flat' }, grumpy: { e: { kind: 'half', px: 0.3 }, b: [0.35, -0.35], m: 'flat' }, happy: { e: { kind: 'arc' }, b: [-0.1, 0.1], m: 'smile' } };
function paintHead(expr, v) {
  const P = PAL[v], f = FACE[expr] || FACE.chase, W = 800, H = 720, c = cv(W, H), x = c.getContext('2d');
  for (const s of [-1, 1]) { furEdge(x, W / 2 + s * 270, 120, 100, 100, 3 + s, 40, 5); x.fillStyle = P.f; x.fill(); ink(x, 14); x.beginPath(); x.arc(W / 2 + s * 270, 126, 54, 0, 7); x.fillStyle = P.m; x.fill(); ink(x, 8); }
  furEdge(x, W / 2, 400, 360, 300, 9, 90, 12); const g = x.createRadialGradient(W / 2 - 80, 270, 40, W / 2, 400, 380); g.addColorStop(0, P.l); g.addColorStop(0.6, P.f); g.addColorStop(1, P.d); x.fillStyle = g; x.fill(); ink(x, 16);
  const K = 2.0, ex = 138, ey = 330, feat = (fn) => { x.save(); x.scale(K, K); fn(); x.restore(); };
  feat(() => { eye(x, (W / 2 - ex) / K, ey / K, { ...f.e, side: 1 }); eye(x, (W / 2 + ex) / K, ey / K, { ...f.e, side: -1 }); brow(x, (W / 2 - ex) / K, (ey - 92) / K, f.b[0], 52, 14); brow(x, (W / 2 + ex) / K, (ey - 92) / K, f.b[1], 52, 14); });
  // muzzle
  x.beginPath(); x.ellipse(W / 2, 480, 150, 112, 0, 0, 7); x.fillStyle = P.m; x.fill(); ink(x, 10);
  x.beginPath(); x.ellipse(W / 2, 430, 44, 30, 0, 0, 7); x.fillStyle = '#17100d'; x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(W / 2 - 12, 420, 12, 7, 0, 0, 7); x.fill();
  mouthBear(x, W / 2, 500, f.m, P);
  return spec(c, 1.0, 0.9, 0.5, 0.0);
}
function paintBody(v) {
  const P = PAL[v], W = 640, H = 760, c = cv(W, H), x = c.getContext('2d');
  const body = () => { x.beginPath(); x.moveTo(W / 2, 30); x.bezierCurveTo(W - 90, 20, W - 10, 300, W - 40, 520); x.bezierCurveTo(W - 60, 720, W / 2 + 120, H - 10, W / 2, H - 10); x.bezierCurveTo(W / 2 - 120, H - 10, 60, 720, 40, 520); x.bezierCurveTo(10, 300, 90, 20, W / 2, 30); x.closePath(); };
  body(); const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, P.l); g.addColorStop(0.4, P.f); g.addColorStop(1, P.d); x.fillStyle = g; x.fill();
  x.save(); body(); x.clip(); x.fillStyle = P.m; x.globalAlpha = 0.55; x.beginPath(); x.ellipse(W / 2, 470, 200, 260, 0, 0, 7); x.fill(); x.globalAlpha = 1;
  const r = rnd(5); x.strokeStyle = P.d; x.lineWidth = 5; x.lineCap = 'round'; for (let i = 0; i < 90; i++) { const px = r() * W, py = r() * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 14, py + 22); x.stroke(); } x.restore();
  body(); ink(x, 16);
  return spec(c, 0.85, 1.0, 0.5, 0.0);
}
const dotG = new THREE.SphereGeometry(1, 16, 12);
function limb(parent, base, r, L1, L2, fill) {
  const o = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: INK })), f = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: fill }));
  for (const m of [o, f]) { m.frustumCulled = false; m.castShadow = true; parent.add(m); }
  const paw = new THREE.Mesh(dotG, new THREE.MeshBasicMaterial({ color: fill })), pawO = new THREE.Mesh(dotG, new THREE.MeshBasicMaterial({ color: INK })); parent.add(pawO, paw);
  return { o, f, paw, pawO, base, r, L1, L2, end: new THREE.Vector3() };
}
function setLimb(A, a, b, zf = 0) {
  const P0 = new THREE.Vector3(A.base[0], A.base[1], -0.03), P1 = P0.clone().add(new THREE.Vector3(Math.sin(a) * A.L1, -Math.cos(a) * A.L1, 0)), P2 = P1.clone().add(new THREE.Vector3(Math.sin(a + b) * A.L2, -Math.cos(a + b) * A.L2, 0));
  const mid = (u, v, k) => u.clone().lerp(v, k), curve = new THREE.CatmullRomCurve3([P0, mid(P0, P1, 0.5), P1, mid(P1, P2, 0.5), P2], false, 'catmullrom', 0.5);
  A.o.geometry.dispose(); A.f.geometry.dispose(); A.o.geometry = new THREE.TubeGeometry(curve, 22, A.r + 0.018, 8, false); A.o.position.z = -0.03; A.f.geometry = new THREE.TubeGeometry(curve, 22, A.r, 8, false);
  A.end.copy(P2); A.paw.position.copy(P2); A.pawO.position.copy(P2); A.paw.scale.set(A.r * 1.5, A.r * 1.4, A.r * 1.2); A.pawO.scale.set(A.r * 1.5 + 0.018, A.r * 1.4 + 0.018, A.r * 1.2 + 0.018); A.paw.position.z = P2.z + 0.004; 
}
export function buildBearCard(variant = 'black') {
  const P = PAL[variant], root = new THREE.Group(), R = { root, v: variant, hipY: 0.66, heads: {} };
  R.tumble = new THREE.Group(); R.tumble.position.y = 0.9; root.add(R.tumble);
  R.hips = new THREE.Group(); R.hips.position.y = R.hipY - 0.9; R.tumble.add(R.hips);
  R.legs = [0, 1].map((i) => { const s = i ? -1 : 1, A = limb(R.hips, [s * 0.15, 0.1], 0.085, 0.32, 0.3, P.f); A.s = s; return A; });
  R.torso = new THREE.Group(); R.hips.add(R.torso); mk(paintBody(variant), R.torso, 0, 0.0, 0);
  R.arms = [0, 1].map((i) => { const s = i ? -1 : 1, A = limb(R.torso, [s * 0.22, 0.78], 0.075, 0.3, 0.27, P.f); A.s = s; return A; });
  R.head = new THREE.Group(); R.head.position.set(0, 0.74, 0.03); R.torso.add(R.head);
  for (const k of Object.keys(FACE)) R.heads[k] = paintHead(k, variant);
  R.headSpr = mk(R.heads.chase, R.head, 0, 0, 0);
  return R;
}
export function poseBearCard(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'grumpy', rise = 0, sit = 0, spin = 0, squash = 1, droop = 0, armsOut = 0, bounce = 0 } = st;
  R.headSpr.userData.mat.map = (R.heads[expr] || R.heads.chase).tex; R.headSpr.userData.mat.needsUpdate = true;
  R.hips.position.y = R.hipY - 0.9 + amp * 0.07 * Math.abs(Math.sin(ph)) + bounce * 0.8 - sit * 0.3; R.tumble.rotation.z = spin;
  R.torso.scale.set(1 / Math.sqrt(squash), squash * (1 + 0.1 * rise), 1); R.torso.rotation.z = amp * 0.06 * Math.sin(ph * 2);
  R.head.position.y = 0.74 * (1 + 0.1 * rise); R.head.rotation.z = -droop * 0.45 + amp * 0.05 * Math.sin(ph * 2 + 1);
  R.legs.forEach((L, i) => { const p = ph + i * Math.PI, s = Math.sin(p), c = Math.cos(p); const ta = amp * 0.75 * s + L.s * (0.12 + sit * 0.9), sa = -L.s * (0.1 + sit * 0.3) - amp * 0.9 * Math.max(0, c) * 0.9; setLimb(L, ta, sa, 0.0); });
  R.arms.forEach((A, i) => { const p = ph + Math.PI + i * 0.9, s = Math.sin(p); const lift = Math.max(rise, 0), a = amp * 0.8 * s + A.s * (0.3 + lift * 2.1 + armsOut * 1.4 + sit * 0.3), b = -A.s * (0.3 + lift * 0.6) + amp * 0.3 * Math.max(0, Math.cos(p)); setLimb(A, a, b, 0.02); });
}
