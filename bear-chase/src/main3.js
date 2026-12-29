import * as THREE from 'three';
import * as P from './paint.js';
import { buildWorld, groundH, trailX } from './world2.js';
import { buildCamper, poseCamper, buildBear, poseBear, mk, tintSprites } from './rig.js';
import { makePost } from './post.js';
import * as S from './story3.js';

const W = 1080, H = 1920;
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const SKY = new THREE.Color('#c4d2c0'), SUNSKY = new THREE.Color('#d9d2b0'); scene.background = SKY.clone();
scene.fog = new THREE.Fog('#c9d3bd', 26, 150);
const hemi = new THREE.HemisphereLight('#c9d8e4', '#55664a', 1.7); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 1.1); sun.position.set(-8, 14, 6); scene.add(sun);
const world = buildWorld(scene);
const ben = buildCamper(), bear = buildBear('brown'), blkR = buildBear('black'), polR = buildBear('polar');
scene.add(ben.root, bear.root, blkR.root, polR.root);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
const post = makePost(renderer, W, H);

const bangSpec = P.paintBang(), bang = mk(bangSpec, scene), starSpec = P.paintStar(), stars = [0, 1, 2].map(() => mk(starSpec, scene));
const snow = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: P.paintSoft('240,247,252'), transparent: true, depthWrite: false })); snow.renderOrder = 1; snow.visible = false; scene.add(snow);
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

