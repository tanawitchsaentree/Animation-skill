// Quadruped inked bear card (profile, faces +x). Thick tapered one-stroke legs, painted body + expressive head. Same pose API as bearcard.js.
import * as THREE from 'three';
import { cv, tex } from './paint.js';
import { mk } from './rig.js';
import { eye } from './chibi.js';
const INK = '#17100d', rnd = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), lerp = (a, b, t) => a + (b - a) * t;
const PAL = { black: { f: '#3b2d25', l: '#6a5240', d: '#241a15', m: '#b48a62', far: '#2a1f19' }, brown: { f: '#7a5230', l: '#a67a4a', d: '#4a2f1a', m: '#c8a070', far: '#5c3c22' }, jaguar: { f: '#d9a441', l: '#f2cb6a', d: '#a8741f', m: '#f6e6bd', far: '#b98a2e' }, polar: { f: '#f1ede4', l: '#ffffff', d: '#cfc7bb', m: '#e6d3b8', far: '#d8d1c5' } };
const spec = (c, w, h, ax, ay) => ({ tex: tex(c), w, h, ax, ay });
const stroke = (x, w) => { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
function furPath(x, pts, seed, spike = 9) { const r = rnd(seed); x.beginPath(); pts.forEach(([a, b], i) => { const k = i % 2 ? spike * (0.6 + r() * 0.8) : 0, nx = a, ny = b; const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length, d = Math.hypot(a - cx, b - cy) || 1; const q = [a + (a - cx) / d * k, b + (b - cy) / d * k]; i ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath(); }
function bodyPts() { const pts = []; for (let i = 0; i < 120; i++) { const a = i / 120 * 6.2832, c = Math.cos(a), s = Math.sin(a); let rx = 420, ry = 250; const hump = s < 0 ? 70 * Math.exp(-Math.pow((c * rx - 150) / 150, 2)) : 0; pts.push([450 + c * rx, 340 + s * (ry + hump)]); } return pts; }

function rosettes(x, seed, n, x0, y0, x1, y1, sz) { const r = rnd(seed); for (let i = 0; i < n; i++) { const cx = x0 + r() * (x1 - x0), cy = y0 + r() * (y1 - y0), s = sz * (0.7 + r() * 0.7); x.strokeStyle = '#2a1a0c'; x.fillStyle = 'rgba(120,70,15,.35)'; x.lineWidth = s * 0.28; x.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * 6.283, rr = s * (0.85 + r() * 0.3); k ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8) : x.moveTo(cx + rr, cy); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#2a1a0c'; x.beginPath(); x.arc(cx + s * 0.1, cy, s * 0.16, 0, 7); x.fill(); } }
export function paintBody(v) {
  const P = PAL[v], W = 900, H = 640, c = cv(W, H), x = c.getContext('2d'), r = rnd(11); const pts = bodyPts();
  furPath(x, pts, 3, 10); const g = x.createLinearGradient(0, 80, 0, 600); g.addColorStop(0, P.l); g.addColorStop(0.45, P.f); g.addColorStop(1, P.d); x.fillStyle = g; x.fill();
  x.save(); furPath(x, pts, 3, 10); x.clip(); x.fillStyle = P.m; x.globalAlpha = 0.28; x.beginPath(); x.ellipse(470, 520, 330, 120, 0, 0, 7); x.fill(); x.globalAlpha = 1;
  for (let i = 0; i < 700; i++) { const px = 30 + r() * 840, py = 80 + r() * 520, l = 14 + r() * 18, ang = 1.2 + (r() - 0.5) * 0.6; x.strokeStyle = r() > 0.5 ? P.d : P.l; x.globalAlpha = 0.28; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(ang) * l * 0.5, py + Math.sin(ang) * l); x.stroke(); } if (v === 'jaguar') rosettes(x, 7, 42, 70, 110, 830, 560, 24); x.restore();
  furPath(x, pts, 3, 10); stroke(x, 15);
  return spec(c, 1.5, 1.07, 0.5, 0.5);
}
const FACE = { chase: ['open', 0.5, 0.5], roar: ['squeeze', 1, 0.5], dazed: ['spiral', 0.15, -0.1], plead: ['wide', 0.0, -0.5], sneak: ['half', 0.05, 0.3], grumpy: ['half', 0.1, 0.35], happy: ['arc', 0.25, -0.1] };
export function paintHead(expr, v) {
  const P = PAL[v], [ek, mouthOpen, tilt] = FACE[expr] || FACE.chase, W = 760, H = 640, c = cv(W, H), x = c.getContext('2d'), r = rnd(21);
  // ear (behind)
  x.beginPath(); x.arc(215, 130, 78, 0, 7); x.fillStyle = P.f; x.fill(); stroke(x, 13); x.beginPath(); x.arc(222, 136, 40, 0, 7); x.fillStyle = P.m; x.fill(); stroke(x, 7);
  // lower jaw (opens)
  const jaw = mouthOpen * 120;
  if (mouthOpen > 0.3) { x.save(); x.translate(470, 440); x.rotate(mouthOpen * 0.38); x.beginPath(); x.moveTo(-170, -10); x.bezierCurveTo(-120, 70, 150, 90, 200, 10); x.lineTo(190, -30); x.lineTo(-160, -40); x.closePath(); x.fillStyle = P.f; x.fill(); stroke(x, 12); x.fillStyle = '#e8606a'; x.beginPath(); x.ellipse(20, -16, 110, 24, 0, 0, 7); x.fill(); x.restore(); }
  // skull + snout
  const head = () => { x.beginPath(); x.moveTo(110, 300); x.bezierCurveTo(100, 120, 260, 60, 400, 120); x.bezierCurveTo(470, 150, 520, 220, 600, 260); x.bezierCurveTo(690, 280, 700, 350, 650, 395); x.bezierCurveTo(600, 440, 480, 450, 400, 470); x.bezierCurveTo(250, 520, 120, 450, 110, 300); x.closePath(); };
  head(); const g = x.createLinearGradient(0, 100, 0, 500); g.addColorStop(0, P.l); g.addColorStop(0.5, P.f); g.addColorStop(1, P.d); x.fillStyle = g; x.fill();
  x.save(); head(); x.clip(); for (let i = 0; i < 260; i++) { const px = 100 + r() * 560, py = 80 + r() * 400; x.strokeStyle = r() > 0.5 ? P.d : P.l; x.globalAlpha = 0.28; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 8, py + 14); x.stroke(); } x.globalAlpha = 1;
  x.fillStyle = P.m; x.beginPath(); x.ellipse(560, 360, 150, 100, -0.08, 0, 7); x.fill(); if (v === 'jaguar') rosettes(x, 9, 11, 140, 120, 420, 420, 15); x.restore();
  head(); stroke(x, 14);
  x.beginPath(); x.ellipse(560, 360, 150, 100, -0.08, 0, 7); x.save(); x.clip(); x.restore(); x.lineWidth = 7; x.strokeStyle = 'rgba(23,16,13,.55)'; x.beginPath(); x.ellipse(560, 360, 150, 100, -0.08, 0, 7); x.stroke();
  // nose
  x.beginPath(); x.ellipse(676, 318, 38, 28, 0.2, 0, 7); x.fillStyle = INK; x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(666, 308, 12, 6, 0.2, 0, 7); x.fill();
  // mouth line / teeth
  if (mouthOpen <= 0.3) { x.beginPath(); x.moveTo(676, 352); x.quadraticCurveTo(600, 400, 500, 392); stroke(x, 8); }
  else { x.beginPath(); x.moveTo(676, 352); x.quadraticCurveTo(600, 372, 480, 390); stroke(x, 8); const fang = (px, py, d) => { x.beginPath(); x.moveTo(px - 13, py); x.lineTo(px + 13, py); x.lineTo(px, py + d); x.closePath(); x.fillStyle = '#fff'; x.fill(); stroke(x, 5); }; fang(630, 362, 44 * mouthOpen + 14); fang(540, 380, 36 * mouthOpen + 10); }
  // eye + brow
  const ex = 420, ey = 235; x.save(); x.scale(1.6, 1.6); const E = { x: ex / 1.6, y: ey / 1.6 };
  if (ek === 'open') { x.fillStyle = '#f6f2ea'; x.beginPath(); x.ellipse(E.x, E.y, 24, 20, 0, 0, 7); x.fill(); x.fillStyle = '#e8c23a'; x.beginPath(); x.arc(E.x + 4, E.y, 13, 0, 7); x.fill(); x.fillStyle = INK; x.beginPath(); x.ellipse(E.x + 5, E.y, 5, 11, 0, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.beginPath(); x.ellipse(E.x, E.y, 24, 20, 0, 0, 7); x.stroke(); }
  else eye(x, E.x, E.y, { kind: ek, r: 0.9, px: 0.6, side: 1 });
  x.restore();
  x.beginPath(); x.moveTo(ex - 70, ey - 52 - tilt * 30); x.lineTo(ex + 78, ey - 28 + tilt * 30); x.lineTo(ex + 74, ey - 60 + tilt * 22); x.closePath(); x.fillStyle = INK; x.fill();
  return spec(c, 0.95, 0.8, 0.28, 0.5);
}
// ---- tapered ribbon limbs
const NS = 22;
function ribbon(parent, color, w0, w1, z, extra = 0, skip = 0) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NS - skip) * 2 * 3), 3));
  const idx = []; for (let i = 0; i < NS - skip - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.frustumCulled = false; parent.add(m); return { m, geo, w0, w1, z, extra, skip };
}
function fillRibbon(rb, pts) { const pos = rb.geo.attributes.position.array; let k = 0; for (let i = rb.skip; i < NS; i++) { const t = i / (NS - 1), p = pts[i], q = pts[Math.min(NS - 1, i + 1)], o = pts[Math.max(0, i - 1)]; let tx = q.x - o.x, ty = q.y - o.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const w = lerp(rb.w0, rb.w1, Math.pow(t, 0.8)) * (1 + 0.15 * Math.sin(t * 3.14)) + rb.extra; pos[k++] = p.x - ty * w; pos[k++] = p.y + tx * w; pos[k++] = rb.z; pos[k++] = p.x + ty * w; pos[k++] = p.y - tx * w; pos[k++] = rb.z; } rb.geo.attributes.position.needsUpdate = true; }
const PAW = new THREE.SphereGeometry(1, 14, 10);
function leg(parent, base, fill, z, w0, w1) {
  const o = ribbon(parent, INK, w0, w1, z - 0.002, 0.03, 4), f = ribbon(parent, fill, w0, w1, z, 0, 0);
  const pawO = new THREE.Mesh(PAW, new THREE.MeshBasicMaterial({ color: INK })), paw = new THREE.Mesh(PAW, new THREE.MeshBasicMaterial({ color: fill })); parent.add(pawO, paw);
  return { o, f, paw, pawO, base, L1: 0.36, L2: 0.32, end: new THREE.Vector3(), z, w1 };
}
function setLeg(A, a, b) {
  const P0 = new THREE.Vector3(A.base[0], A.base[1], 0), P1 = P0.clone().add(new THREE.Vector3(Math.sin(a) * A.L1, -Math.cos(a) * A.L1, 0)), P2 = P1.clone().add(new THREE.Vector3(Math.sin(a + b) * A.L2, -Math.cos(a + b) * A.L2, 0));
  const mid = (u, v, k) => u.clone().lerp(v, k), curve = new THREE.CatmullRomCurve3([P0, mid(P0, P1, 0.5), P1, mid(P1, P2, 0.5), P2], false, 'catmullrom', 0.5), pts = curve.getPoints(NS - 1);
  fillRibbon(A.o, pts); fillRibbon(A.f, pts); A.end.copy(P2);
  const dir = a + b; A.paw.position.set(P2.x + Math.sin(dir) * 0.02 + 0.05, P2.y - 0.02, A.z + 0.001); A.pawO.position.copy(A.paw.position); A.paw.scale.set(A.w1 * 1.45, A.w1 * 0.85, 0.01); A.pawO.scale.set(A.w1 * 1.45 + 0.03, A.w1 * 0.85 + 0.03, 0.01); A.pawO.position.z -= 0.002;
}
export function buildBearQuad(variant = 'black') {
  const P = PAL[variant], root = new THREE.Group(), R = { root, v: variant, heads: {} };
  R.tumble = new THREE.Group(); R.tumble.position.y = 0.9; root.add(R.tumble);
  R.body = new THREE.Group(); R.tumble.add(R.body);
  R.legs = { hindFar: leg(R.body, [-0.46, -0.12], P.far, -0.03, 0.17, 0.11), frontFar: leg(R.body, [0.42, -0.12], P.far, -0.03, 0.17, 0.11), hindNear: leg(R.body, [-0.5, -0.1], P.f, 0.03, 0.22, 0.12), frontNear: leg(R.body, [0.5, -0.1], P.f, 0.03, 0.19, 0.12) };
  R.bodySpr = mk(paintBody(variant), R.body, 0, 0, 0.0);
  if (variant === 'jaguar') { R.tailG = new THREE.Group(); R.tailG.position.set(-0.78, 0.12, -0.02); R.body.add(R.tailG); const cu = new THREE.CatmullRomCurve3([[0, 0, 0], [-0.22, 0.04, 0], [-0.42, 0.0, 0], [-0.58, -0.14, 0], [-0.62, -0.34, 0]].map((p) => new THREE.Vector3(...p))); const tm = new THREE.Mesh(new THREE.TubeGeometry(cu, 24, 0.05, 8), new THREE.MeshBasicMaterial({ color: PAL.jaguar.f })), to = new THREE.Mesh(new THREE.TubeGeometry(cu, 24, 0.068, 8), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#2a1a0c' })); tip.position.set(-0.62, -0.34, 0); R.tailG.add(to, tm, tip); }
  R.head = new THREE.Group(); R.head.position.set(0.66, 0.28, 0.05); R.body.add(R.head);
  for (const k of Object.keys(FACE)) R.heads[k] = paintHead(k, variant);
  R.headSpr = mk(R.heads.chase, R.head, 0, 0, 0);
  return R;
}
export function poseBearQuad(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'grumpy', rise = 0, sit = 0, spin = 0, squash = 1, droop = 0, armsOut = 0, bounce = 0 } = st;
  R.headSpr.userData.mat.map = (R.heads[expr] || R.heads.chase).tex; R.headSpr.userData.mat.needsUpdate = true;
  const lift = Math.max(rise, sit * 0.75), rot = lift * 1.0 + amp * 0.05 * Math.sin(ph * 2) - droop * 0.05; R.body.rotation.z = rot; R.body.scale.set(squash > 1 ? 1 / Math.sqrt(squash) : 1, squash, 1);
  R.head.rotation.z = -lift * 0.55 - droop * 0.55 + amp * 0.08 * Math.sin(ph * 2 + 1);
  const L = R.legs, sw = (p) => Math.sin(p) * amp * 0.75, kn = (p) => -amp * 0.95 * Math.max(0, Math.cos(p));
  const set = (A, p, base) => setLeg(A, base + sw(p) - rot, kn(p) + (base ? -base * 0.2 : 0));
  set(L.frontNear, ph, rise * 1.5 + armsOut * 0.8 + sit * 0.3); set(L.frontFar, ph + 0.5, rise * 1.5 + armsOut * 0.8 + sit * 0.3);
  set(L.hindNear, ph + Math.PI, -sit * 0.9 + rise * 0.1); set(L.hindFar, ph + Math.PI + 0.5, -sit * 0.9 + rise * 0.1);
  const c = Math.cos(rot), s = Math.sin(rot); let low = 1e9; for (const A of Object.values(L)) { const px = A.end.x, py = A.end.y - 0.08, wy = px * s + py * c; low = Math.min(low, wy); }
  R.body.position.set(0, (Math.abs(spin) > 0.2 ? 0.05 : 0.0) - (Math.abs(spin) > 0.2 ? 0 : low) + amp * 0.07 * Math.abs(Math.sin(ph)) + bounce * 0.8, 0);
  R.tumble.position.y = 0.0; R.tumble.rotation.z = spin;
  if (R.tailG) R.tailG.rotation.z = 0.25 * Math.sin(ph * 1.0 + 1) + 0.15 + droop * 0.2;
}
