import * as THREE from 'three';
import * as I from './illust.js';
const W = 1080, H = 1920;
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 300);
const T = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const card = (c, w, h, x, y, z, order = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T(c), transparent: true, alphaTest: 0.02, depthWrite: false })); m.position.set(x, y, z); m.renderOrder = order; scene.add(m); return m; };
const swap = (m, cs) => { m.userData.v = cs.map(T); m.userData.i = 0; };
const boil = (m, t, fps = 8) => { const v = m.userData.v; if (v) { m.material.map = v[Math.floor(t * fps) % v.length]; m.material.needsUpdate = true; } };
// layers
const sky = card(I.paintSky(), 33.5 * 1.6, 46 * 1.6, 0, 6, -50, 0);
const far = card(I.paintForest(0), 28 * 0.73, 28, 0, -2, -26, 1), mid = card(I.paintForest(1), 24 * 0.73, 24, 0, -2.5, -14, 2), near = card(I.paintForest(2), 12 * 0.73 * 1.3, 12, 0, -1.2, -2, 6);
const portrait = card(I.paintPortrait(1), 3.2 * 1000 / 1300, 3.2, 0, 0, 3, 5); swap(portrait, [I.paintPortrait(1), I.paintPortrait(2), I.paintPortrait(3)]);
const bear = card(I.paintBearHead(1), 5.5 * 1.1, 5.5, 0, -1.5, -6, 3); swap(bear, [I.paintBearHead(1), I.paintBearHead(2), I.paintBearHead(3)]);
const fig = card(I.paintFigure(1), 1.9 * 360 / 640, 1.9 * 1, -2.2, -0.6, 0, 7);
const bear2 = card(I.paintBearHead(1), 9 * 1.1, 9, 3.8, 1.8, -10, 3); bear2.material.color.set('#8c88c0');
const SHOTS = [{ a: 0, b: 3.2 }, { a: 3.2, b: 6.0 }, { a: 6.0, b: 9.0 }];
const LINES = [[0, 3.2, ['คุณคิดว่า ถ้าเจอหมีแล้วแกล้งตาย', 'จะรอดจริงไหม?']], [3.2, 6.0, ['คำตอบคือ...', 'ขึ้นอยู่กับว่า เป็นหมีอะไร']], [6.0, 9.0, ['เบน เดินเล่นอยู่ที่แบนฟ์', 'แคนาดา ตอนเย็น...']]];
const sm = (t) => t * t * t * (t * (t * 6 - 15) + 10), cl = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, t) => a + (b - a) * t;
function frameAt(t) {
  const sh = SHOTS.findIndex((s) => t >= s.a && t < s.b), i = sh < 0 ? 2 : sh, u = cl((t - SHOTS[i].a) / (SHOTS[i].b - SHOTS[i].a)), e = sm(u);
  const show = (m, v) => (m.visible = v);
  [far, mid, near, portrait, bear, fig, bear2].forEach((m) => show(m, false));
  if (i === 0) { show(portrait, true); show(mid, true); show(far, true); camera.position.set(lerp(-0.1, 0.15, e), lerp(0.1, -0.05, e), lerp(10.8, 9.2, e)); camera.lookAt(0, lerp(0.05, -0.1, e), 0); portrait.rotation.z = Math.sin(t * 1.7) * 0.012; portrait.position.y = Math.sin(t * 2.1) * 0.015; }
  else if (i === 1) { show(far, true); show(mid, true); show(bear, true); show(near, true); const rise = sm(cl(u * 1.7)); bear.position.set(0.1 * Math.sin(t * 1.3), lerp(-5.2, -1.2, rise), -6); bear.scale.setScalar(lerp(0.95, 1.1, e)); camera.position.set(lerp(0.4, -0.2, e), 0.4, lerp(10, 7.8, e)); camera.lookAt(0, 0, 0); }
  else { show(far, true); show(mid, true); show(near, true); show(fig, true); show(bear2, true); fig.position.x = lerp(-2.4, 1.6, e); fig.position.y = -3.0 + Math.abs(Math.sin(t * 6)) * 0.06; bear2.position.set(lerp(2.4, 0.8, e), lerp(-1.0, 0.2, e), -10); camera.position.set(lerp(-1.2, 0.8, e), 0.2, lerp(14, 12, e)); camera.lookAt(lerp(-0.4, 0.4, e), -1.2, 0); }
  boil(portrait, t); boil(bear, t);
  return i;
}
function overlay(t, i) {
  const c = octx; const [a, b, lines] = LINES[i]; const age = t - a;
  c.font = 'bold 66px "Thonburi","Sukhumvit Set","Ayuthaya",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#1c1b33'; c.fillStyle = '#f6e27a';
  c.globalAlpha = Math.min(1, age / 0.1) * Math.min(1, (b - t) / 0.08 + 0.001);
  lines.forEach((ln, k) => { const y = 1690 + k * 84; c.strokeText(ln, W / 2, y); c.fillText(ln, W / 2, y); });
  c.globalAlpha = 1;
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.85); g.addColorStop(0, 'rgba(20,10,50,0)'); g.addColorStop(1, 'rgba(20,10,50,.35)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = (s) => { let q = s; return () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296); }, rr = r(Math.floor(t * 12) + 7);
  for (let k = 0; k < 600; k++) { c.fillStyle = rr() > 0.5 ? 'rgba(255,245,230,.07)' : 'rgba(30,20,60,.07)'; c.fillRect(rr() * W, rr() * H, 2 + rr() * 3, 2 + rr() * 3); }
  const e = 9; if (t > e - 0.4) { c.fillStyle = `rgba(20,10,40,${cl((t - (e - 0.4)) / 0.35)})`; c.fillRect(0, 0, W, H); }
}
window.renderFrame = (t) => { const i = frameAt(t); renderer.render(scene, camera); octx.globalAlpha = 1; octx.drawImage(gl, 0, 0); overlay(t, i); };
window.DURATION = 9; window.READY = true;
