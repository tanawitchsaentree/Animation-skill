// Paper-diorama world: painted cards at real 3D depths (so camera moves give true parallax), three separate sets:
//   x=0   boreal forest (main story)      x=300 dusk forest clearing (grizzly + black-bear demos)      x=600 arctic ice field (polar bear demo)
import * as THREE from 'three';
import * as P from './paint.js';
import * as PP from './paper.js';
import { SPRITE_MATS } from './rig.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const groundH = () => 0;
export const trailX = (z) => (z > 80 ? 600 : z > 40 ? 300 : 0);
export const SIDE_X = 900;
export const SETS = [{ x0: 0, z0: -20, z1: 52, kind: 'forest' }, { x0: 300, z0: 30, z1: 80, kind: 'dusk' }, { x0: 600, z0: 70, z1: 130, kind: 'ice' }];
const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

export function buildWorld(scene) {
  const W = { rainOn: true }, dummy = new THREE.Object3D();
  const basic = (map, o = {}) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: o.alphaTest ?? 0.45, side: THREE.DoubleSide, fog: o.fog ?? true, depthWrite: o.depthWrite ?? true }); if (o.tint !== false) SPRITE_MATS.push(m); return m; };
  const quadGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const plane = (map, w, h, x, y, z, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(map, { fog: false, alphaTest: 0.02, ...o })); m.position.set(x, y + h / 2, z); m.renderOrder = o.order ?? -5; scene.add(m); return m; };
  const cards = (map, items, o = {}) => { const im = new THREE.InstancedMesh(quadGeo, basic(map, o), items.length); items.forEach((it, i) => { dummy.position.set(it.x, it.y ?? 0, it.z); dummy.rotation.set(0, it.ry ?? 0, 0); dummy.scale.set(it.w, it.h, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); im.frustumCulled = false; scene.add(im); return im; };

  for (const set of SETS) {
    const { x0, z0, z1, kind } = set, ice = kind === 'ice';
    // ---- backdrop: sky, sun, ranges, swirl clouds (far, no fog) ----
    plane(PP.paintSky(kind), 700, 260, x0, -6, -190, { order: -9 });
    if (!ice) plane(PP.paintSun(kind === 'dusk' ? '#e0452f' : '#e8704a'), 80, 80, x0 + 8, 6, -178, { order: -8 }); else plane(PP.paintAurora(), 420, 210, x0, 34, -176, { order: -8 });
    plane(PP.paintRange(1, ice ? 'icefar' : 'far', !ice), 560, 150, x0 - 20, -4, -172, { order: -7 });
    plane(PP.paintRange(2, ice ? 'ice' : 'forest', !ice), 520, 142, x0 + 30, -3, -150, { order: -6 });
    for (let i = 0; i < 6; i++) plane(PP.paintCloud(i + 1, ice ? 1 : i % 3), 120 + hash(i) * 90, 42 + hash(i, 1) * 24, x0 - 160 + i * 66 + hash(i, 2) * 20, 24 + hash(i, 3) * 40, -160 + hash(i, 4) * 24, { order: -7, depthWrite: false });

    // ---- ground ----
    const gtex = ice ? PP.paintSnowGround() : PP.paintGroundMoss(); gtex.repeat.set(10, (z1 - z0 + 60) / 6);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(120, z1 - z0 + 120).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gtex })); g.position.set(x0, -0.02, (z0 + z1) / 2); SPRITE_MATS.push(g.material); scene.add(g);
    if (!ice) { const pt = PP.paintPath(); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(1, (z1 - z0 + 60) / 7); const pm = new THREE.Mesh(new THREE.PlaneGeometry(3.4, z1 - z0 + 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pt, transparent: true, alphaTest: 0.02, depthWrite: false })); pm.position.set(x0, 0.01, (z0 + z1) / 2); pm.renderOrder = 0; SPRITE_MATS.push(pm.material); scene.add(pm); }

    // ---- depth cards ----
    const zs = []; for (let z = z0 - 6; z < z1 + 8; z += 1.05) zs.push(z);
    if (!ice) {
      const T = [0, 1, 2].map((i) => ({ tex: PP.paintSpruce(i + 1, i), items: [] })), M = [1, 2, 3].map((i) => ({ tex: PP.paintMaple(i), items: [] })), Bsh = [0, 1].map((i) => ({ tex: PP.paintBush(i + 1, i), items: [] })), Rk = [{ tex: PP.paintRock(1), items: [] }, { tex: PP.paintRock(2), items: [] }];
      zs.forEach((z, zi) => [-1, 1].forEach((side) => {
        const n = 1 + (hash(z, side, 1) > 0.55 ? 1 : 0);
        for (let k = 0; k < n; k++) {
          const off = 3.6 + Math.pow(hash(z, side, 2 + k), 1.5) * 26, h = 6 + hash(z, side, 4 + k) * 9 + (off < 6 ? 0 : off * 0.1), x = x0 + side * off + (hash(z, k, 9) - 0.5) * 2, zz = z + (hash(z, side, 6) - 0.5) * 1.2;
          if (hash(z, side, 7) > 0.86) { const m = M[(zi + k) % 3]; m.items.push({ x, z: zz, w: h * 0.55, h: h * 0.7 }); } else { const t = T[(zi + k + (side > 0 ? 1 : 0)) % 3]; t.items.push({ x, z: zz, w: h * 0.5, h }); }
        }
        // low things closer to the path: bushes and rocks
        if (hash(z, side, 11) > 0.45) { const off = 4.0 + hash(z, side, 12) * 4.5, b = Bsh[(zi + 1) % 2]; b.items.push({ x: x0 + side * off, z: z + hash(z, 1, 3), w: 1.6 + hash(z, 2, 5) * 1.6, h: 1.0 + hash(z, 3, 5) }); }
        if (hash(z, side, 13) > 0.8) { const off = 3.4 + hash(z, side, 14) * 3.0, r = Rk[zi % 2]; r.items.push({ x: x0 + side * off, z, w: 1.2 + hash(z, 4, 5), h: 0.8 + hash(z, 5, 5) * 0.6 }); }
      }));
      [...T, ...M, ...Bsh, ...Rk].forEach((s) => s.items.length && cards(s.tex, s.items));
      const fern = P.paintFern(), grass = P.paintGrass(), fi = [], gi = [];
      zs.forEach((z) => { for (let k = 0; k < 3; k++) { const side = hash(z, k, 20) > 0.5 ? 1 : -1, off = 2.7 + hash(z, k, 21) * 3.0; (k % 2 ? fi : gi).push({ x: x0 + side * off, z: z + hash(z, k, 22), w: 0.9 + hash(z, k, 23) * 0.7, h: 0.5 + hash(z, k, 24) * 0.3 }); } });
      cards(fern, fi.map((o) => ({ ...o, w: o.w * 1.8, h: o.h * 1.3 }))); cards(grass, gi);
      // framing foreground leaves, close to the path, out of focus
      const fg = PP.paintFgLeaf(1); const fgi = []; for (let z = z0; z < z1; z += 7) [-1, 1].forEach((s) => fgi.push({ x: x0 + s * (3.4 + hash(z, s, 30) * 0.8), z: z + hash(z, s, 31) * 3, w: 1.6 + hash(z, s, 32) * 0.6, h: 2.0 + hash(z, s, 33) * 0.6 }));
      cards(fg, fgi);
    } else {
      const IB = [1, 2].map((i) => ({ tex: PP.paintIceberg(i), items: [] })), SP = { tex: PP.paintIceSpikes(1), items: [] }, MD = { tex: PP.paintSnowMound(1), items: [] }, RC = { tex: PP.paintRock(3, true), items: [] };
      zs.forEach((z, zi) => [-1, 1].forEach((side) => {
        const off = 5 + Math.pow(hash(z, side, 2), 1.4) * 30, x = x0 + side * off, h = 6 + hash(z, side, 4) * 11; if (hash(z, side, 3) > 0.45) IB[zi % 2].items.push({ x, z, w: h * 0.9, h });
        if (hash(z, side, 5) > 0.82) SP.items.push({ x: x0 + side * (4 + hash(z, side, 6) * 8), z, w: 3 + hash(z, 1, 2) * 2, h: 3.4 + hash(z, 2, 2) * 2 });
        const off2 = 3.2 + hash(z, side, 8) * 5; MD.items.push({ x: x0 + side * off2, z, w: 3 + hash(z, side, 9) * 3, h: 0.7 + hash(z, side, 10) * 0.7 });
        if (hash(z, side, 15) > 0.85) RC.items.push({ x: x0 + side * (2.4 + hash(z, side, 16) * 2.5), z, w: 1.4, h: 0.9 });
      }));
      [...IB, SP, MD, RC].forEach((s) => s.items.length && cards(s.tex, s.items));
      const fg = PP.paintFgLeaf(2, true), fgi = []; for (let z = z0; z < z1; z += 8) [-1, 1].forEach((s) => fgi.push({ x: x0 + s * (3.4 + hash(z, s, 30) * 0.5), z: z + hash(z, s, 31) * 3, w: 1.6, h: 2.0 })); cards(fg, fgi);
    }
  }


  // ---- side-scroller set (x0 = 900): characters live on z = 0, the camera looks down -z from z = +10, rows of cards recede behind ----
  {
    const x0 = SIDE_X; plane(PP.paintSky('dusk'), 900, 260, x0, -6, -190, { order: -9 }); plane(PP.paintSun('#e0452f'), 90, 90, x0 + 14, 8, -178, { order: -8 });
    plane(PP.paintRange(1, 'far', true), 700, 150, x0 - 10, -4, -172, { order: -7 }); plane(PP.paintRange(2, 'forest', true), 640, 142, x0 + 40, -3, -150, { order: -6 });
    for (let i = 0; i < 9; i++) plane(PP.paintCloud(i + 1, i % 3), 130 + hash(i) * 90, 44 + hash(i, 1) * 24, x0 - 200 + i * 60 + hash(i, 2) * 20, 22 + hash(i, 3) * 40, -160 + hash(i, 4) * 24, { order: -7, depthWrite: false });
    const gt = PP.paintGroundMoss(); gt.repeat.set(40, 10); const gm = new THREE.Mesh(new THREE.PlaneGeometry(520, 140).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gt })); gm.position.set(x0 + 60, -0.02, -20); SPRITE_MATS.push(gm.material); scene.add(gm);
    const pt = PP.paintPath(); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(1, 70);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 520).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: pt, transparent: true, alphaTest: 0.02, depthWrite: false })); pm.position.set(x0 + 60, 0.01, 0); pm.renderOrder = 0; SPRITE_MATS.push(pm.material); scene.add(pm);
    const T = [0, 1, 2].map((i) => ({ tex: PP.paintSpruce(i + 1, i), items: [] })), M = [1, 2, 3].map((i) => ({ tex: PP.paintMaple(i), items: [] })), Bsh = [0, 1].map((i) => ({ tex: PP.paintBush(i + 1, i), items: [] })), Rk = [{ tex: PP.paintRock(1), items: [] }, { tex: PP.paintRock(2), items: [] }];
    const rows = [-3.2, -5.5, -8.5, -12, -16, -21, -27, -34, -42]; let n = 0;
    rows.forEach((rz, ri) => { const step = 1.4 + ri * 0.35; for (let x = -50; x < 150; x += step) { n++; const h = 5 + hash(n, 1) * 7 + ri * 0.7, xx = x0 + x + (hash(n, 2) - 0.5) * step * 0.8, zz = rz + (hash(n, 3) - 0.5) * 1.5; if (hash(n, 4) > 0.84) M[n % 3].items.push({ x: xx, z: zz, w: h * 0.6, h: h * 0.75 }); else T[n % 3].items.push({ x: xx, z: zz, w: h * 0.5, h }); } });
    for (let x = -50; x < 150; x += 2.1) { n++; Bsh[n % 2].items.push({ x: x0 + x + hash(n, 5), z: -1.8 - hash(n, 6) * 1.2, w: 1.6 + hash(n, 7) * 1.4, h: 0.9 + hash(n, 8) * 0.7 }); if (hash(n, 9) > 0.8) Rk[n % 2].items.push({ x: x0 + x, z: -1.6 - hash(n, 10), w: 1.3, h: 0.9 }); }
    [...T, ...M, ...Bsh, ...Rk].forEach((s) => s.items.length && cards(s.tex, s.items));
    const fern = P.paintFern(), grass = P.paintGrass(), fi = [], gi = []; for (let x = -50; x < 150; x += 0.9) { n++; (hash(n, 1) > 0.5 ? fi : gi).push({ x: x0 + x, z: 2.4 + hash(n, 2) * 5.5, w: 1.2 + hash(n, 3), h: 0.5 + hash(n, 4) * 0.4 }); }
    cards(fern, fi), cards(grass, gi);
    const fg = PP.paintFgLeaf(1), fgi = []; for (let x = -40; x < 150; x += 11) fgi.push({ x: x0 + x + hash(x, 1) * 4, z: 6.8, w: 2.2, h: 2.6 }); 
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.5), basic(PP.paintSignCard(P.paintSign()), { alphaTest: 0.3 })); sg.geometry.translate(0, 1.25, 0); sg.position.set(x0 + 22, 0, -1.6); scene.add(sg);
  }

  // ---- warning sign ----
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.5), basic(PP.paintSignCard(P.paintSign()), { alphaTest: 0.3 })); m.geometry.translate(0, 1.25, 0); m.position.set(2.3, 0, 23.7); scene.add(m); W.sign = m; }

  // ---- weather: rain / snow / leaves (instanced, wrap around the camera) ----
  const RN = 1800, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.9, 0.014), new THREE.MeshBasicMaterial({ color: '#e6f0f4', transparent: true, opacity: 0.42, depthWrite: false }), RN); rain.frustumCulled = false; scene.add(rain); W.rain = rain;
  const SN = 1100, snow = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, fog: false }), SN); snow.frustumCulled = false; scene.add(snow);
  const LN = 160, leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: P.paintLeaf(24), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), LN); leaves.frustumCulled = false; scene.add(leaves);
  const mist = PP.paintMistBand(1), mists = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(16 + hash(i, 1) * 8, 3.2), new THREE.MeshBasicMaterial({ map: mist, transparent: true, opacity: 0.2, depthWrite: false, color: '#fff3de' })); m.renderOrder = 3; scene.add(m); mists.push({ m, i }); }
  const wrap = (v, c, size) => c + ((((v - c + size / 2) % size) + size) % size) - size / 2, tilt = new THREE.Euler(0, 0, 0.1);
  W.update = (t, cam, camDir) => {
    const si = clamp(Math.round(cam.x / 300), 0, 3), ice = si === 2, cx = cam.x + camDir.x * 10, cy = cam.y, cz = cam.z + camDir.z * 10;
    rain.visible = W.rainOn && !ice; snow.visible = ice; leaves.visible = !ice;
    if (rain.visible) { dummy.rotation.copy(tilt); dummy.scale.set(1, 1.2, 1); for (let i = 0; i < RN; i++) { const a = hash(i, 1), b = hash(i, 2), c = hash(i, 3), sp = 13 + 5 * hash(i, 4); dummy.position.set(wrap(cx + (a - 0.5) * 30 - t * 1.6, cx, 30), wrap(b * 20 - t * sp, cy + 3, 20), wrap(cz + (c - 0.5) * 32, cz, 32)); dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix); } rain.instanceMatrix.needsUpdate = true; }
    if (ice) { dummy.rotation.set(0, 0, 0); for (let i = 0; i < SN; i++) { const sp = 0.6 + hash(i, 4) * 0.9, s = 0.6 + hash(i, 7) * 1.4; dummy.position.set(wrap(cx + (hash(i, 1) - 0.5) * 26 + Math.sin(t * 0.8 + i) * 0.7 - t * 0.5, cx, 26), wrap(hash(i, 2) * 14 - t * sp, cy + 2, 14), wrap(cz + (hash(i, 3) - 0.5) * 28, cz, 28)); dummy.scale.setScalar(s); dummy.lookAt(cam); dummy.updateMatrix(); snow.setMatrixAt(i, dummy.matrix); } snow.instanceMatrix.needsUpdate = true; }
    else { for (let i = 0; i < LN; i++) { const sp = 0.6 + hash(i, 4) * 0.9; dummy.position.set(wrap(cx + (hash(i, 1) - 0.5) * 24 + Math.sin(t * 0.9 + i) * 0.8 - t * 1.2, cx, 24), wrap(hash(i, 2) * 12 - t * sp, cy + 2, 12), wrap(cz + (hash(i, 3) - 0.5) * 28, cz, 28)); dummy.rotation.set(t * (1 + hash(i, 5)) + i, t * (1.5 + hash(i, 6)), t * 0.7 + i * 2); dummy.scale.setScalar(1 + hash(i, 7)); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix); } leaves.instanceMatrix.needsUpdate = true; }
    mists.forEach(({ m, i }) => { m.visible = true; const z = cam.z - 14 - hash(i, 3) * 40; m.position.set(cam.x + (hash(i, 4) - 0.5) * 16 + Math.sin(t * 0.07 + i) * 3, 0.8 + hash(i, 5) * 2.2, z); m.material.color.set(ice ? '#e4f2ff' : '#fff3de'); });
  };
  return W;
}
