// Painterly-realistic Canadian boreal forest built from painted cards + a perspective floor. Warm low sun, haze, light shafts, dust.
import * as THREE from 'three';
const rnd = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const HAZE = '#cfd6cc', SUN = '#ffd98a';
const T = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const lin = (x, y0, y1, stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
function soft(x, cx, cy, rx, ry, col, a) { x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.restore(); }

export function paintSky() {
  const W = 1400, H = 1920, c = cvs(W, H), x = c.getContext('2d'), r = rnd(5);
  x.fillStyle = lin(x, 0, H, [[0, '#5d93d1'], [0.3, '#8db9e0'], [0.55, '#cfe0e8'], [0.7, '#f5ead0'], [1, '#f8e3b8']]); x.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const cx = r() * W, cy = 150 + r() * 850, s = 90 + r() * 220; for (let k = 0; k < 7; k++) soft(x, cx + (r() - 0.5) * s * 1.2, cy + (r() - 0.5) * s * 0.25, s * (0.35 + r() * 0.3), s * 0.16, 'rgba(255,255,255,A)', 0.2 + r() * 0.15); }
  soft(x, 320, 880, 520, 520, 'rgba(255,225,150,A)', 0.55); soft(x, 320, 880, 160, 160, 'rgba(255,248,220,A)', 0.9);
  return c;
}
export function paintMountains() {
  const W = 1800, H = 800, c = cvs(W, H), x = c.getContext('2d'), r = rnd(9);
  const ridge = (base, amp, seed, col, snow) => {
    const rr = rnd(seed), pts = []; let y = base; for (let i = 0; i <= 90; i++) { const t = i / 90; y = base - amp * (0.5 + 0.5 * Math.sin(t * 7 + seed) * 0.6 + 0.4 * Math.sin(t * 19 + seed * 2)) - rr() * amp * 0.25; pts.push([t * W, y]); }
    x.beginPath(); x.moveTo(0, H); pts.forEach((p) => x.lineTo(...p)); x.lineTo(W, H); x.closePath(); x.fillStyle = lin(x, base - amp * 1.4, H, [[0, col[0]], [0.5, col[1]], [1, col[2]]]); x.fill();
    x.save(); x.clip(); x.strokeStyle = 'rgba(40,60,90,.18)'; x.lineWidth = 5; for (let i = 0; i < 40; i++) { const px = rr() * W, py = base - amp * (0.2 + rr()); x.beginPath(); x.moveTo(px, py); x.lineTo(px + 40 + rr() * 80, py + 110 + rr() * 90); x.stroke(); }
    if (snow) { x.fillStyle = 'rgba(250,252,255,.9)'; for (let i = 1; i < pts.length - 1; i++) { if (pts[i][1] < base - amp * 0.95) { x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.lineTo(pts[i + 1][0], pts[i + 1][1]); x.lineTo(pts[i][0] + (rr() - 0.5) * 30, pts[i][1] + 60 + rr() * 70); x.closePath(); x.fill(); } } }
    x.restore();
  };
  ridge(560, 300, 2, ['#9fb1c8', '#b7c6d6', '#dbe4e8'], true); ridge(640, 210, 5, ['#7f95b0', '#9eb2c4', '#c9d6da'], false);
  x.fillStyle = lin(x, 440, H, [[0, 'rgba(240,235,215,0)'], [1, 'rgba(240,235,215,.9)']]); x.fillRect(0, 440, W, H - 440);
  return c;
}
function conifer(x, cx, base, bh, bw, r, tones, lightSide, hz) {
  const trunkW = bw * 0.07, trunkTop = base - bh * 0.5;
  const tg = x.createLinearGradient(cx - trunkW, 0, cx + trunkW, 0); tg.addColorStop(0, mix('#6b5440', HAZE, hz)); tg.addColorStop(1, mix('#2f2318', HAZE, hz));
  x.fillStyle = tg; x.beginPath(); x.moveTo(cx - trunkW * 1.3, base + 20); x.lineTo(cx - trunkW * 0.7, trunkTop); x.lineTo(cx + trunkW * 0.7, trunkTop); x.lineTo(cx + trunkW * 1.3, base + 20); x.closePath(); x.fill();
  x.strokeStyle = mix('#241a12', HAZE, hz); x.globalAlpha = 0.4; x.lineWidth = 2; for (let i = 0; i < 8; i++) { const o = (r() - 0.5) * trunkW * 1.6; x.beginPath(); x.moveTo(cx + o, base); x.lineTo(cx + o * 0.7, trunkTop); x.stroke(); } x.globalAlpha = 1;
  const n = 10;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), yb = base - bh * (0.14 + 0.8 * k), w = bw * 0.5 * (1 - 0.86 * k), h = bh * 0.15, drop = bh * 0.035;
    const pts = [[cx, yb - h]]; const m = 9; for (let j = 0; j <= m; j++) { const u = j / m, ex = cx - w + 2 * w * u, ey = yb + (j % 2 ? drop : -drop * 0.3) + (r() - 0.5) * drop; pts.push([ex, ey]); }
    x.beginPath(); pts.forEach((p, q) => (q ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fillStyle = mix(tones[0], HAZE, hz); x.fill();
    const cnt = Math.round(70 + w * 0.9); x.save(); x.beginPath(); pts.forEach((p, q) => (q ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.clip();
    for (let q = 0; q < cnt; q++) { const u = r(), v = r(), px = cx - w * (1 - v * 0.2) + 2 * w * u * (1 - v * 0.2) * 0.5 + (u - 0.5) * w * 0.9, py = yb - h * (1 - v) + v * drop * 0.9, l = 8 + r() * 14 * (1 - k * 0.5), ang = Math.PI / 2 + (px - cx) / w * 0.5 + (r() - 0.5) * 0.4, lit = (px < cx ? lightSide : -lightSide) > 0 ? r() * 0.7 : r() * 0.25; x.strokeStyle = mix(mix(tones[1], tones[2], lit), HAZE, hz); x.globalAlpha = 0.75; x.lineWidth = 2 + r() * 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(ang) * l * 0.5, py + Math.sin(ang) * l); x.stroke(); }
    x.restore(); x.globalAlpha = 1;
  }
}
function aspen(x, cx, base, bh, r, hz) {
  x.fillStyle = mix('#e9e4d6', HAZE, hz); x.beginPath(); x.moveTo(cx - 14, base + 10); x.lineTo(cx - 9, base - bh * 0.7); x.lineTo(cx + 9, base - bh * 0.7); x.lineTo(cx + 14, base + 10); x.closePath(); x.fill(); x.fillStyle = mix('#2c2a28', HAZE, hz); for (let i = 0; i < 9; i++) x.fillRect(cx - 12 + r() * 20, base - r() * bh * 0.6, 8, 4);
  for (let i = 0; i < 180; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * bh * 0.32, px = cx + Math.cos(a) * d, py = base - bh * 0.78 + Math.sin(a) * d * 0.9; x.fillStyle = mix(['#e8c23a', '#d9a128', '#f0d65a', '#c88a24'][i % 4], HAZE, hz); x.globalAlpha = 0.85; x.beginPath(); x.ellipse(px, py, 9, 6, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
}
export function paintForestLayer(layer, seed = 1) {
  const W = 1400, H = 1920, c = cvs(W, H), x = c.getContext('2d'), r = rnd(seed * 31 + layer * 7);
  const hz = [0.42, 0.14, 0.0][layer], base = [1240, 1340, 1700][layer], n = [11, 7, 3][layer], size = [330, 520, 760][layer];
  const tones = [['#2a4d36', '#3f6a45', '#7ea35a'], ['#1f3f2b', '#2f5a37', '#6b9448'], ['#1a3626', '#2a5233', '#5f8c44']][layer];
  if (layer < 2) { const gtop = base - 30; x.fillStyle = lin(x, gtop, H, [[0, mix('#5a6b3a', HAZE, hz)], [1, mix('#3b3a24', HAZE, hz * 0.7)]]); x.fillRect(0, gtop, W, H - gtop); }
  for (let i = 0; i < n; i++) { const cx = (i + 0.5) / n * W + (r() - 0.5) * 140, bw = size * (0.7 + r() * 0.5), bh = bw * (2.3 + r() * 0.9), yb = base + (r() - 0.5) * 24; if (layer < 2 && r() < 0.22) aspen(x, cx, yb, bh * 0.75, r, hz); else conifer(x, cx, yb, bh, bw, r, tones, 1, hz); }
  if (layer < 2) { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = lin(x, base - 900, base + 60, [[0, `rgba(207,214,204,${hz * 0.4})`], [1, `rgba(207,214,204,${hz * 0.9})`]]); x.fillRect(0, 0, W, H); x.restore(); }
  return c;
}
export function paintNear(seed = 1) {
  const W = 1400, H = 1920, c = cvs(W, H), x = c.getContext('2d'), r = rnd(seed * 17 + 3);
  for (const cx of [0.07 * W, 0.93 * W]) {
    const tw = 140 + r() * 40, g = x.createLinearGradient(cx - tw, 0, cx + tw, 0); g.addColorStop(0, '#5a4a3a'); g.addColorStop(0.45, '#3f3226'); g.addColorStop(1, '#1f1812'); x.fillStyle = g; x.beginPath(); x.moveTo(cx - tw, H + 10); x.bezierCurveTo(cx - tw * 0.85, 1200, cx - tw * 0.75, 500, cx - tw * 0.7, -10); x.lineTo(cx + tw * 0.7, -10); x.bezierCurveTo(cx + tw * 0.75, 500, cx + tw * 0.9, 1200, cx + tw * 1.1, H + 10); x.closePath(); x.fill();
    x.save(); x.clip(); for (let i = 0; i < 160; i++) { const o = (r() - 0.5) * tw * 2, y0 = r() * H, l = 80 + r() * 260; x.strokeStyle = r() > 0.35 ? 'rgba(18,12,8,.55)' : 'rgba(150,120,90,.3)'; x.lineWidth = 3 + r() * 5; x.beginPath(); x.moveTo(cx + o, y0); x.quadraticCurveTo(cx + o + (r() - 0.5) * 20, y0 + l * 0.5, cx + o + (r() - 0.5) * 24, y0 + l); x.stroke(); }
    for (let i = 0; i < 26; i++) soft(x, cx + (r() - 0.5) * tw * 1.5, 300 + r() * 1400, 60 + r() * 60, 30 + r() * 40, 'rgba(143,170,112,A)', 0.5);
    for (let i = 0; i < 10; i++) soft(x, cx + (r() - 0.5) * tw * 1.6, 1700 + r() * 200, 120, 60, 'rgba(70,110,50,A)', 0.7); x.restore();
    x.fillStyle = 'rgba(255,215,140,.22)'; x.beginPath(); x.rect(cx - tw, 0, 22, H); x.fill();
  }
  const fern = (fx, fy, s) => { for (let f = 0; f < 11; f++) { const ang = -Math.PI / 2 + (f / 10 - 0.5) * 2.5, len = s * (0.7 + r() * 0.5); let px = fx, py = fy; x.strokeStyle = '#2f5d2f'; x.lineWidth = 6; x.beginPath(); x.moveTo(px, py); const ex = fx + Math.cos(ang) * len, ey = fy + Math.sin(ang) * len * 0.8, cx2 = fx + Math.cos(ang) * len * 0.6, cy2 = fy + Math.sin(ang) * len * 1.0 - len * 0.2; x.quadraticCurveTo(cx2, cy2, ex, ey); x.stroke(); for (let k = 1; k < 14; k++) { const t = k / 14, qx = (1 - t) * (1 - t) * px + 2 * (1 - t) * t * cx2 + t * t * ex, qy = (1 - t) * (1 - t) * py + 2 * (1 - t) * t * cy2 + t * t * ey, l = s * 0.16 * (1 - t * 0.7); for (const sd of [-1, 1]) { x.strokeStyle = r() > 0.5 ? '#4d8a3f' : '#3a7034'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + sd * l * Math.cos(ang + 1.0), qy + sd * l * Math.sin(ang + 1.0) + l * 0.4); x.stroke(); } } } };
  for (let i = 0; i < 7; i++) fern(150 + i * 190 + (r() - 0.5) * 60, 1930, 300 + r() * 160);
  return c;
}
export function paintFloor() {
  const W = 1024, H = 1024, c = cvs(W, H), x = c.getContext('2d'), r = rnd(77);
  x.fillStyle = '#4e6431'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) soft(x, r() * W, r() * H, 40 + r() * 90, 20 + r() * 40, r() > 0.5 ? 'rgba(86,112,52,A)' : 'rgba(52,70,36,A)', 0.55);
  const edge = (y) => y + Math.sin(y * 0.1) * 0; x.beginPath(); x.moveTo(0, 400); for (let i = 0; i <= 32; i++) x.lineTo(i / 32 * W, 400 + Math.sin(i * 0.9) * 14 + Math.sin(i * 2.3) * 8); for (let i = 32; i >= 0; i--) x.lineTo(i / 32 * W, 690 + Math.sin(i * 1.1 + 1) * 14 + Math.sin(i * 1.9) * 8); x.closePath();
  x.fillStyle = lin(x, 400, 690, [[0, '#8a6b45'], [0.5, '#9c7b50'], [1, '#7e5f3c']]); x.fill(); x.save(); x.clip();
  for (let i = 0; i < 130; i++) soft(x, r() * W, 400 + r() * 290, 30 + r() * 60, 8 + r() * 14, r() > 0.5 ? 'rgba(190,150,100,A)' : 'rgba(80,56,34,A)', 0.4);
  for (let i = 0; i < 900; i++) { x.strokeStyle = ['#c9a56c', '#5b3f26', '#a37d4c', '#d8c08a'][i % 4]; x.globalAlpha = 0.5; x.lineWidth = 1.5 + r() * 2; const px = r() * W, py = 400 + r() * 290, l = 8 + r() * 16, a = r() * 6.28; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l * 0.35); x.stroke(); }
  x.globalAlpha = 1; for (let i = 0; i < 70; i++) { x.fillStyle = ['#c9c1b2', '#8d8678', '#6f685c'][i % 3]; x.beginPath(); x.ellipse(r() * W, 410 + r() * 270, 3 + r() * 7, 2 + r() * 4, r() * 3, 0, 7); x.fill(); }
  x.restore();
  for (let i = 0; i < 1400; i++) { const py = r() > 0.5 ? r() * 380 : 700 + r() * 324, px = r() * W; x.strokeStyle = ['#7ea04a', '#35502a', '#a3b865', '#2a3e22'][i % 4]; x.globalAlpha = 0.65; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 9, py - 10 - r() * 14); x.stroke(); }
  x.globalAlpha = 1; for (let i = 0; i < 90; i++) { x.save(); x.translate(r() * W, r() * H); x.rotate(r() * 6); x.fillStyle = ['#d9822a', '#c8641e', '#e6b03a', '#9a4a1c'][i % 4]; x.beginPath(); x.ellipse(0, 0, 7 + r() * 5, 3 + r() * 3, 0, 0, 7); x.fill(); x.restore(); }
  for (let i = 0; i < 22; i++) { x.strokeStyle = '#4b3524'; x.lineWidth = 5; x.globalAlpha = 0.75; const px = r() * W, py = r() * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 40 + r() * 60, py + (r() - 0.5) * 8); x.stroke(); } x.globalAlpha = 1;
  return c;
}
const fogTex = () => { const c = cvs(8, 256), x = c.getContext('2d'); x.fillStyle = lin(x, 0, 256, [[0, 'rgba(235,238,225,0)'], [0.55, 'rgba(235,238,225,.75)'], [1, 'rgba(235,238,225,0)']]); x.fillRect(0, 0, 8, 256); return T(c); };
const shaftTex = () => { const c = cvs(64, 256), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,230,160,0)'); g.addColorStop(0.5, 'rgba(255,230,160,1)'); g.addColorStop(1, 'rgba(255,230,160,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); x.globalCompositeOperation = 'destination-in'; x.fillStyle = lin(x, 0, 256, [[0, 'rgba(0,0,0,0)'], [0.2, 'rgba(0,0,0,1)'], [0.8, 'rgba(0,0,0,.8)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, 64, 256); return T(c); };
export function buildRealScene(scene) {
  const card = (tex, w, h, x, y, z, order, extra = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.01, depthWrite: false, fog: false, ...extra })); m.position.set(x, y, z); m.renderOrder = order; scene.add(m); return m; };
  const sky = T(paintSky()); [-1, 0, 1].forEach((k) => card(sky, 90, 60, k * 90 + 8, 22, -80, 0));
  const mt = T(paintMountains()); [-1, 0, 1].forEach((k) => card(mt, 120, 53, k * 118 + 8, 12.8, -58, 1));
  const layers = [[0, 28, 3.8, -30, 2], [1, 24, 4.63, -16, 3], [2, 13, 4.5, -3, 8]];
  layers.forEach(([L, h, cy, z, order]) => { const ts = L === 2 ? [T(paintNear(1)), T(paintNear(2))] : [T(paintForestLayer(L, 1)), T(paintForestLayer(L, 2))], w = h * 0.73 * (L === 2 ? 1.4 : 1.25) * 1.0; for (let k = -6; k <= 6; k++) { const m = card(ts[(k + 12) % 2], w, h, k * w * 0.98 + 8, cy, z, order); if (L < 2 && k % 2) m.scale.x = -1; } });
  const fT = T(paintFloor(), true); fT.repeat.set(26, 10); const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 90).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: fT, fog: true })); floor.position.set(8, 0, -18); scene.add(floor);
  const ft = fogTex(); [[-24, 5.5, 30, 0.9], [-11, 3.2, 22, 0.7]].forEach(([z, y, h, o], i) => { const m = card(ft, 260, h, 8, y + h / 2 - 1.5, z, 4 + i * 2, { opacity: o }); });
  const st = shaftTex(), shafts = []; for (let i = 0; i < 7; i++) { const m = card(st, 2.5 + (i % 3), 40, -10 + i * 6.5, 12, -9 - (i % 4) * 5, 5, { blending: THREE.AdditiveBlending, opacity: 0.0 }); m.rotation.z = 0.5 + (i % 3) * 0.05; shafts.push(m); }
  const pos = new Float32Array(260 * 3), r = rnd(4); for (let i = 0; i < 260; i++) { pos[i * 3] = -14 + r() * 50; pos[i * 3 + 1] = 0.2 + r() * 5; pos[i * 3 + 2] = -9 + r() * 15; }
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: '#fff0b8', size: 0.07, transparent: true, opacity: 0.8, depthWrite: false, fog: false })); motes.renderOrder = 9; scene.add(motes);
  scene.background = new THREE.Color('#cfd6cc'); scene.fog = new THREE.Fog('#cdd3c6', 30, 110);
  return { update(t, camX) { shafts.forEach((m, i) => (m.material.opacity = 0.10 + 0.05 * Math.sin(t * 0.6 + i * 1.7))); motes.position.set(0.4 * Math.sin(t * 0.3), 0.3 * Math.sin(t * 0.5), 0); } };
}
