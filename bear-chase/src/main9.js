import * as THREE from 'three';
import * as P from './paint.js';
import * as I from './illust.js';
import { mk } from './rig.js';
import { buildInkBen, poseInkBen } from './person.js';
import { buildBearCard, poseBearCard } from './bearcard.js';
import * as S from './story9.js';

const W = 1920, H = 1080, SX = S.SX;
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#d79bb8'); scene.fog = new THREE.Fog('#efb6ae', 38, 120);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
const T = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const card = (tex, w, h, x, y, z, order, flip = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, depthWrite: false, fog: false })); m.position.set(x, y, z); m.renderOrder = order; m.scale.x = flip; scene.add(m); return m; };
// background: tiled illustrated layers + a real perspective floor
const skyT = T(I.paintSky()); [-1, 0, 1].forEach((k) => card(skyT, 90, 60, k * 90 + 8, 22, -70, 0));
const layers = [[0, 28, 3.8, -26, 1, 2.4], [1, 24, 4.63, -14, 2, 2.0], [2, 12, 4.3, -3, 6, 1.5]];
for (const [L, h, cy, z, order, wk] of layers) { const ts = [T(I.paintForest(L, 1)), T(I.paintForest(L, 2))], w = h * 1.2 * (L === 2 ? 1.25 : 1); for (let k = -5; k <= 5; k++) card(ts[(k + 10) % 2], w, h, k * w * 0.98 + 8, cy, z, order, 1); }
const floorT = T(I.paintFloor(), true); floorT.repeat.set(24, 5);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 50).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: floorT, fog: true })); floor.position.set(8, 0, -22); scene.add(floor);
const blob = (() => { const c = I.paintBearHead ? document.createElement('canvas') : null; c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(60,40,110,.55)'); g.addColorStop(1, 'rgba(60,40,110,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return T(c); })();
const mkShadow = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, fog: false })); m.renderOrder = 3; m.position.y = 0.02; scene.add(m); return m; };
const shB = mkShadow(), shK = mkShadow(), shP = mkShadow();
// actors (ink cards)
const ben = buildInkBen(), blk = buildBearCard('black'), pol = buildBearCard('polar'); scene.add(ben.root, blk.root, pol.root);
const bangSpec = P.paintBang(), bang = mk(bangSpec, scene), starSpec = P.paintStar(), stars = [0, 1, 2].map(() => mk(starSpec, scene)), burst = mk(P.paintStar(), scene);
const rr = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
function overlay(r) {
  const c = octx, e = S.duration();
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.85); g.addColorStop(0, 'rgba(20,10,50,0)'); g.addColorStop(1, 'rgba(20,10,50,.3)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const q = rr(Math.floor(r * 12) + 3); for (let k = 0; k < 900; k++) { c.fillStyle = q() > 0.5 ? 'rgba(255,245,230,.06)' : 'rgba(30,20,60,.06)'; c.fillRect(q() * W, q() * H, 2 + q() * 3, 2 + q() * 3); }
  if (r >= S.TC && r < S.TC + 0.1) { c.fillStyle = `rgba(255,255,255,${0.5 * (1 - (r - S.TC) / 0.1)})`; c.fillRect(0, 0, W, H); }
  if (r > e - 0.6) { c.fillStyle = `rgba(20,10,40,${Math.min(1, (r - (e - 0.6)) / 0.5)})`; c.fillRect(0, 0, W, H); }
}
function place(R, st, az, sh, w) {
  R.root.visible = !st.hidden; sh.visible = !st.hidden; if (st.hidden) return;
  const x = st.x - SX + (st.shake ? st.shake * Math.sin(st.shakeT || 0) : 0);
  R.root.position.set(x, 0, st.z); R.root.rotation.y = az * 0.85; R.root.scale.set(st.scale * 0.85 * st.flip, st.scale * 0.85, st.scale * 0.85); poseBearCard(R, st);
  sh.position.set(x, 0.02, st.z); sh.scale.set(w * st.scale * (1 - 0.3 * Math.min(1, st.bounce || 0)), 1, w * 0.6 * st.scale);
}
function frameAt(r) {
  const u = S.realToStory(r), cam = S.cameraAt(u, r); camera.fov = cam.fov; camera.position.set(...cam.pos); camera.lookAt(...cam.look); camera.updateProjectionMatrix();
  const c = S.ben(u), az = cam.az; const bx = c.x - SX;
  ben.root.position.set(bx + (c.shake ? c.shake * Math.sin(u * 90) : 0), c.hop, c.z); ben.root.rotation.y = az * 0.85; ben.root.scale.set(0.95 * c.flip, 0.95, 0.95); poseInkBen(ben, c);
  shB.position.set(bx, 0.02, 0); shB.scale.set(1.5, 1, 0.9);
  const k = S.bear(u); k.shakeT = u * 80; place(blk, k, az, shK, 2.4); const p = S.pol(u); p.shakeT = u * 80; place(pol, p, az, shP, 2.4);
  bang.visible = c.bang > 0.01 && u < S.TC - 0.8; bang.position.set(bx, 2.1, 0.05); bang.rotation.y = az; bang.scale.setScalar(Math.max(0.01, c.bang * 1.5));
  burst.visible = r >= S.TC && r < S.TC + 0.35; if (burst.visible) { const q = (r - S.TC) / 0.35; burst.position.set(bx + 1.0, 1.2, 0.6); burst.rotation.y = az; burst.scale.setScalar(2 + 5 * Math.sqrt(q)); }
  stars.forEach((s, i) => { s.visible = !!k.stars; const a = u * 7 + i * 2.094; s.position.set(k.x - SX + Math.cos(a) * 0.5, 1.5 + Math.sin(a * 0.5) * 0.05, k.z + Math.sin(a) * 0.3); s.rotation.y = az; s.rotation.z = u * 3; });
}
window.renderFrame = (t) => { frameAt(t); renderer.render(scene, camera); octx.globalAlpha = 1; octx.drawImage(gl, 0, 0); overlay(t); };
window.DURATION = S.duration(); window.READY = true;
