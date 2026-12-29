// True side-view cut-out puppets (profile art), facing +x. Camper "Ben" and a quadruped bear (brown / black / polar variants).
import * as THREE from 'three';
import { cv, tex, rng, PPM } from './paint.js';
import { mk, SPRITE_MATS } from './rig.js';

const INK = '#1d1511';
const ink = (x, w = 6) => { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
const grad = (x, x0, y0, x1, y1, a, b, m) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); if (m) g.addColorStop(0.5, m); g.addColorStop(1, b); return g; };
const grain = (x, W, H, seed, a = 0.05) => { const r = rng(seed); x.save(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < W * H / 220; i++) { x.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; x.fillRect(r() * W, r() * H, 2 + r() * 3, 1 + r() * 2); } x.restore(); };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const spec = (c, ax, ay) => ({ tex: tex(c), w: c.width / PPM, h: c.height / PPM, ax, ay });
const SKIN = '#f3c9a0', SKIN_D = '#d9a47e', COAT = '#f2c230', COAT_D = '#c99a16', PANTS = '#3f6b9e', PANTS_D = '#2c4d78', BOOT = '#6b4426';

// ------------------------------------------------------------------ Ben parts
export function paintHeadSide(expr = 'happy') {
  const W = 280, H = 280, c = cv(W, H), x = c.getContext('2d'), cx = 125, cy = 150, r = 84;
  // ear, face, nose
  x.beginPath(); x.ellipse(cx - 14, cy + 6, 16, 22, 0, 0, 7); x.fillStyle = SKIN_D; x.fill(); ink(x, 5);
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = grad(x, cx - r, cy - r, cx + r, cy + r, '#fbdcb8', SKIN_D); x.fill(); ink(x, 7);
  x.beginPath(); x.ellipse(cx + r - 4, cy + 22, 17, 15, 0, 0, 7); x.fillStyle = '#eeaf8a'; x.fill(); ink(x, 5);
  // beanie
  x.beginPath(); x.moveTo(cx - r - 6, cy - 10); x.bezierCurveTo(cx - r - 10, cy - 118, cx + r + 6, cy - 112, cx + r + 4, cy - 26); x.quadraticCurveTo(cx, cy - 40, cx - r - 6, cy - 10); x.closePath(); x.fillStyle = grad(x, 0, cy - 110, 0, cy - 10, '#ee5a4c', '#b82824'); x.fill(); ink(x, 7);
  x.save(); x.clip(); x.strokeStyle = 'rgba(80,10,10,.3)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(cx - 100 + i * 24, cy - 120); x.lineTo(cx - 90 + i * 24, cy - 20); x.stroke(); } x.restore();
  x.save(); x.translate(cx, cy - 26); x.rotate(-0.08); rr(x, -r - 10, -16, 2 * r + 24, 30, 11); x.fillStyle = '#f6eedd'; x.fill(); ink(x, 6); x.fillStyle = '#d6342f'; for (let i = 0; i < 7; i++) x.fillRect(-r - 2 + i * 26, -12, 11, 22); x.restore();
  x.beginPath(); x.arc(cx - 40, cy - 116, 24, 0, 7); x.fillStyle = '#f6eedd'; x.fill(); ink(x, 6);
  // face by expression
  const ex = cx + 40, ey = cy + 2;
  const eye = (o = {}) => { const { w = 21, h = 26, px = 5, py = 0, pr = 9, open = 1 } = o; x.beginPath(); x.ellipse(ex, ey, w, h * open, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); ink(x, 5); x.beginPath(); x.arc(ex + px, ey + py, pr, 0, 7); x.fillStyle = '#1b2b3a'; x.fill(); x.beginPath(); x.arc(ex + px - pr * 0.3, ey + py - pr * 0.4, pr * 0.35, 0, 7); x.fillStyle = '#fff'; x.fill(); };
  const brow = (a, dy = -36, len = 36, w = 9) => { x.save(); x.translate(ex, ey + dy); x.rotate(a); x.beginPath(); x.moveTo(-len / 2, 0); x.lineTo(len / 2, 0); x.lineWidth = w; x.lineCap = 'round'; x.strokeStyle = '#4a2c18'; x.stroke(); x.restore(); };
  const cheek = (a = 0.4) => { x.beginPath(); x.ellipse(cx + 48, cy + 44, 20, 12, 0, 0, 7); x.fillStyle = `rgba(228,100,92,${a})`; x.fill(); };
  const mouth = { smile: () => { x.beginPath(); x.arc(cx + 56, cy + 52, 24, 0.15 * Math.PI, 0.85 * Math.PI); ink(x, 7); }, flat: () => { x.beginPath(); x.moveTo(cx + 36, cy + 62); x.quadraticCurveTo(cx + 56, cy + 56, cx + 76, cy + 64); ink(x, 7); }, o: () => { x.beginPath(); x.ellipse(cx + 58, cy + 60, 15, 22, 0, 0, 7); x.fillStyle = '#5a1a1a'; x.fill(); ink(x, 6); },
    open: () => { x.beginPath(); x.moveTo(cx + 30, cy + 44); x.quadraticCurveTo(cx + 66, cy + 36, cx + 82, cy + 52); x.quadraticCurveTo(cx + 80, cy + 104, cx + 52, cy + 108); x.quadraticCurveTo(cx + 28, cy + 96, cx + 30, cy + 44); x.closePath(); x.fillStyle = '#4e1414'; x.fill(); ink(x, 6); x.beginPath(); x.ellipse(cx + 56, cy + 96, 18, 9, 0, 0, 7); x.fillStyle = '#e27a7a'; x.fill(); x.fillStyle = '#fff'; x.fillRect(cx + 36, cy + 44, 40, 9); }, wavy: () => { x.beginPath(); x.moveTo(cx + 30, cy + 62); x.quadraticCurveTo(cx + 44, cy + 50, cx + 56, cy + 62); x.quadraticCurveTo(cx + 68, cy + 74, cx + 82, cy + 60); ink(x, 7); } };
  if (expr === 'happy') { eye({ px: 6 }); brow(-0.1); cheek(); mouth.smile(); }
  else if (expr === 'look') { eye({ px: -9, pr: 9 }); brow(0.18); mouth.flat(); }
  else if (expr === 'shock') { eye({ w: 28, h: 34, pr: 6, px: 3 }); brow(-0.4, -50, 40); mouth.o(); }
  else if (expr === 'scream') { eye({ w: 24, h: 28, pr: 5, py: -1 }); brow(0.5, -44, 42, 10); mouth.open(); x.beginPath(); x.moveTo(cx + 18, cy - 34); x.quadraticCurveTo(cx - 6, cy - 54, cx - 12, cy - 26); x.fillStyle = 'rgba(120,190,255,.9)'; x.fill(); ink(x, 3); }
  else if (expr === 'pant') { eye({ h: 14, py: 4 }); brow(0.4, -28); mouth.o(); }
  else if (expr === 'relief') { x.beginPath(); x.arc(ex, ey + 8, 18, 1.15 * Math.PI, 1.85 * Math.PI); ink(x, 8); brow(-0.2, -28); cheek(0.55); mouth.smile(); }
  else if (expr === 'dread') { eye({ w: 20, h: 25, pr: 5 }); brow(-0.45, -42); mouth.wavy(); }
  // glasses
  x.beginPath(); x.arc(ex, ey, 36, 0, 7); x.lineWidth = 5; x.strokeStyle = '#2a3340'; x.stroke(); x.beginPath(); x.moveTo(ex - 36, ey - 4); x.lineTo(cx - 22, cy - 6); x.stroke();
  grain(x, W, H, 5); return spec(c, 0.44, 0.2);
}
export function paintTorsoSide() {
  const W = 220, H = 330, c = cv(W, H), x = c.getContext('2d');
  // backpack (behind, to the left of a right-facing body)
  rr(x, 0, 36, 78, 220, 26); x.fillStyle = grad(x, 0, 0, 80, 0, '#f08a3a', '#b8561c'); x.fill(); ink(x, 7);
  rr(x, 12, 70, 52, 70, 12); x.fillStyle = '#d6342f'; x.fill(); ink(x, 4); x.fillStyle = '#fff'; x.fillRect(26, 84, 24, 42); x.fillStyle = '#d6342f'; x.beginPath(); x.arc(38, 105, 9, 0, 7); x.fill();
  rr(x, 6, 200, 66, 22, 8); x.fillStyle = '#8a3c14'; x.fill(); ink(x, 4);
  // jacket
  rr(x, 52, 24, 122, 276, 40); x.fillStyle = grad(x, 52, 0, 174, 0, '#ffe068', COAT_D, COAT); x.fill(); ink(x, 8);
  x.save(); rr(x, 52, 24, 122, 276, 40); x.clip(); x.strokeStyle = 'rgba(120,80,0,.28)'; x.lineWidth = 4; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(60, 70 + i * 48); x.lineTo(176, 70 + i * 48); x.stroke(); } x.restore();
  rr(x, 110, 124, 52, 56, 10); x.fillStyle = COAT_D; x.fill(); ink(x, 4);
  x.beginPath(); x.moveTo(166, 40); x.lineTo(166, 290); x.lineWidth = 5; x.strokeStyle = '#8a6a10'; x.stroke();
  x.fillStyle = '#2b2623'; x.fillRect(52, 262, 122, 14); x.fillStyle = '#d7b350'; x.fillRect(100, 262, 22, 14);
  // strap
  x.beginPath(); x.moveTo(70, 30); x.quadraticCurveTo(92, 120, 70, 250); x.lineWidth = 12; x.strokeStyle = '#34465a'; x.stroke();
  // collar
  x.beginPath(); x.ellipse(118, 26, 40, 15, 0, 0, 7); x.fillStyle = '#e8b82a'; x.fill(); ink(x, 6);
  grain(x, W, H, 7); return spec(c, 0.5, 0.1);
}
const limb = (W, H, fill, dark, o = {}) => { const c = cv(W, H), x = c.getContext('2d'); rr(x, 8, 6, W - 16, H - 12, (W - 16) / 2); x.fillStyle = grad(x, 8, 0, W - 8, 0, fill[0], dark, fill[1]); x.fill(); ink(x, 7); if (o.cuff) { rr(x, 6, H - 76, W - 12, 24, 8); x.fillStyle = '#2e3a44'; x.fill(); ink(x, 5); } if (o.glove) { x.beginPath(); x.ellipse(W / 2, H - 28, W / 2 - 3, 32, 0, 0, 7); x.fillStyle = '#2a2d33'; x.fill(); ink(x, 6); } grain(x, W, H, 9 + W); return c; };
export const paintUArmSide = (dark = 1) => spec(limb(76, 170, ['#ffe068', COAT], COAT_D), 0.5, 0.92);
export const paintFArmSide = () => spec(limb(72, 190, ['#ffe068', COAT], COAT_D, { cuff: true, glove: true }), 0.5, 0.9);
export const paintThighSide = () => spec(limb(92, 214, ['#5b8cc0', PANTS], PANTS_D), 0.5, 0.95);
export function paintShinSide() {
  const W = 150, H = 240, c = cv(W, H), x = c.getContext('2d');
  x.beginPath(); x.moveTo(22, 4); x.lineTo(80, 4); x.lineTo(84, 160); x.lineTo(22, 160); x.closePath(); x.fillStyle = grad(x, 22, 0, 84, 0, '#5b8cc0', PANTS_D, PANTS); x.fill(); ink(x, 7);
  rr(x, 18, 120, 72, 22, 8); x.fillStyle = '#f0e8d8'; x.fill(); ink(x, 5);           // sock cuff
  x.beginPath(); x.moveTo(14, 150); x.lineTo(88, 150); x.lineTo(96, 180); x.quadraticCurveTo(142, 190, 144, 214); x.lineTo(144, 232); x.lineTo(12, 232); x.lineTo(10, 170); x.closePath(); x.fillStyle = grad(x, 0, 150, 0, 232, '#8a5a34', '#4e2e1a'); x.fill(); ink(x, 7);
  x.fillStyle = '#d9cdb6'; x.fillRect(12, 222, 134, 10);
  x.strokeStyle = '#efe6d0'; x.lineWidth = 5; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(36 + i * 14, 166 + i * 3); x.lineTo(60 + i * 16, 178 + i * 6); x.stroke(); }
  grain(x, W, H, 21); return spec(c, 0.3, 0.97);
}
const darken = (s, f = 0.72) => { const src = s.tex.image, c = cv(src.width, src.height), x = c.getContext('2d'); x.filter = `brightness(${f})`; x.drawImage(src, 0, 0); return { ...s, tex: tex(c) }; };

