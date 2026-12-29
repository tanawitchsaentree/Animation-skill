// Amazon rainforest: real 3D (lit, shadow-casting) with painted textures. Trail runs along +x at z=0, depth goes to -z.
import * as THREE from 'three';
import * as TL from './timeline.js';
const rnd = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const T = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; };
const lin = (x, y0, y1, st) => { const g = x.createLinearGradient(0, y0, 0, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };

function barkTex(seed) {
  const W = 512, H = 1024, c = cvs(W, H), x = c.getContext('2d'), r = rnd(seed); x.fillStyle = '#5a4531'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const px = r() * W, w = 4 + r() * 18; x.fillStyle = `rgba(${r() > 0.5 ? '30,20,12' : '120,95,65'},${0.12 + r() * 0.2})`; x.fillRect(px, 0, w, H); }
  for (let i = 0; i < 90; i++) { const px = r() * W, py = r() * H; x.strokeStyle = 'rgba(20,12,8,.5)'; x.lineWidth = 2 + r() * 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 20, py + 40 + r() * 140); x.stroke(); }
  for (let i = 0; i < 40; i++) { const px = r() * W, py = r() * H; x.fillStyle = `rgba(${70 + r() * 30},${120 + r() * 40},50,${0.35 + r() * 0.3})`; x.beginPath(); x.ellipse(px, py, 20 + r() * 50, 10 + r() * 40, r() * 3, 0, 7); x.fill(); }
  return T(c, true);
}
function groundTex() {
  const W = 1024, c = cvs(W, W), x = c.getContext('2d'), r = rnd(3); x.fillStyle = '#3a2d1c'; x.fillRect(0, 0, W, W);
  const cols = ['#4a3a22', '#5c4528', '#3b4a24', '#6a5230', '#2c2416', '#7a5a2c', '#51602d'];
  for (let i = 0; i < 1400; i++) { x.fillStyle = cols[Math.floor(r() * cols.length)]; x.globalAlpha = 0.35 + r() * 0.5; x.beginPath(); x.ellipse(r() * W, r() * W, 6 + r() * 26, 3 + r() * 12, r() * 3, 0, 7); x.fill(); }
  x.globalAlpha = 1; for (let i = 0; i < 160; i++) { x.strokeStyle = 'rgba(20,14,8,.5)'; x.lineWidth = 1 + r() * 2.5; const px = r() * W, py = r() * W; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 80, py + (r() - 0.5) * 80); x.stroke(); }
  return T(c, true);
}
function pathTex() {
  const c = cvs(1024, 128), x = c.getContext('2d'), r = rnd(11); x.fillStyle = '#8a6a44'; x.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 900; i++) { x.fillStyle = r() > 0.5 ? 'rgba(60,40,20,.3)' : 'rgba(200,160,100,.25)'; x.fillRect(r() * 1024, r() * 128, 2 + r() * 8, 1 + r() * 4); }
  x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, 'rgba(0,0,0,1)'); g.addColorStop(0.75, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 128); return T(c, true);
}
function broadLeaf(seed, hue) {
  const W = 512, H = 256, c = cvs(W, H), x = c.getContext('2d'), r = rnd(seed); x.beginPath(); x.moveTo(8, 128); x.bezierCurveTo(120, 8, 380, 20, 504, 128); x.bezierCurveTo(380, 236, 120, 248, 8, 128); x.closePath();
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hue[0]); g.addColorStop(1, hue[1]); x.fillStyle = g; x.fill(); x.save(); x.clip();
  x.strokeStyle = 'rgba(15,40,10,.55)'; x.lineWidth = 4; x.beginPath(); x.moveTo(8, 128); x.lineTo(504, 128); x.stroke(); x.lineWidth = 2;
  for (let i = 0; i < 16; i++) { const px = 40 + i * 28; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(px, 128); x.quadraticCurveTo(px + 30, 128 + s * 50, px + 70, 128 + s * 110); x.stroke(); } }
  for (let i = 0; i < 80; i++) { x.fillStyle = `rgba(255,255,200,${r() * 0.08})`; x.fillRect(r() * W, r() * H, 20, 3); } x.restore(); x.lineWidth = 5; x.strokeStyle = 'rgba(10,30,8,.8)'; x.stroke(); return T(c);
}
function frond(seed, col) {
  const W = 512, H = 256, c = cvs(W, H), x = c.getContext('2d'), r = rnd(seed); x.strokeStyle = col[1]; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 130); x.quadraticCurveTo(250, 100, 504, 140); x.stroke();
  for (let i = 0; i < 46; i++) { const t = i / 45, px = 20 + t * 470, py = 130 + Math.sin(t * 3) * -16 + t * 10, L = 80 * (1 - Math.abs(t - 0.4) * 0.9) + 22; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 14, py + s * L * 0.5, px + 38, py + s * L); x.lineTo(px + 28, py + s * L * 0.95); x.quadraticCurveTo(px + 6, py + s * L * 0.5, px, py); x.fillStyle = r() > 0.5 ? col[0] : col[2]; x.fill(); } }
  return T(c);
}
function glow(col) { const c = cvs(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, col.replace('A', '0.9')); g.addColorStop(1, col.replace('A', '0')); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return T(c); }

