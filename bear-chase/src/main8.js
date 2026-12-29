import * as THREE from 'three';
import * as I from './illust.js';
import { installNPR } from './npr.js';
import { buildStickBen, poseChibiBen, buildChibiBear, poseChibiBear } from './chibi.js';
const W = 1080, H = 1920;
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#d79bb8'); const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 300);
const T = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const card = (c, w, h, x, y, z, order = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T(c), transparent: true, alphaTest: 0.02, depthWrite: false })); m.position.set(x, y, z); m.renderOrder = order; scene.add(m); return m; };
const swap = (m, cs) => { m.userData.v = cs.map(T); m.userData.i = 0; };
const boil = (m, t, fps = 8) => { const v = m.userData.v; if (v) { m.material.map = v[Math.floor(t * fps) % v.length]; m.material.needsUpdate = true; } };
// layers
const sky = card(I.paintSky(), 33.5 * 1.6, 46 * 1.6, 0, 14, -50, 0);
const far = card(I.paintForest(0), 28 * 1.2, 28, 0, 3.8, -26, 1), mid = card(I.paintForest(1), 24 * 1.2, 24, 0, 4.63, -14, 2), near = card(I.paintForest(2), 12 * 1.5, 12, 0, 4.3, -2, 6);
installNPR();
const ben = buildStickBen(), bear = buildChibiBear('black'); scene.add(ben.root, bear.root);
const SHOTS = [{ a: 0, b: 3.2 }, { a: 3.2, b: 6.0 }, { a: 6.0, b: 9.0 }];
const LINES = [[0, 3.2, ['คุณคิดว่า ถ้าเจอหมีแล้วแกล้งตาย', 'จะรอดจริงไหม?']], [3.2, 6.0, ['คำตอบคือ...', 'ขึ้นอยู่กับว่า เป็นหมีอะไร']], [6.0, 9.0, ['เบน เดินเล่นอยู่ที่แบนฟ์', 'แคนาดา ตอนเย็น...']]];
const sm = (t) => t * t * t * (t * (t * 6 - 15) + 10), cl = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, t) => a + (b - a) * t;
const orbit = (az, el, dist, tx, ty, tz) => { camera.position.set(tx + Math.sin(az) * dist * Math.cos(el), ty + Math.sin(el) * dist, tz + Math.cos(az) * dist * Math.cos(el)); camera.lookAt(tx, ty, tz); };
function frameAt(t) {
  const sh = SHOTS.findIndex((s) => t >= s.a && t < s.b), i = sh < 0 ? 2 : sh, u = cl((t - SHOTS[i].a) / (SHOTS[i].b - SHOTS[i].a)), e = sm(u);
  [far, mid, near].forEach((m) => (m.visible = true)); ben.root.visible = bear.root.visible = false;
  if (i === 0) {
    ben.root.visible = true; ben.root.position.set(0, 0, 0); ben.root.rotation.y = lerp(-0.25, 0.2, e); ben.root.scale.setScalar(1);
    poseChibiBen(ben, { expr: t < 2.2 ? 'scream' : 'shock', tilt: 0.07 * Math.sin(t * 5), squash: 1 + 0.03 * Math.sin(t * 9), hipsDrop: 0.03 * Math.abs(Math.sin(t * 7)) });
    ben.head.rotation.y = 0.25 * Math.sin(t * 2.2); ben.head.rotation.x = 0.06 * Math.sin(t * 3);
    orbit(lerp(-0.45, 0.3, e), 0.04, lerp(4.6, 3.5, e), 0, 1.75, 0);
  } else if (i === 1) {
    bear.root.visible = true; const rise = sm(cl(u * 1.8)); bear.root.position.set(0.2 * Math.sin(t * 1.4), lerp(-3.4, 0, rise), -4); bear.root.rotation.y = lerp(0.5, -0.1, e); bear.root.scale.setScalar(1.7);
    poseChibiBear(bear, { expr: u < 0.45 ? 'grumpy' : 'roar', rise: 0.55 * sm(cl((u - 0.4) * 2)), amp: 0, squash: 1 + 0.035 * Math.sin(t * 10) * (u > 0.45 ? 1 : 0), droop: 0 });
    orbit(lerp(0.55, -0.3, e), 0.05, lerp(11, 8.6, e), 0, 2.3, -4);
  } else {
    ben.root.visible = bear.root.visible = true; const ph = t * 5.2;
    ben.root.position.set(lerp(-2.6, 1.8, e), 0, 0); ben.root.rotation.y = 1.2; ben.root.scale.setScalar(1);
    poseChibiBen(ben, { phase: ph, amp: 0.7, expr: 'relief', tilt: 0.05 * Math.sin(ph) });
    bear.root.position.set(lerp(3.2, 1.4, e), 0, -9); bear.root.rotation.y = -0.4; bear.root.scale.setScalar(3.4);
    poseChibiBear(bear, { expr: 'grumpy', amp: 0.0, rise: 0.0, squash: 1 + 0.02 * Math.sin(t * 3) });
    orbit(lerp(-0.4, 0.15, e), 0.08, lerp(14, 12, e), lerp(-0.6, 0.6, e), 1.7, 0);
  }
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
