// Lit 3D diorama: real geometry, shadow-casting warm key light, purple fill, textures painted in code (3-5 tones + wear marks).
import * as THREE from 'three';
import * as PP from './paper.js';
export const X0 = 899.85;
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const mkTex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 8; return t; };

function groundTex() {
  return mkTex(1024, 1024, (x, W, H) => {
    const r = rng(7);
    x.fillStyle = '#6c8a3e'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { x.fillStyle = ['#5d7b36', '#7b9a47', '#547030'][i % 3]; x.beginPath(); x.ellipse(r() * W, r() * H, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); x.globalAlpha = 0.5; x.fill(); }
    x.globalAlpha = 1;
    x.beginPath(); x.moveTo(0, H * 0.4); for (let i = 0; i <= 32; i++) x.lineTo(i / 32 * W, H * 0.4 + Math.sin(i / 32 * Math.PI * 2) * 14 + Math.sin(i * 1.7) * 8);
    for (let i = 32; i >= 0; i--) x.lineTo(i / 32 * W, H * 0.72 + Math.sin(i / 32 * Math.PI * 2 + 1) * 14 + Math.sin(i * 2.3) * 8); x.closePath();
    x.fillStyle = '#b98f58'; x.fill(); x.lineWidth = 10; x.strokeStyle = '#8c6a3c'; x.stroke();
    x.save(); x.clip();
    for (let i = 0; i < 160; i++) { x.fillStyle = ['#a67c48', '#cba06a', '#9a7040'][i % 3]; x.globalAlpha = 0.55; x.beginPath(); x.ellipse(r() * W, H * (0.4 + r() * 0.32), 12 + r() * 40, 5 + r() * 12, 0, 0, 7); x.fill(); }
    x.globalAlpha = 1; x.strokeStyle = 'rgba(70,45,25,.45)'; x.lineWidth = 3;
    for (let i = 0; i < 10; i++) { let px = r() * W, py = H * (0.42 + r() * 0.28); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += 14 + r() * 24; py += (r() - 0.5) * 16; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 90; i++) { x.fillStyle = ['#d8b886', '#7e5c36', '#e5cfa6'][i % 3]; x.beginPath(); x.ellipse(r() * W, H * (0.4 + r() * 0.32), 3 + r() * 6, 2 + r() * 4, r() * 3, 0, 7); x.fill(); }
    x.restore();
    for (let i = 0; i < 70; i++) { x.save(); x.translate(r() * W, r() * H); x.rotate(r() * 6); x.fillStyle = ['#d0701f', '#e29a2b', '#a8431d', '#c85a1c'][i % 4]; x.beginPath(); x.ellipse(0, 0, 9 + r() * 6, 4 + r() * 3, 0, 0, 7); x.fill(); x.restore(); }
    for (let i = 0; i < 900; i++) { const px = r() * W, py = r() * H; x.strokeStyle = r() > 0.5 ? 'rgba(160,200,90,.6)' : 'rgba(40,70,25,.5)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 6, py - 8 - r() * 8); x.stroke(); }
  }, true);
}
const barkTex = () => mkTex(256, 256, (x, W, H) => { const r = rng(3); x.fillStyle = '#6b4a30'; x.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { x.fillStyle = ['#4f3624', '#7e5a3a', '#5c4029'][i % 3]; x.fillRect(r() * W, 0, 4 + r() * 10, H); } }, true);
const skyTex = () => mkTex(16, 512, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); [[0, '#2f78c8'], [0.4, '#6fb2ea'], [0.7, '#bfe0f2'], [0.88, '#f7e6c4'], [1, '#f7d7a8']].forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, W, H); });
const basic = (tex, extra = {}) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide, fog: false, ...extra });

