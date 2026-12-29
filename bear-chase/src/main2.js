import * as THREE from 'three';
import * as P from './paint.js';
import { buildWorld, groundH } from './world.js';
import { buildCamper, poseCamper, buildBear, poseBear, mk, tintSprites } from './rig.js';
import { makePost } from './post.js';
import * as S from './story2.js';

const W = 1080, H = 1920;
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const SKY = new THREE.Color('#9fb2bd'), SUNSKY = new THREE.Color('#d9d2b0'); scene.background = SKY.clone();
scene.fog = new THREE.Fog('#9fb2bd', 18, 120);
const hemi = new THREE.HemisphereLight('#c9d8e4', '#55664a', 1.7); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 1.1); sun.position.set(-8, 14, 6); scene.add(sun);
const world = buildWorld(scene);
const ben = buildCamper(), bear = buildBear();
scene.add(ben.root, bear.root);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
const post = makePost(renderer, W, H);

const bangSpec = P.paintBang(), bang = mk(bangSpec, scene);
const softTex = P.paintSoft('0,0,0');
const mkShadow = (w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex, transparent: true, opacity: 0.55, depthWrite: false })); m.renderOrder = 1; scene.add(m); return m; };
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

// -------- overlay (captions, cards) --------
const FONT = '"Sukhumvit Set","Thonburi","Ayuthaya",sans-serif';
const KEYS = ['แกล้งตาย', 'หมีกริซลี่', 'หมีดำ', 'ห้ามวิ่ง', 'ห้ามขยับ', 'หมี', 'ปั๊มหัวใจ'];
let TL = null, chunks = [];
function buildChunks() {
  chunks = [];
  TL.lines.forEach((ln) => {
    const parts = ln.text.split(/\s+/).filter(Boolean), tot = parts.reduce((a, p) => a + p.length + 1, 0); let t = ln.start;
    parts.forEach((p) => { const d = (p.length + 1) / tot * (ln.end - ln.start); chunks.push({ text: p, a: t, b: t + d + 0.08 }); t += d; });
  });
}
function drawText(ctx, text, cx, cy, size, scale = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = '#10151a';
  const key = KEYS.some((k) => text.includes(k)); ctx.fillStyle = key ? '#FFD32A' : '#ffffff';
  ctx.strokeText(text, 0, 0); ctx.fillText(text, 0, 0); ctx.restore();
}
function card(ctx, y, label, verdict, col, k) {
  if (k <= 0) return; const e = 1 - Math.pow(1 - Math.min(1, k * 3), 3), x = 90 + (1 - e) * 1200, w = 900, h = 150;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 4); ctx.fillStyle = 'rgba(14,20,26,.82)'; ctx.strokeStyle = col; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 34); ctx.fill(); ctx.stroke();
  ctx.font = `800 54px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(label, x + 40, y + h / 2 - 2);
  ctx.textAlign = 'right'; ctx.fillStyle = col; ctx.fillText(verdict, x + w - 40, y + h / 2 - 2);
  ctx.restore();
}
function overlay(t) {
  const c = octx, { S: Sx } = { S: S.marks().S };
  // vignette
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.38)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // info cards: line 2 (intro) and line 12 (recap)
  const a2 = Sx(2), a12 = Sx(12);
  if (t > a2 + 0.5 && t < Sx(3) - 0.1) { const q = t - a2 - 0.5; card(c, 330, 'หมีกริซลี่', 'นอนนิ่ง', '#7CE07C', q / 0.5); card(c, 510, 'หมีดำ', 'สู้กลับ!', '#FF9F43', (q - 0.9) / 0.5); card(c, 690, 'หมีขั้วโลก', 'ห้ามแกล้งตาย', '#FF5C5C', (q - 1.8) / 0.5); }
  if (t > a12 && t < S.marks().E(12) + 1.0) { const q = t - a12; card(c, 330, 'กริซลี่', 'แกล้งตายได้', '#7CE07C', (q - 0.5) / 0.5); card(c, 510, 'หมีดำ', 'สู้กลับ', '#FF9F43', (q - 2.3) / 0.5); card(c, 690, 'ทุกกรณี', 'ห้ามวิ่ง', '#FF5C5C', (q - 4.2) / 0.5); }
  // captions
  const ch = chunks.find((k) => t >= k.a && t < k.b);
  if (ch) { const p = Math.min(1, (t - ch.a) / 0.12), sc = 0.86 + 0.14 * (1 - Math.pow(1 - p, 3)) + 0.06 * Math.sin(p * Math.PI); drawText(c, ch.text, W / 2, 1280, ch.text.length > 12 ? 78 : 96, sc); }
  if (t > S.marks().E(13) + 0.3) { const p = Math.min(1, (t - S.marks().E(13) - 0.3) / 0.4); drawText(c, 'ใครจะลุกก่อน?', W / 2, 1280, 100, 0.8 + 0.2 * p); }
}

const v = new THREE.Vector3();
function frameAt(t) {
  const cam = S.cameraAt(t);
  camera.fov = cam.fov; camera.position.set(...cam.pos); camera.lookAt(...cam.look); camera.updateProjectionMatrix();
  const { flash: fl, sun: sn } = S.flashAt(t);
  const dim = 0.95 + 0.1 * sn; tintSprites(dim + fl * 0.9 + 0.08 * sn, dim + 0.04 + fl * 0.9 + 0.05 * sn, dim + 0.1 + fl * 0.95 - 0.1 * sn);
  hemi.intensity = 1.7 + fl * 3 + 0.4 * sn; sun.intensity = 1.1 + fl * 2 + 1.3 * sn; sun.color.set(sn > 0 ? '#ffe6b0' : '#fff0d8');
  scene.background.copy(SKY).lerp(SUNSKY, sn).multiplyScalar(1 + fl * 1.6); scene.fog.color.copy(scene.background);
  world.rain.visible = sn < 0.55;
  const yaw = (x, z) => Math.atan2(camera.position.x - x, camera.position.z - z);

  const c = S.ben(t), cg = groundH(c.x, c.z);
  ben.root.position.set(c.x + (c.shake ? c.shake * Math.sin(t * 90) : 0), cg + c.hop, c.z); ben.root.rotation.y = yaw(c.x, c.z);
  poseCamper(ben, c);
  const b = S.bear(t), bg = groundH(b.x, b.z);
  bear.root.position.set(b.x + (b.shake ? b.shake * Math.sin(t * 80) : 0), bg, b.z); bear.root.rotation.y = yaw(b.x, b.z); bear.root.scale.setScalar(b.scale);
  poseBear(bear, b);
  shB.position.set(c.x + (c.lying ? 0.9 : 0), cg + 0.04, c.z); shB.scale.set(c.lying ? 2.2 : 1, 1, 1);
  shBear.position.set(b.x, bg + 0.04, b.z); shBear.scale.set(b.spin ? 1.5 : 1, 1, 1);
  bang.visible = c.bang > 0.01 && t < S.T_DIVE() - 0.5; bang.position.set(c.x, cg + 2.15, c.z + 0.05); bang.rotation.y = yaw(c.x, c.z); bang.scale.setScalar(Math.max(0.01, c.bang * 1.5));
  // dust puffs: dive impact + bear flop
  puffs.forEach((m) => (m.visible = false));
  const ev = [{ t: S.T_LAND(), x: c.x + 0.2, z: c.z, s: 1.4 }, { t: S.T_LAND(), x: c.x + 1.6, z: c.z, s: 1.0 }, { t: S.marks().S(11) + 2.1, x: b.x, z: b.z, s: 2.0 }, { t: S.marks().S(11) + 2.1, x: b.x - 1, z: b.z, s: 1.4 }];
  ev.forEach((e, i) => { const age = t - e.t; if (age < 0 || age > 0.7) return; const k = age / 0.7, m = puffs[i]; m.visible = true; m.position.set(e.x, groundH(e.x, e.z) + 0.2 + k * 0.5, e.z); m.lookAt(camera.position); m.scale.setScalar(e.s * (0.3 + k * 0.9)); m.material.opacity = 0.8 * (1 - k); });
  const f = S.fly(t); flyM.visible = !!f; if (f) { flyM.position.set(f.x, groundH(f.x, f.z) + f.y, f.z); flyM.lookAt(camera.position); flyM.rotation.z += 0; }
  camera.getWorldDirection(v); world.update(t, camera.position, v);
  const tgt = new THREE.Vector3(c.x, 0.9, c.z).lerp(new THREE.Vector3(b.x, 0.9, b.z), cam.w);
  return { focus: Math.max(1.5, camera.position.distanceTo(tgt)) };
}
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
window.renderFrame = (t, { samples = 8, fps = 60, shutter = 0.5 } = {}) => {
  octx.globalAlpha = 1;
  for (let k = 0; k < samples; k++) {
    const tt = Math.max(0, t + (samples > 1 ? (k / (samples - 1) - 0.5) * shutter / fps : 0)), { focus } = frameAt(tt);
    camera.setViewOffset(W, H, halton(k + 1, 2) - 0.5, halton(k + 1, 3) - 0.5, W, H);
    post.render(scene, camera, focus, Math.min(1, Math.max(0.35, 5.5 / focus)));
    octx.globalAlpha = 1 / (k + 1); octx.drawImage(gl, 0, 0);
  }
  octx.globalAlpha = 1; camera.clearViewOffset(); overlay(t);
};
const json = await (await fetch('/audio/timing.json')).json();
S.setTiming(json); TL = json; buildChunks(); window.DURATION = S.duration();
window.READY = true;
