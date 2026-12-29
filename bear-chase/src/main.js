import * as THREE from 'three';
import * as P from './paint.js';
import { buildWorld, groundH, trailX } from './world.js';
import { buildCamper, poseCamper, buildBear, poseBear, mk, tintSprites } from './rig.js';
import { makePost } from './post.js';
import { camperState, bearState, flyingJar, cameraAt, flashAt, realToStory, DURATION, camperPhase, bearPhase, camperZ, bearZ, T } from './story.js';

const W = 1080, H = 1920;
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const SKY = new THREE.Color('#9fb2bd'); scene.background = SKY.clone();
scene.fog = new THREE.Fog('#9fb2bd', 18, 120);
const hemi = new THREE.HemisphereLight('#c9d8e4', '#55664a', 1.7); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 1.1); sun.position.set(-8, 14, 6); scene.add(sun);

const world = buildWorld(scene);
const camper = buildCamper(), bear = buildBear();
scene.add(camper.root, bear.root);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
const post = makePost(renderer, W, H);

// ---- FX sprites ----
const bangSpec = P.paintBang(), starSpec = P.paintStar(), jarSpec = P.paintJar();
const bang = mk(bangSpec, scene), stars = [0, 1, 2].map(() => mk(starSpec, scene)), flyJar = mk(jarSpec, scene); flyJar.scale.setScalar(1.6);
const softTex = P.paintSoft('0,0,0');
const mkShadow = (w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex, transparent: true, opacity: 0.55, depthWrite: false })); m.renderOrder = 1; scene.add(m); return m; };
const shC = mkShadow(1.1, 0.8), shB = mkShadow(2.2, 1.5);
const puffTex = [P.paintPuff(1), P.paintPuff(2)];
const puffs = Array.from({ length: 32 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: puffTex[i % 2], transparent: true, alphaTest: 0.05, depthWrite: false, opacity: 0.9 })); m.renderOrder = 4; scene.add(m); return m; });

// footstep events (pure data, computed once)
function steps(phaseFn, zFn, xFn, a, b) {
  const ev = []; let prev = Math.floor(phaseFn(a) / Math.PI);
  for (let u = a; u < b; u += 1 / 240) { const k = Math.floor(phaseFn(u) / Math.PI); if (k !== prev) { ev.push({ u, z: zFn(u), x: xFn(zFn(u)) + (k % 2 ? 0.12 : -0.12) }); prev = k; } }
  return ev;
}
const stepEv = [
  ...steps(camperPhase, camperZ, trailX, T.run, 7.3).map((e) => ({ ...e, s: 0.9 })),
  ...steps(bearPhase, bearZ, trailX, T.run, 6.1).map((e) => ({ ...e, s: 1.6 })),
  ...steps(bearPhase, bearZ, trailX, 8.3, 8.9).map((e) => ({ ...e, s: 1.6 })),
];

const v = new THREE.Vector3();
function frameAt(t) {
  const u = Math.min(realToStory(t), 12.89);
  const cam = cameraAt(u);
  camera.fov = cam.fov; camera.position.set(...cam.pos); camera.lookAt(...cam.look); camera.updateProjectionMatrix();
  const fl = flashAt(u);
  const dim = 0.95;
  tintSprites(dim + fl * 0.9, dim + 0.04 + fl * 0.9, dim + 0.1 + fl * 0.95);
  hemi.intensity = 1.7 + fl * 3.0; sun.intensity = 1.1 + fl * 2.0;
  scene.background.copy(SKY).multiplyScalar(1 + fl * 1.6); scene.fog.color.copy(scene.background);

  const yaw = (x, z) => Math.atan2(camera.position.x - x, camera.position.z - z);
  // camper
  const c = camperState(u), cg = groundH(c.x, c.z);
  camper.root.position.set(c.x + (c.shake ? c.shake * Math.sin(u * 90) : 0), cg + c.hop, c.z); camper.root.rotation.y = yaw(c.x, c.z);
  poseCamper(camper, c);
  // bear
  const b = bearState(u), bx = b.x, bg = groundH(bx, b.z);
  bear.root.position.set(bx + (b.shake ? b.shake * Math.sin(u * 80) : 0), bg, b.z); bear.root.rotation.y = yaw(bx, b.z); bear.root.scale.setScalar(b.scale);
  poseBear(bear, b);
  // shadows
  shC.position.set(c.x, cg + 0.04, c.z); shC.material.opacity = 0.55 * Math.max(0.25, 1 - c.hop * 0.5); shC.scale.setScalar(1 + c.hop * 0.3);
  shB.position.set(bx, bg + 0.04, b.z); shB.material.opacity = 0.55 * Math.max(0.25, 1 - b.bounce * 0.4);
  // "!" above camper
  bang.visible = c.bangK > 0.01; bang.position.set(c.x, cg + 2.15, c.z + 0.05); bang.rotation.y = yaw(c.x, c.z); bang.scale.setScalar(Math.max(0.01, c.bangK * 1.5));
  // dizzy stars circling the bear's head
  stars.forEach((s, i) => { s.visible = !!b.stars; const a = u * 6 + i * 2.094; s.position.set(bx + Math.cos(a) * 0.5, bg + 1.7 + Math.sin(a * 0.5) * 0.05, b.z + Math.sin(a) * 0.3); s.rotation.y = yaw(bx, b.z); s.rotation.z = u * 3; });
  // flying jar
  const fj = flyingJar(u); flyJar.visible = !!fj; if (fj) { flyJar.position.set(fj.x, groundH(fj.x, fj.z) + fj.y, fj.z); flyJar.rotation.y = yaw(fj.x, fj.z); flyJar.rotation.z = fj.rot; }
  // dust puffs
  puffs.forEach((m) => (m.visible = false)); let pi = 0;
  for (const e of stepEv) { const age = u - e.u; if (age < 0 || age > 0.55 || pi >= puffs.length) continue; const k = age / 0.55, m = puffs[pi++]; m.visible = true; m.position.set(e.x, groundH(e.x, e.z) + 0.15 + k * 0.45, e.z); m.lookAt(camera.position); m.scale.setScalar(e.s * (0.25 + k * 0.8)); m.material.opacity = 0.8 * (1 - k); }
  camera.getWorldDirection(v);
  world.update(t, camera.position, v);
  const focusTarget = new THREE.Vector3(c.x, 1, c.z).lerp(new THREE.Vector3(bx, 1, b.z), cam.w);
  return { focus: Math.max(2, camera.position.distanceTo(focusTarget)) };
}

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
window.DURATION = DURATION;
window.renderFrame = (t, { samples = 8, fps = 60, shutter = 0.5 } = {}) => {
  octx.globalCompositeOperation = 'source-over';
  for (let k = 0; k < samples; k++) {
    const tt = t + (samples > 1 ? (k / (samples - 1) - 0.5) * shutter / fps : 0);
    const { focus } = frameAt(Math.max(0, tt));
    camera.setViewOffset(W, H, halton(k + 1, 2) - 0.5, halton(k + 1, 3) - 0.5, W, H);
    post.render(scene, camera, focus, 1.0);
    octx.globalAlpha = 1 / (k + 1); octx.drawImage(gl, 0, 0);
  }
  octx.globalAlpha = 1; camera.clearViewOffset();
};
window.READY = true;
