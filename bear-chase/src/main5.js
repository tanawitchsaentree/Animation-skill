import * as THREE from 'three';
import * as P from './paint.js';
import { buildWorld5 } from './world5.js';
import { mk, tintSprites, MAT } from './rig.js';
import { buildInkBen, poseInkBen } from './ink.js';
import { buildSideBear, poseSideBear } from './side.js';
import { makePost } from './post.js';
import * as S from './story4.js';

const W = 1920, H = 1080;
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const SKY = new THREE.Color('#cfe3f0'); scene.background = SKY.clone();
scene.fog = new THREE.Fog('#d6e6ee', 40, 200);
const world = buildWorld5(scene);
MAT.ctor = THREE.MeshLambertMaterial;                       // characters take light + shadows
const ben = buildInkBen(), blkR = buildSideBear('black'), polR = buildSideBear('polar');
MAT.ctor = THREE.MeshBasicMaterial;
scene.add(ben.root, blkR.root, polR.root);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
const post = makePost(renderer, W, H);

const bangSpec = P.paintBang(), bang = mk(bangSpec, scene), starSpec = P.paintStar(), stars = [0, 1, 2].map(() => mk(starSpec, scene));
const snow = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: P.paintSoft('240,247,252'), transparent: true, depthWrite: false })); snow.renderOrder = 1; snow.visible = false; scene.add(snow);
const softTex = P.paintSoft('0,0,0');
const mkShadow = (w, h) => { const m = new THREE.Object3D(); m.material = { opacity: 0 }; return m; }; const _unused = (w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex, transparent: true, opacity: 0.55, depthWrite: false })); m.renderOrder = 1; scene.add(m); return m; };
const shB = mkShadow(1.1, 0.8), shBear = mkShadow(2.2, 1.5);
const puffTex = [P.paintPuff(1), P.paintPuff(2)];
const puffs = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: puffTex[i % 2], transparent: true, alphaTest: 0.05, depthWrite: false, opacity: 0.9 })); m.renderOrder = 4; scene.add(m); return m; });
// the fly
const flyTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  x.fillStyle = 'rgba(210,235,255,.85)'; x.strokeStyle = '#1a2a33'; x.lineWidth = 3;
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(48 + s * 20, 30, 20, 11, s * -0.5, 0, 7); x.fill(); x.stroke(); }
  x.fillStyle = '#16181a'; x.beginPath(); x.ellipse(48, 52, 15, 21, 0, 0, 7); x.fill();
  x.beginPath(); x.arc(48, 70, 12, 0, 7); x.fill(); x.fillStyle = '#e33'; x.beginPath(); x.arc(42, 72, 4, 0, 7); x.arc(54, 72, 4, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const flyM = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), new THREE.MeshBasicMaterial({ map: flyTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); flyM.renderOrder = 5; scene.add(flyM);

const COLD = null;
const burst = mk(P.paintStar(), scene); burst.scale.setScalar(5);
function sub(c, r, k) { const bb = k.root; }
function overlay(r) { const c = octx; const g = c.createRadialGradient(W / 2, H / 2, H * 0.38, W / 2, H / 2, H * 0.78); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(40,10,60,.35)"); c.fillStyle = g; c.fillRect(0, 0, W, H); const e = S.duration(); if (r > e - 0.6) { c.fillStyle = `rgba(0,0,0,${Math.min(1, (r - (e - 0.6)) / 0.5)})`; c.fillRect(0, 0, W, H); } if (r >= S.TC && r < S.TC + 0.1) { c.fillStyle = `rgba(255,255,255,${0.5 * (1 - (r - S.TC) / 0.1)})`; c.fillRect(0, 0, W, H); } }
const v = new THREE.Vector3();
const place = (R, st) => { R.root.visible = !st.hidden; if (st.hidden) return; R.root.position.set(st.x + (st.shake ? st.shake * Math.sin(st.shakeT || 0) : 0), 0, st.z); R.root.rotation.y = 0; R.root.scale.set(st.scale * st.flip, st.scale, st.scale); poseSideBear(R, st); };
function frameAt(r) {
  const u = S.realToStory(r), cam = S.cameraAt(u, r);
  camera.fov = cam.fov; camera.position.set(cam.pos[0], cam.pos[1] * 1.15, cam.pos[2] * 1.0); camera.lookAt(...cam.look); camera.updateProjectionMatrix();
  const fl = S.flashAt(r); tintSprites(0.97 + fl, 0.99 + fl, 1.0 + fl);
  
  const c = S.ben(u);
  ben.root.position.set(c.x + (c.shake ? c.shake * Math.sin(u * 90) : 0), c.hop, c.z); ben.root.rotation.y = 0.12 * c.flip; ben.root.scale.set(1.0 * c.flip, 1.0, 1.0); poseInkBen(ben, c);
  const k = S.bear(u); k.shakeT = u * 80; place(blkR, k); const p = S.pol(u); p.shakeT = u * 80; place(polR, p);
  shB.position.set(c.x, 0.04, c.z); shB.scale.set(1, 1, 1); shBear.visible = !k.hidden; shBear.position.set(k.x, 0.04, k.z); shBear.scale.set(1.2 - 0.3 * Math.min(1, k.bounce), 1, 1); shBear.material.opacity = 0.55 * Math.max(0.15, 1 - k.bounce * 0.4);
  bang.visible = c.bang > 0.01 && u < S.TC - 0.8; bang.position.set(c.x, 2.1, 0.05); bang.scale.setScalar(Math.max(0.01, c.bang * 1.5));
  burst.visible = r >= S.TC && r < S.TC + 0.35; if (burst.visible) { const q = (r - S.TC) / 0.35; burst.position.set(c.x + 1.0, 1.2, 0.6); burst.scale.setScalar(2 + 5 * Math.sqrt(q)); burst.rotation.z = q * 0.6; burst.children[0].material.opacity = 1; }
  stars.forEach((s, i) => { s.visible = !!k.stars; const a = u * 7 + i * 2.094; s.position.set(k.x + Math.cos(a) * 0.5, 1.3 + Math.sin(a * 0.5) * 0.05, k.z + Math.sin(a) * 0.3); s.rotation.z = u * 3; });
  puffs.forEach((m) => (m.visible = false));
  const land = S.TC + 0.9, ev = [{ t: land, x: k.x, s: 2.2 }, { t: land + 0.04, x: k.x - 0.8, s: 1.4 }, { t: S.TC, x: c.x + 0.4, s: 1.0 }];
  ev.forEach((e, i) => { const age = u - e.t; if (age < 0 || age > 0.7) return; const q = age / 0.7, m = puffs[i]; m.visible = true; m.position.set(e.x, 0.2 + q * 0.5, 0.4); m.scale.setScalar(e.s * (0.3 + q * 0.9)); m.material.opacity = 0.8 * (1 - q); m.lookAt(camera.position); });
  flyM.visible = false; camera.getWorldDirection(v); world.update(camera.position.x, r);
  return { focus: Math.max(1.2, camera.position.distanceTo(new THREE.Vector3(c.x, 1, 0))) };
}
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
window.renderFrame = (t, { samples = 8, fps = 60, shutter = 0.5 } = {}) => {
  octx.globalAlpha = 1;
  for (let k = 0; k < samples; k++) {
    const tt = Math.max(0, t + (samples > 1 ? (k / (samples - 1) - 0.5) * shutter / fps : 0)), { focus } = frameAt(tt);
    camera.setViewOffset(W, H, halton(k + 1, 2) - 0.5, halton(k + 1, 3) - 0.5, W, H);
    post.render(scene, camera, focus, 0.3);
    octx.globalAlpha = 1 / (k + 1); octx.drawImage(gl, 0, 0);
  }
  octx.globalAlpha = 1; camera.clearViewOffset(); overlay(t);
};
window.DURATION = S.duration();
window.READY = true;
