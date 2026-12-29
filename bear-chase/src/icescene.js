// Arctic sea-ice scene (different place from the forest): pale dawn sky, ice ridges, bergs, cracked snow floor, drifting snow.
import * as THREE from 'three';
const rnd = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const T = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const lin = (x, y0, y1, st) => { const g = x.createLinearGradient(0, y0, 0, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
function sky() {
  const W = 1400, H = 1600, c = cvs(W, H), x = c.getContext('2d'), r = rnd(4); x.fillStyle = lin(x, 0, H, [[0, '#6f8fc4'], [0.4, '#b6c9e6'], [0.7, '#f1d6dd'], [1, '#fbeedd']]); x.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.08})`; x.beginPath(); x.ellipse(r() * W, 200 + r() * 700, 160 + r() * 300, 14 + r() * 24, 0, 0, 7); x.fill(); }
  const g = x.createRadialGradient(900, 1100, 0, 900, 1100, 340); g.addColorStop(0, 'rgba(255,240,215,.95)'); g.addColorStop(1, 'rgba(255,240,215,0)'); x.fillStyle = g; x.fillRect(0, 700, W, 800); return c;
}
function ridge(seed, base, amp, cols, W = 1800, H = 600) {
  const c = cvs(W, H), x = c.getContext('2d'), r = rnd(seed); const pts = []; let y = base;
  for (let i = 0; i <= 60; i++) { y += (r() - 0.5) * amp; y = Math.min(base + amp, Math.max(base - amp * 1.6, y)); pts.push([i / 60 * W, y]); }
  const path = () => { x.beginPath(); x.moveTo(0, H); pts.forEach(([a, b]) => x.lineTo(a, b)); x.lineTo(W, H); x.closePath(); };
  path(); x.fillStyle = lin(x, base - amp * 1.6, H, [[0, cols[0]], [1, cols[1]]]); x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(40,60,100,.55)'; x.stroke();
  x.save(); path(); x.clip(); for (let i = 0; i < 40; i++) { const px = r() * W, py = base - amp + r() * amp * 2.5; x.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(60,90,150,.25)'; x.lineWidth = 3 + r() * 4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 120, py + 30 + r() * 80); x.stroke(); } x.restore(); return c;
}
function floor() {
  const c = cvs(512, 512), x = c.getContext('2d'), r = rnd(8); x.fillStyle = lin(x, 0, 512, [[0, '#e8eef6'], [1, '#d3deec']]); x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(110,140,190,${0.16 + r() * 0.18})`; x.lineWidth = 1.5 + r() * 2; x.beginPath(); let a = r() * 512, b = r() * 512; x.moveTo(a, b); for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 140; b += (r() - 0.5) * 140; x.lineTo(a, b); } x.stroke(); }
  for (let i = 0; i < 1800; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(120,150,200,.12)'; x.fillRect(r() * 512, r() * 512, 2 + r() * 5, 1 + r() * 2); } return c;
}
export function buildIceScene(scene) {
  const before = scene.children.length, nodes = [];
  const add = (m) => { scene.add(m); nodes.push(m); return m; };
  const card = (c, w, h, x, y, z, o = -10) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T(c), transparent: true, depthWrite: false, fog: false })); m.position.set(x, y, z); m.renderOrder = o; return add(m); };
  card(sky(), 330, 330 * 1600 / 1400, 0, 60, -150, -30);
  for (let k = -3; k <= 3; k++) card(ridge(3 + (k + 3), 360, 70, ['#c9d9ee', '#f2f6fc']), 130, 130 * 600 / 1800, k * 128, 20, -105, -20);
  for (let k = -4; k <= 4; k++) card(ridge(20 + (k + 4), 380, 90, ['#9fb8dc', '#e6eef8']), 90, 30, k * 88, 6, -60, -19);
  for (let k = -4; k <= 4; k++) card(ridge(40 + (k + 4), 420, 40, ['#d6e3f3', '#ffffff']), 60, 20, k * 58, 1.2, -32, -18);
  const ft = T(floor(), true); ft.repeat.set(30, 12); const f = new THREE.Mesh(new THREE.PlaneGeometry(260, 110).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ft, fog: false })); f.position.set(0, 0, -25); f.renderOrder = -15; add(f);
  const snow = new THREE.Points((() => { const g = new THREE.BufferGeometry(), r = rnd(5), p = []; for (let i = 0; i < 700; i++) p.push((r() - 0.5) * 30, r() * 8, (r() - 0.5) * 24); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; })(), new THREE.PointsMaterial({ color: '#ffffff', size: 0.07, transparent: true, opacity: 0.8, depthWrite: false })); add(snow);
  const grp = scene.children.slice(before); let on = true;
  return { nodes: grp, set(v) { on = v; grp.forEach((n) => (n.visible = v)); }, update(t, cx) { snow.position.set(cx, -((t * 0.6) % 8) + 4 - 4, 0); snow.position.y = -((t * 0.5) % 8); } };
}
