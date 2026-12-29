// Inked "Cyanide-style" character cards: hand-painted costume + wobbly black outline + thin line limbs, as cards inside the 3D scene.
import * as THREE from 'three';
import { cv, tex } from './paint.js';
import { mk } from './rig.js';
import { eye, brow, mouth, BEN_FACE } from './chibi.js';
const INK = '#17100d', S = 800;                                    // px per metre
const rnd = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const lerp = (a, b, t) => a + (b - a) * t;
const spec = (c, w, h, ax, ay) => ({ tex: tex(c), w, h, ax, ay });
function wobble(x, pts, seed, amt = 2.5) { const r = rnd(seed); x.beginPath(); pts.forEach(([px, py], i) => { const q = [px + (r() - 0.5) * amt, py + (r() - 0.5) * amt]; i ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath(); }
const ell = (cx, cy, rx, ry, n = 90) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const inkStroke = (x, w = 13) => { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
const grain = (x, W, H, seed) => { const r = rnd(seed); x.save(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < W * H / 90; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; x.fillRect(r() * W, r() * H, 3, 3); } x.restore(); };

function paintHead(expr) {
  const f = BEN_FACE[expr] || BEN_FACE.happy, W = 576, H = 640, c = cv(W, H), x = c.getContext('2d');
  // ears / hair tufts
  x.fillStyle = '#7a4a2a'; for (const s of [-1, 1]) { wobble(x, ell(W / 2 + s * 262, 400, 34, 52, 30), 5 + s); x.fill(); inkStroke(x, 9); }
  // head
  wobble(x, ell(W / 2, 370, 262, 262), 3); const g = x.createRadialGradient(W / 2 - 60, 300, 40, W / 2, 380, 280); g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#fffaf0'); g.addColorStop(1, '#e7ddd0'); x.fillStyle = g; x.fill(); inkStroke(x, 15);
  // cheeks
  x.fillStyle = 'rgba(240,140,130,.4)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(W / 2 + s * 170, 470, 36, 22, 0, 0, 7); x.fill(); }
  // face
  const K = 1.75, ex = 98, ey = 410;
  const feat = (fn) => { x.save(); x.scale(K, K); fn(); x.restore(); };
  feat(() => { eye(x, (W / 2 - ex) / K, ey / K, { ...f.e, side: 1 }); eye(x, (W / 2 + ex) / K, ey / K, { ...f.e, side: -1 }); });
  x.strokeStyle = '#2b1a10'; x.lineWidth = 9; for (const s of [-1, 1]) { x.beginPath(); x.arc(W / 2 + s * ex, ey, 70, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(W / 2 - ex + 70, ey); x.lineTo(W / 2 + ex - 70, ey); x.stroke();
  x.fillStyle = 'rgba(180,215,240,.14)'; for (const s of [-1, 1]) { x.beginPath(); x.arc(W / 2 + s * ex, ey, 68, 0, 7); x.fill(); }
  feat(() => { brow(x, (W / 2 - ex) / K, (ey - 98 + (f.by || 0)) / K, f.b[0], 46, 12); brow(x, (W / 2 + ex) / K, (ey - 98 + (f.by || 0)) / K, f.b[1], 46, 12); });
  x.fillStyle = '#efb89a'; x.beginPath(); x.ellipse(W / 2, 468, 16, 12, 0, 0, 7); x.fill();
  feat(() => mouth(x, W / 2 / K, 540 / K, f.m));
  if (f.sweat) { x.fillStyle = '#9fd8ff'; x.lineWidth = 6; x.strokeStyle = INK; x.beginPath(); x.moveTo(500, 250); x.quadraticCurveTo(535, 300, 500, 335); x.quadraticCurveTo(465, 300, 500, 250); x.fill(); x.stroke(); }
  // beanie
  x.beginPath(); x.moveTo(40, 330); x.bezierCurveTo(20, 120, 180, 40, W / 2, 44); x.bezierCurveTo(400, 40, 556, 120, 536, 330); x.bezierCurveTo(400, 290, 180, 290, 40, 330); x.closePath();
  const cg = x.createLinearGradient(0, 40, 0, 330); cg.addColorStop(0, '#e23a46'); cg.addColorStop(1, '#a8202c'); x.fillStyle = cg; x.fill(); inkStroke(x, 15);
  x.save(); x.clip(); x.strokeStyle = 'rgba(120,10,20,.45)'; x.lineWidth = 6; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(60 + i * 40, 60); x.lineTo(40 + i * 42, 320); x.stroke(); } x.restore();
  x.beginPath(); x.moveTo(34, 300); x.bezierCurveTo(190, 262, 390, 262, 542, 300); x.lineTo(552, 352); x.bezierCurveTo(390, 318, 190, 318, 24, 352); x.closePath(); x.fillStyle = '#fbf7ee'; x.fill(); inkStroke(x, 13);
  x.strokeStyle = 'rgba(200,50,60,.55)'; x.lineWidth = 7; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(60 + i * 41, 292 + Math.abs(i - 5.5) * 1.5); x.lineTo(56 + i * 41, 340); x.stroke(); }
  wobble(x, ell(W / 2, 40, 40, 40, 40), 9); x.fillStyle = '#fff'; x.fill(); inkStroke(x, 11);
  grain(x, W, H, 4);
  return spec(c, 0.72, 0.8, 0.5, 0.0);
}
function paintTorso() {
  const W = 380, H = 470, c = cv(W, H), x = c.getContext('2d');
  const body = () => { x.beginPath(); x.moveTo(W / 2, 20); x.bezierCurveTo(W - 20, 20, W - 14, 300, W - 70, H - 30); x.bezierCurveTo(W / 2 + 60, H - 6, W / 2 - 60, H - 6, 70, H - 30); x.bezierCurveTo(14, 300, 20, 20, W / 2, 20); x.closePath(); };
  body(); const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#f6c43a'); g.addColorStop(0.6, '#e6a721'); g.addColorStop(1, '#bb7c16'); x.fillStyle = g; x.fill();
  x.save(); body(); x.clip();
  x.fillStyle = '#35558a'; x.fillRect(0, H - 100, W, 100); x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.moveTo(0, H - 100); x.lineTo(W, H - 100); x.stroke();      // jeans
  x.strokeStyle = 'rgba(110,60,10,.55)'; x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, 90); x.lineTo(W / 2, H - 100); x.stroke();                                  // zipper
  for (const s of [-1, 1]) { x.fillStyle = 'rgba(150,90,10,.4)'; x.beginPath(); x.roundRect(W / 2 + s * 100 - 44, 230, 88, 66, 10); x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(80,45,5,.8)'; x.stroke(); }
  x.setLineDash([10, 8]); x.strokeStyle = 'rgba(255,235,170,.7)'; x.lineWidth = 4; for (const yy of [150, 190]) { x.beginPath(); x.moveTo(60, yy + 20); x.quadraticCurveTo(W / 2, yy + 36, W - 60, yy + 20); x.stroke(); } x.setLineDash([]);
  x.fillStyle = '#f2f6f8'; x.fillRect(W / 2 + 70, 130, 70, 120); x.fillStyle = '#d02a2a'; x.beginPath(); x.arc(W / 2 + 105, 190, 22, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(W / 2 + 96, 175, 18, 30); x.fillRect(W / 2 + 90, 183, 30, 14); // canada patch
  x.restore(); body(); inkStroke(x, 15);
  x.fillStyle = '#f7efe0'; x.beginPath(); x.moveTo(60, 58); for (let i = 0; i <= 9; i++) x.quadraticCurveTo(60 + (i + 0.5) * 26, 100, 60 + (i + 1) * 26, 58); x.lineTo(W - 60, 40); x.lineTo(60, 40); x.closePath(); x.fill(); inkStroke(x, 8);                                    // fur collar
  grain(x, W, H, 7);
  return spec(c, 0.47, 0.59, 0.5, 0.0);
}
function paintLimb(w = 36, h = 260) { const c = cv(w, h), x = c.getContext('2d'); x.fillStyle = INK; x.beginPath(); x.roundRect(2, 2, w - 4, h - 4, w / 2 - 2); x.fill(); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(w * 0.28, 12, 5, h - 24); return spec(c, w / S, h / S, 0.5, 1.0); }
function paintHand() { const c = cv(70, 70), x = c.getContext('2d'); x.beginPath(); x.arc(35, 35, 30, 0, 7); x.fillStyle = '#2a211d'; x.fill(); x.strokeStyle = INK; x.lineWidth = 6; x.stroke(); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(26, 26, 8, 0, 7); x.fill(); return spec(c, 0.09, 0.09, 0.5, 0.5); }
function paintShoe() { const c = cv(240, 120), x = c.getContext('2d'); x.beginPath(); x.moveTo(24, 20); x.lineTo(24, 74); x.bezierCurveTo(24, 96, 70, 104, 150, 104); x.bezierCurveTo(212, 104, 228, 88, 220, 68); x.bezierCurveTo(212, 50, 160, 56, 110, 40); x.lineTo(110, 20); x.closePath(); const g = x.createLinearGradient(0, 20, 0, 104); g.addColorStop(0, '#9a6234'); g.addColorStop(1, '#5b3519'); x.fillStyle = g; x.fill(); inkStroke(x, 9); x.fillStyle = '#f2ede0'; x.fillRect(26, 6, 82, 22); x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(26, 6, 82, 22); x.fillStyle = '#2b1a10'; x.fillRect(24, 96, 200, 10); grain(x, 240, 120, 2); return spec(c, 0.3, 0.15, 0.2, 0.82); }

const LINE_MAT = new THREE.MeshBasicMaterial({ color: INK });
const DOT_G = new THREE.SphereGeometry(1, 14, 10);
function limb(parent, base, r, L1, L2) { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), LINE_MAT); mesh.castShadow = true; mesh.frustumCulled = false; parent.add(mesh); return { mesh, base, r, L1, L2, end: new THREE.Vector3() }; }
// continuous one-stroke limb: smooth curve through shoulder -> elbow -> hand (no visible joints)
function setLimb(A, a, b) {
  const P0 = new THREE.Vector3(A.base[0], A.base[1], 0.02), P1 = P0.clone().add(new THREE.Vector3(Math.sin(a) * A.L1, -Math.cos(a) * A.L1, 0)), P2 = P1.clone().add(new THREE.Vector3(Math.sin(a + b) * A.L2, -Math.cos(a + b) * A.L2, 0));
  const mid = (u, v, k) => u.clone().lerp(v, k);
  const pts = [P0, mid(P0, P1, 0.5), P1, mid(P1, P2, 0.5), P2];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  A.mesh.geometry.dispose(); A.mesh.geometry = new THREE.TubeGeometry(curve, 24, A.r, 7, false); A.end.copy(P2); A.dir = a + b;
}
export function buildInkBen() {
  const root = new THREE.Group(), R = { root, heads: {}, hipY: 0.96 };
  R.hips = new THREE.Group(); R.hips.position.y = R.hipY; root.add(R.hips);
  const Hd = paintHand(), Sh = paintShoe();
  R.legs = [0, 1].map((i) => { const s = i ? -1 : 1, A = limb(R.hips, [s * 0.09, 0.02], 0.02, 0.47, 0.47); A.s = s; A.shoe = mk(Sh, R.hips, 0, 0, 0.03 + i * 0.01); return A; });
  R.torso = new THREE.Group(); R.hips.add(R.torso); R.torsoSpr = mk(paintTorso(), R.torso, 0, 0, 0);
  R.arms = [0, 1].map((i) => { const s = i ? -1 : 1, A = limb(R.torso, [s * 0.2, 0.44], 0.019, 0.33, 0.31); A.s = s; A.hand = new THREE.Mesh(DOT_G, LINE_MAT); A.hand.scale.setScalar(0.04); A.hand.castShadow = true; R.torso.add(A.hand); return A; });
  R.head = new THREE.Group(); R.head.position.set(0, 0.5, 0.05); R.torso.add(R.head);
  for (const n of Object.keys(BEN_FACE)) R.heads[n] = paintHead(n);
  R.headSpr = mk(R.heads.happy, R.head, 0, 0, 0);
  return R;
}
export function poseInkBen(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'happy', tilt = 0, lean = 0, squash = 1, hipsDrop = 0, tuck = 0, armsUp = 0, throwArm = 0, punch = 0 } = st;
  R.headSpr.userData.mat.map = (R.heads[expr] || R.heads.happy).tex; R.headSpr.userData.mat.needsUpdate = true;
  R.hips.position.y = R.hipY + amp * 0.05 * Math.abs(Math.cos(ph)) - hipsDrop * 0.9 - tuck * 0.12;
  R.torso.rotation.z = -lean * 0.12 + tilt * 0.1; R.torso.scale.set(1 / Math.sqrt(squash), squash, 1);
  R.head.rotation.z = tilt * 0.9 + amp * 0.05 * Math.sin(2 * ph); R.head.position.y = 0.5 + 0.015 * amp * Math.cos(2 * ph) + (squash - 1) * 0.2;
  R.legs.forEach((Lg, i) => { const p = ph + i * Math.PI, s = Math.sin(p), c = Math.cos(p), wide = 0.1 + tuck * 0.35;
    const ta = amp * 0.6 * s + Lg.s * wide + lean * 0.1, sa = -Lg.s * (0.1 + wide * 0.8) - amp * 0.9 * Math.max(0, c) * (s > 0 ? 1 : 0.4) * 0.8 - tuck * 0.5 * Lg.s;
    setLimb(Lg, ta, sa); Lg.shoe.position.set(Lg.end.x, Lg.end.y, 0.03 + i * 0.01); Lg.shoe.rotation.z = -(ta + sa) * 0.35; });
  R.arms.forEach((A, i) => {
    const near = i === 0, p = ph + (near ? Math.PI : 0), sw = Math.sin(p);
    let a = amp * 0.7 * sw + A.s * (0.18 + armsUp * 2.3), b = -A.s * (0.25 + armsUp * 1.3) * 0.9 + amp * 0.3 * Math.max(0, Math.cos(p));
    if (armsUp > 0.5) b = -A.s * (1.0 + (armsUp - 0.5) * 0.6);
    if (near && throwArm > 0) { a = lerp(a, 3.0, throwArm); b = lerp(b, 0.1, throwArm); }
    if (near && punch !== 0) { const w = Math.abs(punch); if (punch > 0) { a = lerp(a, 1.57, w); b = lerp(b, 0, w); } else { a = lerp(a, -0.5, w); b = lerp(b, -2.3, w); } }
    if (!near && punch !== 0) { a = lerp(a, punch > 0 ? -0.5 : -0.9, Math.abs(punch)); b = lerp(b, 1.4, Math.abs(punch) * 0.8); }
    setLimb(A, a, b); A.hand.position.copy(A.end);
  });
}
export { paintHead as _paintHead };