// -------- subtitles only --------
const FONT = '"Sukhumvit Set","Thonburi","Ayuthaya",sans-serif';
let TL = null;
function wrap2(text) { const w = text.split(/\s+/).filter(Boolean); if (text.length < 24 || w.length < 2) return [text]; let best = 1, bd = 1e9, run = 0; const tot = text.length; for (let i = 0; i < w.length - 1; i++) { run += w[i].length + 1; const d = Math.abs(run - tot / 2); if (d < bd) { bd = d; best = i + 1; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }
function overlay(t) {
  const c = octx;
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.38, W / 2, H / 2, H * 0.78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const ln = TL.lines.find((l) => t >= l.start - 0.05 && t < l.end + 0.25);
  if (ln) { const a = Math.min(1, (t - ln.start + 0.05) / 0.1), lines = wrap2(ln.text); c.save(); c.globalAlpha = a; c.font = `700 62px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = 'rgba(0,0,0,.85)'; c.fillStyle = '#fff';
    lines.forEach((tx, i) => { const y = 1400 + (i - (lines.length - 1) / 2) * 84; c.strokeText(tx, W / 2, y); c.fillText(tx, W / 2, y); }); c.restore(); }
  const end = S.duration(); if (t > end - 0.8) { c.fillStyle = `rgba(0,0,0,${Math.min(1, (t - (end - 0.8)) / 0.7)})`; c.fillRect(0, 0, W, H); }
}

const v = new THREE.Vector3(), COLD = new THREE.Color('#cfe0ee');
const poseBR = (R, st, g, cam) => { R.root.visible = !st.hidden; if (st.hidden) return; const y = groundH(st.x, st.z); R.root.position.set(st.x + (st.shake ? st.shake * Math.sin(st.shakeT || 0) : 0), y, st.z); R.root.rotation.y = Math.atan2(cam.x - st.x, cam.z - st.z); R.root.scale.setScalar(st.scale); poseBear(R, st); };
function frameAt(t) {
  const cam = S.cameraAt(t);
  camera.fov = cam.fov; camera.position.set(...cam.pos); camera.lookAt(...cam.look); camera.updateProjectionMatrix();
  const { flash: fl, sun: sn, cold } = S.flashAt(t);
  const dim = 0.95 + 0.1 * sn; tintSprites(dim + fl * 0.9 + 0.08 * sn - 0.05 * cold, dim + 0.04 + fl * 0.9 + 0.05 * sn, dim + 0.1 + fl * 0.95 - 0.1 * sn + 0.1 * cold);
  hemi.intensity = 1.7 + fl * 3 + 0.4 * sn + 0.5 * cold; sun.intensity = 1.1 + fl * 2 + 1.3 * sn; sun.color.set(sn > 0 ? '#ffe6b0' : '#fff0d8');
  scene.background.copy(SKY).lerp(SUNSKY, sn).lerp(COLD, cold).multiplyScalar(1 + fl * 1.6); scene.fog.color.copy(scene.background);
  world.rainOn = sn < 0.55;
  const yaw = (x, z) => Math.atan2(camera.position.x - x, camera.position.z - z);
  const c = S.ben(t), cg = groundH(c.x, c.z);
  ben.root.position.set(c.x + (c.shake ? c.shake * Math.sin(t * 90) : 0), cg + c.hop, c.z); ben.root.rotation.y = yaw(c.x, c.z); poseCamper(ben, c);
  const b = S.bear(t); b.shakeT = t * 80; poseBR(bear, b, 0, camera.position);
  const k = S.blk(t); k.shakeT = t * 80; poseBR(blkR, k, 0, camera.position);
  const p = S.pol(t); p.shakeT = t * 80; poseBR(polR, p, 0, camera.position);
  snow.visible = false;
  shB.position.set(c.x + (c.lying ? 0.9 : 0), cg + 0.04, c.z); shB.scale.set(c.lying ? 2.2 : 1, 1, 1);
  const sb = !b.hidden ? b : (!k.hidden ? k : p); shBear.visible = true; shBear.position.set(sb.x, groundH(sb.x, sb.z) + 0.04, sb.z); shBear.scale.set(sb.spin ? 1.5 : 1, 1, 1);
  bang.visible = c.bang > 0.01 && t < S.T.dive() - 0.2; bang.position.set(c.x, cg + 2.15, c.z + 0.05); bang.rotation.y = yaw(c.x, c.z); bang.scale.setScalar(Math.max(0.01, c.bang * 1.5));
  stars.forEach((s, i) => { s.visible = !!k.stars; const a = t * 7 + i * 2.094, y = groundH(k.x, k.z); s.position.set(k.x + Math.cos(a) * 0.5, y + 1.3 + Math.sin(a * 0.5) * 0.05, k.z + Math.sin(a) * 0.3); s.rotation.y = yaw(k.x, k.z); s.rotation.z = t * 3; });
  puffs.forEach((m) => (m.visible = false));
  const ev = [{ t: S.T.land(), x: c.x + 0.2, z: c.z, s: 1.4 }, { t: S.T.land(), x: c.x + 1.6, z: c.z, s: 1.0 }, { t: S.T.flop(), x: b.x, z: b.z, s: 2.0 }, { t: S.T.flop(), x: b.x - 1, z: b.z, s: 1.4 }, { t: S.S(4) + 1.35, x: k.x, z: k.z + 0.3, s: 1.0 }];
  ev.forEach((e, i) => { const age = t - e.t; if (age < 0 || age > 0.7) return; const q = age / 0.7, m = puffs[i]; m.visible = true; m.position.set(e.x, groundH(e.x, e.z) + 0.2 + q * 0.5, e.z); m.lookAt(camera.position); m.scale.setScalar(e.s * (0.3 + q * 0.9)); m.material.opacity = 0.8 * (1 - q); });
  const f = S.fly(t); flyM.visible = !!f; if (f) { flyM.position.set(f.x, groundH(f.x, f.z) + f.y, f.z); flyM.lookAt(camera.position); }
  // the warning sign stands where Ben walks past it
  const sz = 23.7; world.sign.position.set(trailX(sz) + 2.3, groundH(trailX(sz) + 2.3, sz), sz);
  camera.getWorldDirection(v); world.update(t, camera.position, v);
  return { focus: Math.max(1.2, camera.position.distanceTo(new THREE.Vector3(...cam.look))) };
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
S.setTiming(json); TL = json; window.DURATION = S.duration();
window.READY = true;