// keep-clear zones: every camera path segment (camera -> 70% of the way to its target) must not be blocked by trunks/leaves
const CLEAR = []; for (let t = 0; t < 12; t += 0.2) { const c = TL.cameraAt(t); CLEAR.push([c.p[0], c.p[2], c.p[0] + (c.l[0] - c.p[0]) * 0.7, c.l[2] * 0.7 + c.p[2] * 0.3]); }
const blocked = (x, z, R) => CLEAR.some(([x0, z0, x1, z1]) => { const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / L)); return Math.hypot(x - (x0 + u * dx), z - (z0 + u * dz)) < R; });
export function buildAmazon() {
  const root = new THREE.Group(), r = rnd(42), sway = [], mats = {};
  // ground + path
  const gt = groundTex(); gt.repeat.set(26, 20);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: gt })); ground.position.set(0, 0, -30); ground.receiveShadow = true; root.add(ground);
  const pt = pathTex(); pt.repeat.set(10, 1); const path = new THREE.Mesh(new THREE.PlaneGeometry(120, 2.6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pt, transparent: true, depthWrite: false })); path.position.set(0, 0.012, 0); path.receiveShadow = true; root.add(path);
  // trunks (buttressed lathe)
  const barks = [barkTex(1), barkTex(2), barkTex(3)];
  for (let i = 0; i < 46; i++) {
    const R0big = () => 0.9, near = i < 12, x = near ? (r() < 0.5 ? -1 : 1) * (2.2 + r() * 9) - 3 : (r() - 0.5) * 70, z = near ? 3.2 + r() * 2.5 : -2.8 - r() * 30; if (Math.abs(z) < 2.4 && !near) continue; if (blocked(x, z, 1.8 + R0big(i))) continue;
    const R0 = 0.35 + r() * 0.5, pts = []; for (let k = 0; k <= 16; k++) { const y = k * 1.4, flare = 1 + 1.6 * Math.exp(-y / 1.1); pts.push(new THREE.Vector2(R0 * (flare + 0.0) * (1 - y / 70), y)); }
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), new THREE.MeshLambertMaterial({ map: barks[i % 3] })); m.position.set(x, 0, z); m.rotation.z = (r() - 0.5) * 0.05; m.castShadow = true; m.receiveShadow = true; root.add(m);
  }
  // leaves / ferns / fronds
  const leafTex = [broadLeaf(5, ['#3f8a2e', '#1f5a1c']), broadLeaf(6, ['#5aa23a', '#2a6a22']), broadLeaf(7, ['#2f7a3a', '#134a2a'])], frTex = [frond(8, ['#3d8a30', '#1c4a16', '#2c6a24']), frond(9, ['#5aa03a', '#244e1a', '#3a7a2c'])];
  const leafMat = (t, dbl = true) => new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 });
  for (let i = 0; i < 120; i++) {
    const zone = r(), x = (r() - 0.5) * 44 - 2, z = zone < 0.3 ? 0.95 + r() * 0.5 : -1.2 - r() * 14; if (Math.abs(z) < 1.1 && zone >= 0.3) continue; if (blocked(x, z, 1.1)) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); const n = 4 + Math.floor(r() * 4), sc = (zone < 0.3 ? 0.45 : 0.8) + r() * 0.7;
    for (let k = 0; k < n; k++) { const isFr = r() < 0.4, m = new THREE.Mesh(new THREE.PlaneGeometry(isFr ? 1.6 : 1.3, isFr ? 0.8 : 0.65), leafMat(isFr ? frTex[k % 2] : leafTex[k % 3])); m.position.set(0.5, 0, 0); const arm = new THREE.Group(); arm.add(m); arm.rotation.y = k / n * 6.283 + r(); arm.rotation.z = 0.5 + r() * 0.7; arm.scale.setScalar(sc); m.castShadow = true; g.add(arm); }
    root.add(g); sway.push([g, r() * 6]);
  }
  for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), leafMat(frTex[i % 2])); m.position.set((r() - 0.5) * 50, 7 + r() * 5, -12 + r() * 20); m.rotation.set(-1.45 + (r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.4); m.castShadow = true; root.add(m); }
  // vines
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 46, z = -1 - r() * 14, top = 14, bot = 1.5 + r() * 5, pts = [0, 1, 2, 3, 4].map((k) => new THREE.Vector3(x + Math.sin(k * 1.3 + i) * 0.4, top - (top - bot) * k / 4, z + Math.cos(k + i) * 0.3)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.03 + r() * 0.03, 6), new THREE.MeshLambertMaterial({ color: '#2f4a22' })); m.castShadow = true; root.add(m); }
  // atmosphere: mist layers, god rays, pollen, butterflies
  const mist = glow('rgba(215,240,205,A)'); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14 + r() * 10, 3.5), new THREE.MeshBasicMaterial({ map: mist, transparent: true, opacity: 0.22, depthWrite: false })); m.position.set((r() - 0.5) * 40, 1.2 + r() * 1.5, -2 - r() * 22); root.add(m); }
  const sunDir = new THREE.Vector3(-5, 16, 9).normalize();
  for (let i = 0; i < 8; i++) { const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.1 + r(), 20, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: 0.05 + r() * 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); const p = new THREE.Vector3((r() - 0.5) * 16, 0, -3 - r() * 8); cone.position.copy(p).addScaledVector(sunDir, 10); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), sunDir); root.add(cone); }
  const pg = new THREE.BufferGeometry(), pp = []; for (let i = 0; i < 420; i++) pp.push((r() - 0.5) * 22, 0.2 + r() * 5.5, (r() - 0.5) * 12 - 1); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
  const pollen = new THREE.Points(pg, new THREE.PointsMaterial({ map: glow('rgba(255,245,200,A)'), size: 0.14, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })); root.add(pollen);
  const flies = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), new THREE.MeshBasicMaterial({ color: i ? '#ff9a2e' : '#3fa0ff', side: THREE.DoubleSide })); root.add(m); return m; });
  // distant light gap (bright clearing) behind
  const gap = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), new THREE.MeshBasicMaterial({ map: glow('rgba(255,240,170,A)'), transparent: true, opacity: 0.9, depthWrite: false })); gap.position.set(4, 7, -48); root.add(gap);
  // lights
  const hemi = new THREE.HemisphereLight('#cfeccf', '#3a2a18', 3.4); root.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe3a6', 7.5); sun.position.set(-5, 16, 9); sun.target.position.set(0, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40; root.add(sun, sun.target);
  return { root, sun, update(t, cx) {
    sway.forEach(([g, o]) => { g.rotation.z = 0.04 * Math.sin(t * 1.4 + o); g.rotation.x = 0.03 * Math.sin(t * 1.1 + o * 2); });
    pollen.position.set(cx, 0, 0); pollen.rotation.y = 0; const a = pollen.geometry.attributes.position; for (let i = 0; i < a.count; i += 1) { /* static field; drift via group offset */ } pollen.position.y = 0.12 * Math.sin(t * 0.8); pollen.position.x = cx + 0.4 * Math.sin(t * 0.5);
    flies.forEach((m, i) => { const k = t * 0.8 + i * 2.1; m.position.set(cx + 1.5 + Math.sin(k) * 2.2, 1.3 + 0.4 * Math.sin(k * 2.3), 0.6 + Math.cos(k * 0.9) * 0.9 - i * 0.6); m.rotation.y = Math.sin(k) * 0.8; m.scale.x = 0.3 + Math.abs(Math.sin(t * 26 + i * 3)); });
    sun.target.position.set(cx, 0, 0); sun.position.set(cx - 5, 16, 9); } };
}