export function buildSideCamper() {
  const root = new THREE.Group(), heads = {};
  for (const e of ['happy', 'look', 'shock', 'scream', 'pant', 'relief', 'dread']) heads[e] = paintHeadSide(e);
  const S = { torso: paintTorsoSide(), uarm: paintUArmSide(), farm: paintFArmSide(), thigh: paintThighSide(), shin: paintShinSide() }, F = { uarm: darken(S.uarm), farm: darken(S.farm), thigh: darken(S.thigh), shin: darken(S.shin) };
  const hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  const legs = [0, 1].map((i) => { const sp = i ? F : S, thigh = mk(sp.thigh, hips, 0.02, 0.04, i ? -0.03 : 0.03, 'thigh'), shin = mk(sp.shin, thigh, 0, -0.4, 0.002, 'shin'); return { thigh, shin }; });
  const torso = mk(S.torso, hips, 0, 0, 0.0, 'torso');
  const head = mk(heads.happy, torso, 0.07, 0.6, 0.06, 'head');
  const arms = [1, 0].map((i) => { const sp = i ? F : S, up = mk(sp.uarm, torso, 0.02, 0.5, i ? -0.04 : 0.08, 'uarm'), fo = mk(sp.farm, up, 0, -0.33, 0.003, 'farm'); return { up, fo, far: !!i }; });
  return { root, hips, legs, torso, head, arms, heads, S };
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export function poseSideCamper(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'happy', tilt = 0, lean = 0, squash = 1, hipsDrop = 0, tuck = 0, armsUp = 0, throwArm = 0, punch = 0 } = st;
  R.head.userData.mat.map = R.heads[expr].tex; R.head.userData.mat.needsUpdate = true;
  R.hips.position.y = 0.95 + amp * 0.05 * Math.abs(Math.cos(ph)) * 1.0 - hipsDrop;
  R.hips.rotation.z = -lean * 0.12;
  R.torso.rotation.z = -lean * 0.25 + tilt * 0.15; R.torso.scale.set(1 / Math.sqrt(squash), squash, 1);
  R.head.rotation.z = tilt + amp * 0.04 * Math.sin(2 * ph); R.head.position.y = 0.6 + 0.01 * amp * Math.cos(2 * ph);
  R.legs.forEach((L, i) => { const p = ph + i * Math.PI, s = Math.sin(p), c = Math.cos(p); L.thigh.rotation.z = amp * 0.75 * s + tuck * 0.9 + lean * 0.12; L.shin.rotation.z = -amp * (0.08 + 0.95 * Math.max(0, c)) - tuck * 1.7; L.thigh.scale.y = 1; L.shin.position.y = -0.4; });
  R.arms.forEach((A, i) => {
    const near = !A.far, p = ph + (near ? Math.PI : 0), s = Math.sin(p);
    A.up.rotation.z = amp * 0.85 * s + armsUp * 0.9 + (near ? 0 : -0.05) + lean * 0.2; A.fo.rotation.z = 0.25 + amp * (0.5 + 0.7 * Math.max(0, Math.cos(p))) + armsUp * 0.7; A.up.scale.y = 1; A.fo.position.y = -0.33;
    if (near && throwArm > 0) { A.up.rotation.z = lerp(A.up.rotation.z, 3.0, throwArm); A.fo.rotation.z = lerp(A.fo.rotation.z, 0.1, throwArm); }
    if (near && punch !== 0) { const w = Math.abs(punch); if (punch > 0) { A.up.rotation.z = lerp(A.up.rotation.z, 1.57, w); A.fo.rotation.z = lerp(A.fo.rotation.z, 0, w); } else { A.up.rotation.z = lerp(A.up.rotation.z, -0.95, w); A.fo.rotation.z = lerp(A.fo.rotation.z, 2.0, w); } }
    if (!near && punch !== 0) { A.up.rotation.z = lerp(A.up.rotation.z, punch > 0 ? -0.9 : 0.8, Math.abs(punch)); A.fo.rotation.z = lerp(A.fo.rotation.z, 1.0, Math.abs(punch) * 0.8); }
  });
}