export function buildWorld5(scene) {
  const g = new THREE.Group(); scene.add(g);
  const hemi = new THREE.HemisphereLight('#b4ccff', '#8a66b0', 1.5); g.add(hemi);          // purple bounce light = purple shadows
  const key = new THREE.DirectionalLight('#ffe0b0', 3.0); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); const sc = key.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 60;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 4; g.add(key, key.target);
  const fill = new THREE.DirectionalLight('#ffd9b0', 0.9); fill.position.set(X0, 3, 12); fill.target.position.set(X0, 1, 0); g.add(fill, fill.target);
  // sky + far paper layers (unlit)
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(700, 190), new THREE.MeshBasicMaterial({ map: skyTex(), fog: false })); sky.position.set(X0, 60, -170); g.add(sky);
  const sunSpr = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), basic(PP.paintSun('#ffb067'), { opacity: 0.95 })); sunSpr.position.set(X0 - 40, 18, -160); g.add(sunSpr);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), basic(mkTex(256, 256, (x, W, H) => { const q = x.createRadialGradient(128, 128, 5, 128, 128, 128); q.addColorStop(0, 'rgba(255,214,150,.75)'); q.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = q; x.fillRect(0, 0, W, H); }), { depthWrite: false })); halo.position.set(X0 - 40, 18, -159); g.add(halo);
  const clouds = []; const CX = [-70, 10, 90, -20, 60];
  CX.forEach((dx, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 25), basic(PP.paintCloud(i + 1, [0, 2, 0, 2, 1][i]), { opacity: 0.9 })); m.position.set(X0 + dx, [52, 62, 48, 42, 70][i], -150 - i); g.add(m); clouds.push(m); });
  [['far', -125, 120, 46, 1], ['forest', -85, 160, 23, 2]].forEach(([pal, z, w, y, sd]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.6, w * 0.7), basic(PP.paintRange(sd, pal), { fog: true })); m.position.set(X0, y, z); g.add(m); });
  // ground
  const gt = groundTex(); gt.repeat.set(10, 3);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 60).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: gt })); ground.position.set(X0, 0, -21.2); ground.receiveShadow = true; g.add(ground);
  // trees
  const r = rng(11), N = 150;
  const trunkG = new THREE.CylinderGeometry(0.28, 0.4, 6, 8).translate(0, 3, 0), coneG = new THREE.ConeGeometry(1, 1, 9);
  const barkM = new THREE.MeshLambertMaterial({ map: barkTex() }), leafM = new THREE.MeshLambertMaterial({ flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkG, barkM, N), cones = [0, 1, 2, 3].map(() => new THREE.InstancedMesh(coneG, leafM, N));
  [trunks, ...cones].forEach((m) => { m.castShadow = true; m.receiveShadow = true; g.add(m); });
  const M = new THREE.Matrix4(), col = new THREE.Color(), pal = ['#2f6b4a', '#3f7d3e', '#27594a', '#58862f', '#8a8a2a'], Q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    const row = i % 10, z = -7 - row * 4.2 - r() * 2.5, x = X0 + (r() - 0.5) * 120, h = 7 + r() * 5 + row * 0.2, w = 1.7 + r() * 0.9, autumn = r() < 0.18;
    for (let k = 0; k < 4; k++) { const s = w * (1.1 - k * 0.2); M.compose(new THREE.Vector3(x, h * (0.34 + k * 0.17) + h * 0.14, z), Q, new THREE.Vector3(s, h * 0.3, s)); cones[k].setMatrixAt(i, M); col.set(autumn ? ['#d9741e', '#e2a02a', '#b8461c'][i % 3] : pal[(i + k) % 5]); col.offsetHSL(0, 0, (k - 1.5) * 0.025); cones[k].setColorAt(i, col); }
    M.compose(new THREE.Vector3(x, 0, z), Q, new THREE.Vector3(1, h / 6, 1)); trunks.setMatrixAt(i, M);
  }
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), 60); rocks.castShadow = rocks.receiveShadow = true; g.add(rocks);
  for (let i = 0; i < 60; i++) { const s = 0.3 + r() * 0.9; M.compose(new THREE.Vector3(X0 + (r() - 0.5) * 90, s * 0.3, -2.2 - r() * 6), new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r() * 6, r())), new THREE.Vector3(s * 1.3, s * 0.8, s)); rocks.setMatrixAt(i, M); col.set(['#7d7f86', '#6a6c75', '#908c88'][i % 3]); rocks.setColorAt(i, col); }
  const bushes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshLambertMaterial({ flatShading: true }), 70); bushes.castShadow = bushes.receiveShadow = true; g.add(bushes);
  for (let i = 0; i < 70; i++) { const s = 0.5 + r() * 0.8; M.compose(new THREE.Vector3(X0 + (r() - 0.5) * 100, s * 0.45, -2 - r() * 5), Q, new THREE.Vector3(s * 1.4, s * 0.8, s)); bushes.setMatrixAt(i, M); col.set(['#3f7a3a', '#6a9a3a', '#c4742a', '#2f6b4f'][i % 4]); bushes.setColorAt(i, col); }
  const pos = new Float32Array(300 * 3); for (let i = 0; i < 300; i++) { pos[i * 3] = X0 + (r() - 0.5) * 40; pos[i * 3 + 1] = 0.3 + r() * 5; pos[i * 3 + 2] = -6 + r() * 14; }
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ color: '#fff0c0', size: 0.06, transparent: true, opacity: 0.7, depthWrite: false })); g.add(motes);
  return {
    key, group: g,
    update(camX, t) {
      key.position.set(camX - 9, 8.5, -3.5); key.target.position.set(camX + 2, 0, 0.5); key.target.updateMatrixWorld();
      fill.position.set(camX, 3, 12); fill.target.position.set(camX, 1, 0); fill.target.updateMatrixWorld();
      motes.position.x = (camX - X0) * 0.9 + Math.sin(t * 0.3) * 0.5; motes.position.y = Math.sin(t * 0.5) * 0.2;
      clouds.forEach((m, i) => (m.position.x = X0 + CX[i] + t * (0.4 + i * 0.1) + (camX - X0) * 0.92));
    },
  };
}