// ------------------------------------------------------------------ Bear parts (profile, facing +x)
const FUR = '#7a5233', FUR_D = '#4c311e', FUR_L = '#a37548', MUZ = '#caa57b';
const fur = (x, path, W, H, seed, n = 520) => { x.save(); path(); x.clip(); const r = rng(seed); for (let i = 0; i < n; i++) { const px = r() * W, py = r() * H, l = 10 + r() * 14; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 6, py + l); x.strokeStyle = r() > 0.5 ? 'rgba(255,230,180,.16)' : 'rgba(30,15,5,.22)'; x.lineWidth = 3; x.stroke(); } x.restore(); };
export function paintBearBodySide() {
  const W = 600, H = 400, c = cv(W, H), x = c.getContext('2d');
  const path = () => { x.beginPath(); x.moveTo(40, 230); x.bezierCurveTo(30, 120, 160, 60, 270, 56); x.bezierCurveTo(400, 40, 520, 90, 560, 190); x.bezierCurveTo(580, 280, 500, 350, 360, 352); x.bezierCurveTo(220, 360, 60, 340, 40, 230); x.closePath(); };
  path(); x.fillStyle = grad(x, 0, 40, 0, 360, FUR_L, FUR_D, FUR); x.fill(); fur(x, path, W, H, 3); path(); ink(x, 9);
  x.beginPath(); x.moveTo(60, 190); x.quadraticCurveTo(30, 170, 22, 200); x.quadraticCurveTo(34, 226, 62, 214); x.fillStyle = FUR_D; x.fill(); ink(x, 6);        // tail
  grain(x, W, H, 4); return spec(c, 0.5, 0.35);
}
export function paintBearLegSide() {
  const W = 170, H = 280, c = cv(W, H), x = c.getContext('2d');
  const path = () => { x.beginPath(); x.moveTo(34, 6); x.lineTo(118, 6); x.quadraticCurveTo(130, 130, 120, 220); x.lineTo(150, 252); x.quadraticCurveTo(156, 274, 128, 274); x.lineTo(40, 274); x.quadraticCurveTo(14, 270, 22, 230); x.quadraticCurveTo(26, 120, 34, 6); x.closePath(); };
  path(); x.fillStyle = grad(x, 14, 0, 140, 0, FUR_L, FUR_D, FUR); x.fill(); fur(x, path, W, H, 5, 220); path(); ink(x, 8);
  x.fillStyle = '#efe6d2'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(114 + i * 12, 262); x.lineTo(134 + i * 12, 276); x.lineTo(110 + i * 12, 276); x.fill(); ink(x, 3); }
  grain(x, W, H, 6); return spec(c, 0.45, 0.94);
}
export function paintBearHeadSide(expr = 'grumpy') {
  const W = 420, H = 340, c = cv(W, H), x = c.getContext('2d'), cx = 140, cy = 170;
  // ear
  x.beginPath(); x.arc(cx - 30, cy - 98, 44, 0, 7); x.fillStyle = FUR; x.fill(); fur(x, () => { x.beginPath(); x.arc(cx - 30, cy - 98, 44, 0, 7); }, W, H, 8, 80); ink(x, 7); x.beginPath(); x.arc(cx - 28, cy - 96, 22, 0, 7); x.fillStyle = '#c99a7a'; x.fill(); ink(x, 4);
  // skull
  const sk = () => { x.beginPath(); x.moveTo(cx - 100, cy + 20); x.bezierCurveTo(cx - 110, cy - 90, cx + 20, cy - 130, cx + 110, cy - 70); x.bezierCurveTo(cx + 160, cy - 50, cx + 180, cy - 10, cx + 190, cy + 20); x.lineTo(cx + 150, cy + 100); x.bezierCurveTo(cx + 60, cy + 130, cx - 90, cy + 120, cx - 100, cy + 20); x.closePath(); };
  sk(); x.fillStyle = grad(x, 0, cy - 120, 0, cy + 120, FUR_L, FUR_D, FUR); x.fill(); fur(x, sk, W, H, 9, 420); sk(); ink(x, 9);
  // snout
  const sn = () => { x.beginPath(); x.moveTo(cx + 40, cy - 30); x.bezierCurveTo(cx + 120, cy - 52, cx + 214, cy - 30, cx + 228, cy + 8); x.bezierCurveTo(cx + 236, cy + 58, cx + 190, cy + 84, cx + 120, cy + 86); x.bezierCurveTo(cx + 60, cy + 86, cx + 30, cy + 40, cx + 40, cy - 30); x.closePath(); };
  const mouthOpen = expr === 'roar' || expr === 'chase' || expr === 'dazed';
  const open = expr === 'roar' ? 1 : expr === 'chase' ? 0.55 : expr === 'dazed' ? 0.25 : 0;
  if (open > 0) {                                                       // lower jaw + mouth interior
    x.save(); x.translate(cx + 60, cy + 60); x.rotate(0.55 * open);
    x.beginPath(); x.moveTo(0, 0); x.lineTo(150, -4); x.quadraticCurveTo(170, 20, 140, 44); x.lineTo(10, 54); x.quadraticCurveTo(-20, 30, 0, 0); x.closePath(); x.fillStyle = '#4a0e12'; x.fill(); ink(x, 7);
    x.beginPath(); x.ellipse(70, 38, 54, 14, 0, 0, 7); x.fillStyle = '#e8738a'; x.fill();
    x.fillStyle = '#f8f2e2'; for (const px of [28, 70, 118]) { x.beginPath(); x.moveTo(px, 4); x.lineTo(px + 10, -22 * Math.min(1, open + 0.4)); x.lineTo(px + 22, 4); x.fill(); ink(x, 3); }
    x.restore();
  }
  sn(); x.fillStyle = grad(x, 0, cy - 40, 0, cy + 90, '#e2c39a', '#a4825a', MUZ); x.fill(); ink(x, 8);
  if (open > 0) { x.fillStyle = '#f8f2e2'; for (const px of [150, 185]) { x.beginPath(); x.moveTo(cx + px - 8, cy + 74); x.lineTo(cx + px, cy + 74 + 26 * open + 10); x.lineTo(cx + px + 10, cy + 74); x.fill(); ink(x, 3); } }
  // nose
  x.beginPath(); x.ellipse(cx + 226, cy + 4, 24, 30, 0.2, 0, 7); x.fillStyle = '#17110e'; x.fill(); ink(x, 5); x.beginPath(); x.ellipse(cx + 218, cy - 8, 8, 10, 0.2, 0, 7); x.fillStyle = 'rgba(255,255,255,.5)'; x.fill();
  if (!mouthOpen) { x.beginPath(); x.moveTo(cx + 222, cy + 34); x.quadraticCurveTo(cx + 190, cy + 62, cx + 120, cy + 64); ink(x, 7); }
  // eye + brow
  const ex = cx + 100, ey = cy - 38, brow = (a, dy = -34, w = 15) => { x.save(); x.translate(ex, ey + dy); x.rotate(a); x.beginPath(); x.moveTo(-34, 0); x.lineTo(34, 0); x.lineWidth = w; x.lineCap = 'round'; x.strokeStyle = FUR_D; x.stroke(); x.restore(); };
  const eye = (o = {}) => { const { w = 22, h = 20, px = 6, narrow = false } = o; x.beginPath(); x.ellipse(ex, ey, w, narrow ? 9 : h, 0, 0, 7); x.fillStyle = '#f1e8d0'; x.fill(); ink(x, 5); x.beginPath(); x.arc(ex + px, ey + 1, narrow ? 7 : 11, 0, 7); x.fillStyle = '#17110e'; x.fill(); x.beginPath(); x.arc(ex + px - 3, ey - 4, 3.5, 0, 7); x.fillStyle = '#fff'; x.fill(); };
  if (expr === 'grumpy') { eye(); brow(0.35); }
  else if (expr === 'sneak') { eye({ narrow: true, px: 8 }); brow(0.5); }
  else if (expr === 'roar') { eye({ w: 24, h: 17, px: 7 }); brow(0.62); }
  else if (expr === 'chase') { eye({ w: 23, h: 18, px: 9 }); brow(0.58); }
  else if (expr === 'dazed') { x.beginPath(); x.arc(ex, ey, 30, 0, 7); x.fillStyle = '#f1e8d0'; x.fill(); ink(x, 5); x.beginPath(); for (let a = 0; a < 19; a += 0.2) x.lineTo(ex + Math.cos(a) * a * 1.4, ey + Math.sin(a) * a * 1.4); x.strokeStyle = '#222'; x.lineWidth = 4; x.stroke(); brow(-0.1, -42); x.beginPath(); x.roundRect(cx + 120, cy + 76, 44, 70, 20); x.fillStyle = '#e8738a'; x.fill(); ink(x, 6); }
  else if (expr === 'happy') { x.beginPath(); x.arc(ex, ey + 6, 20, 1.15 * Math.PI, 1.85 * Math.PI); ink(x, 8); brow(-0.15); }
  else if (expr === 'plead') { x.beginPath(); x.ellipse(ex, ey, 34, 38, 0, 0, 7); x.fillStyle = '#17110e'; x.fill(); ink(x, 5); for (const [dx, dy, r2] of [[-10, -12, 13], [9, 10, 6]]) { x.beginPath(); x.arc(ex + dx, ey + dy, r2, 0, 7); x.fillStyle = '#fff'; x.fill(); } brow(-0.45, -56, 14); }
  grain(x, W, H, 12); return spec(c, 0.28, 0.42);
}
const TINTS = { brown: null, black: 'brightness(0.42) saturate(0.7)', polar: 'grayscale(0.9) brightness(2.1) contrast(0.92)' };
const tintSpec = (s, f) => { if (!f) return s; const src = s.tex.image, c = cv(src.width, src.height), x = c.getContext('2d'); x.filter = f; x.drawImage(src, 0, 0); return { ...s, tex: tex(c) }; };
export function buildSideBear(variant = 'brown') {
  const f = TINTS[variant], root = new THREE.Group(), heads = {};
  for (const e of ['grumpy', 'sneak', 'roar', 'chase', 'dazed', 'happy', 'plead']) heads[e] = tintSpec(paintBearHeadSide(e), f);
  const S = { body: tintSpec(paintBearBodySide(), f), leg: tintSpec(paintBearLegSide(), f) }, D = { leg: darken(S.leg, 0.7) };
  const hips = new THREE.Group(); root.add(hips);
  const body = mk(S.body, hips, 0, 0.78, 0, 'body');
  const hind = [1, 0].map((i) => mk(i ? D.leg : S.leg, body, -0.32, -0.12, i ? -0.04 : 0.04, 'hind'));
  const front = [1, 0].map((i) => mk(i ? D.leg : S.leg, body, 0.35, -0.12, i ? -0.04 : 0.04, 'front'));
  const head = mk(heads.grumpy, body, 0.42, 0.14, 0.08, 'bhead');
  return { root, hips, body, hind, front, head, heads };
}
export function poseSideBear(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'grumpy', rise = 0, sit = 0, spin = 0, squash = 1, droop = 0, armsOut = 0, bounce = 0 } = st;
  R.head.userData.mat.map = R.heads[expr].tex; R.head.userData.mat.needsUpdate = true;
  const gal = Math.abs(Math.sin(ph));
  R.hips.position.y = amp * 0.16 * gal + bounce - 0.34 * sit; R.hips.rotation.z = spin;
  const lift = Math.max(rise, sit * 0.8);
  R.body.position.y = 0.78 + 0.3 * lift; R.body.rotation.z = 1.05 * lift + amp * 0.07 * Math.sin(ph * 2); R.body.scale.set(1 / Math.sqrt(squash), squash, 1);
  R.head.rotation.z = -0.55 * droop - 0.5 * lift + amp * 0.1 * Math.sin(ph * 2 + 1);
  R.head.position.y = 0.14 - 0.06 * droop;
  const swing = (L, p, base, k) => { L.rotation.z = base + k * Math.sin(p); L.scale.y = 1 - Math.max(0, Math.cos(p)) * 0.1 * amp; };
  R.front.forEach((L, i) => swing(L, ph + i * 0.9, lift * 1.1 + armsOut * 1.6 + (sit > 0 ? 0.3 : 0), amp * 0.95));
  R.hind.forEach((L, i) => swing(L, ph + Math.PI + i * 0.9, sit * 1.3 - lift * 0.6, amp * 0.9));
}
