// Canadian boreal forest: terrain, instanced trees, undergrowth, props, weather.
import * as THREE from 'three';
import * as P from './paint.js';

const { Vector3, Matrix4, Color } = THREE;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const fract = (x) => x - Math.floor(x);
export const hash = (a, b = 0, c = 0) => fract(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453);

// ---- noise ----
const vn = (x, z) => {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v;
};
export const fbm = (x, z, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f, z * f); a *= 0.5; f *= 2.03; } return s; };

// ---- world layout ----
export const trailX = (z) => 3.2 * Math.sin(z * 0.04 + 0.5) + 1.4 * Math.sin(z * 0.11);
export const Z_LOG = 11.8;
export const PUDDLES = [{ z: 2.6, w: 3.6, l: 1.9, dx: 0 }, { z: -9, w: 1.4, l: 0.9, dx: 0.7 }, { z: 21, w: 1.6, l: 1.1, dx: -0.6 }, { z: 36, w: 1.8, l: 1.2, dx: 0.3 }, { z: 48, w: 1.5, l: 1.0, dx: -0.4 }, { z: -2, w: 1.0, l: 0.7, dx: -1.0 }];
export const HERO_TREE = { z: -16, dx: -2.3 };
const TRAIL_W = 1.9;

const puddleAt = (x, z) => {
  let m = 0;
  for (const p of PUDDLES) { const cx = trailX(p.z) + p.dx, dx = (x - cx) / (p.w / 2), dz = (z - p.z) / (p.l / 2); m = Math.max(m, 1 - sstep(0.6, 1.0, Math.hypot(dx, dz) + 0.18 * (vn(x * 3, z * 3) - 0.5))); }
  return m;
};

export function groundH(x, z) {
  const d = x - trailX(z);
  let h = 1.4 * fbm(x * 0.03 + 3, z * 0.03) + 0.45 * fbm(x * 0.11, z * 0.11) + 0.08 * vn(x * 0.9, z * 0.9);
  // lift the forest floor beside the trail, keep the trail itself gentle
  const bank = sstep(1.4, 4.2, Math.abs(d));
  h = h * (0.35 + 0.65 * bank) + 0.18 * bank;
  // ruts + puddle dishes
  const rut = Math.exp(-(((Math.abs(d) - 0.55) / 0.16) ** 2)) * (1 - sstep(1.2, 1.7, Math.abs(d)));
  h -= 0.07 * rut;
  h -= 0.1 * puddleAt(x, z);
  return h;
}

// =====================================================================================
export function buildWorld(scene) {
  const W = {};
  const dummy = new THREE.Object3D();
  const col = new Color();
  const toonGrad = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 140, 140, 140, 255, 210, 210, 210, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat);
  toonGrad.minFilter = toonGrad.magFilter = THREE.NearestFilter; toonGrad.needsUpdate = true;

  // ---------- terrain ----------
  {
    const X0 = -62, X1 = 62, Z0 = -75, Z1 = 150, cell = 0.45;
    const nx = Math.round((X1 - X0) / cell), nz = Math.round((Z1 - Z0) / cell);
    const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz);
    g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    const pos = g.attributes.position, cols = new Float32Array(pos.count * 3);
    const moss = [new Color('#4f6f3a'), new Color('#3f5c33'), new Color('#5b7a40'), new Color('#2f4a2b')];
    const litter = [new Color('#8a5f34'), new Color('#a2692f'), new Color('#b9772e'), new Color('#6b5036')];
    const mud = new Color('#5b4430'), mudWet = new Color('#3a2c21'), pud = new Color('#3d505b');
    const c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), d = x - trailX(z);
      pos.setY(i, groundH(x, z));
      const n1 = fbm(x * 0.35, z * 0.35), n2 = fbm(x * 1.7 + 9, z * 1.7), n3 = vn(x * 6, z * 6);
      c.copy(moss[Math.floor(n1 * 3.99)]).lerp(moss[(Math.floor(n1 * 3.99) + 1) % 4], 0.5);
      c.lerp(litter[Math.floor(n2 * 3.99)], clamp((n2 - 0.35) * 1.6) * 0.8);
      c.multiplyScalar(0.82 + 0.3 * n3);
      const tm = 1 - sstep(0.9, 2.3, Math.abs(d) + 0.5 * (n2 - 0.5));
      c.lerp(mud, tm); c.lerp(mudWet, tm * clamp(n1 * 1.4 - 0.2) * 0.7);
      c.lerp(pud, puddleAt(x, z) * 0.9);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = false; scene.add(m);
    // far skirt under the world so the edge never shows
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3f5333' }));
    sk.position.y = -0.4; scene.add(sk);
  }

  // ---------- spruce: jagged, drooping tiers ----------
  const spruceGeo = (() => {
    const seg = 22, pos = [], colr = [], idx = [];
    const apex = [0, 1, 0]; pos.push(...apex); colr.push(0.55, 0.78, 0.55);
    const ringA = [], ringB = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, wob = 0.88 + 0.24 * hash(i, 5);
      ringA.push(pos.length / 3); pos.push(Math.cos(a) * 0.5 * wob, 0.46, Math.sin(a) * 0.5 * wob); colr.push(0.34, 0.55, 0.38);
    }
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, tip = i % 2 === 0;
      const r = tip ? 1.0 : 0.72, y = tip ? -0.1 : 0.12;
      ringB.push(pos.length / 3); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); colr.push(tip ? 0.17 : 0.2, tip ? 0.3 : 0.38, tip ? 0.22 : 0.27);
    }
    const ctr = pos.length / 3; pos.push(0, 0.25, 0); colr.push(0.06, 0.1, 0.08);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      idx.push(0, ringA[j], ringA[i]);
      idx.push(ringA[i], ringA[j], ringB[j]); idx.push(ringA[i], ringB[j], ringB[i]);
      idx.push(ctr, ringB[i], ringB[j]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const barkTex = P.paintBark();
  const trunkGeo = new THREE.CylinderGeometry(0.55, 1, 1, 12, 1, true); trunkGeo.translate(0, 0.5, 0);

  const trees = [];
  let seedN = 0;
  const trunkXZ = [];
  const place = (x, z, hMin, hMax, kind = 'spruce') => { const h = hMin + hash(seedN, 3) * (hMax - hMin); seedN++; trees.push({ x, z, h, kind, r: h * 0.022 + 0.18 }); };
  for (let z = -72; z < 148; z += 1.0) {
    for (const side of [-1, 1]) {
      let n = 1 + (hash(z, side, 1) > 0.6 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const off = 2.7 + Math.pow(hash(z, side, 2 + k), 1.6) * 38;
        const x = trailX(z) + side * off + (hash(z, k, 9) - 0.5) * 2;
        // keep two clearings for the cut-in camera angles
        if (z > Z_LOG - 4 && z < 46 && off < 14 && side > 0) continue;
        if (Math.abs(z - HERO_TREE.z) < 2.2 && Math.abs(x - (trailX(HERO_TREE.z) + HERO_TREE.dx)) < 3) continue;
        const kind = hash(z, side, 7) > 0.88 ? 'maple' : 'spruce';
        place(x, z, kind === 'maple' ? 7 : 8, kind === 'maple' ? 11 : 24, kind);
      }
    }
  }
  const hx = trailX(HERO_TREE.z) + HERO_TREE.dx;
  trees.push({ x: hx, z: HERO_TREE.z, h: 17, kind: 'spruce', r: 0.62, hero: true });
  W.heroTreeX = hx;

  const spruces = trees.filter(t => t.kind === 'spruce'), maples = trees.filter(t => t.kind === 'maple');
  const TIERS = 11;
  const fol = new THREE.InstancedMesh(spruceGeo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad }), spruces.length * TIERS);
  const trunk = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ map: barkTex, color: '#cfc2b0' }), trees.length);
  let fi = 0;
  spruces.forEach((t, ti) => {
    const y0 = groundH(t.x, t.z) - 0.1;
    const baseCol = new Color().setHSL(0.36 + (hash(ti, 1) - 0.5) * 0.05, 0.28 + hash(ti, 2) * 0.12, 0.34 + hash(ti, 3) * 0.1);
    for (let i = 0; i < TIERS; i++) {
      const k = i / (TIERS - 1), R = t.h * 0.19 * Math.pow(1 - k * 0.94, 0.9) + 0.35, H = t.h * 0.2 * (1 - 0.3 * k);
      dummy.position.set(t.x, y0 + t.h * (0.16 + 0.8 * k), t.z);
      dummy.rotation.set((hash(ti, i, 4) - 0.5) * 0.08, hash(ti, i, 5) * 6.28, (hash(ti, i, 6) - 0.5) * 0.08);
      dummy.scale.set(R, H, R); dummy.updateMatrix(); fol.setMatrixAt(fi, dummy.matrix);
      fol.setColorAt(fi, col.copy(baseCol).multiplyScalar(0.82 + 0.3 * hash(ti, i, 7) + 0.18 * k)); fi++;
    }
  });
  let tr = 0;
  const addTrunk = (t, col0) => { dummy.position.set(t.x, groundH(t.x, t.z) - 0.4, t.z); dummy.rotation.set(0, hash(t.x, t.z) * 6, 0); dummy.scale.set(t.r, t.h * (t.kind === 'maple' ? 0.55 : 0.82), t.r); dummy.updateMatrix(); trunk.setMatrixAt(tr, dummy.matrix); trunk.setColorAt(tr, col.set(col0)); tr++; };
  trees.forEach(t => addTrunk(t, t.kind === 'maple' ? '#d6cdbd' : (t.hero ? '#d8cbb8' : '#bfae98')));
  fol.instanceMatrix.needsUpdate = true; fol.instanceColor.needsUpdate = true; trunk.instanceMatrix.needsUpdate = true; trunk.instanceColor.needsUpdate = true;
  fol.frustumCulled = false; trunk.frustumCulled = false;
  scene.add(fol, trunk);

  // maple crowns: clustered puffs in autumn colours
  {
    const puffGeo = new THREE.IcosahedronGeometry(1, 2);
    const p = puffGeo.attributes.position; for (let i = 0; i < p.count; i++) { const n = 0.82 + 0.3 * hash(Math.round(p.getX(i) * 9), Math.round(p.getY(i) * 9), Math.round(p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); }
    puffGeo.computeVertexNormals();
    const puffs = new THREE.InstancedMesh(puffGeo, new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: toonGrad }), maples.length * 9);
    const pal = ['#C8561F', '#D9822B', '#B53A22', '#E3A436', '#9C4A1E'];
    let pi = 0;
    maples.forEach((t, ti) => {
      const y0 = groundH(t.x, t.z), top = t.h * 0.55;
      for (let i = 0; i < 9; i++) {
        const a = hash(ti, i, 1) * 6.28, rr = i === 0 ? 0 : 1.3 + hash(ti, i, 2) * 1.5, s = 1.5 + hash(ti, i, 3) * 1.3;
        dummy.position.set(t.x + Math.cos(a) * rr, y0 + top + 1.2 + hash(ti, i, 4) * 2.8, t.z + Math.sin(a) * rr);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(s * 1.1, s * 0.85, s * 1.1); dummy.updateMatrix(); puffs.setMatrixAt(pi, dummy.matrix);
        puffs.setColorAt(pi, col.set(pal[Math.floor(hash(ti, i, 5) * pal.length)])); pi++;
      }
    });
    puffs.instanceMatrix.needsUpdate = true; puffs.instanceColor.needsUpdate = true; puffs.frustumCulled = false; scene.add(puffs);
  }

  // ---------- undergrowth cards ----------
  const cross = () => { const a = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), b = a.clone().rotateY(Math.PI / 2), c2 = a.clone().rotateY(Math.PI / 4); const g = new THREE.BufferGeometry(); const parts = [a, b, c2]; const pos = [], uv = [], nor = [], idx = []; let o = 0; parts.forEach(pg => { pos.push(...pg.attributes.position.array); uv.push(...pg.attributes.uv.array); nor.push(...pg.attributes.normal.array); idx.push(...Array.from(pg.index.array, v => v + o)); o += pg.attributes.position.count; }); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; };
  const scatter = (tex, count, sMin, sMax, hue, zr = [-70, 140], spread = 22, clearTrail = 0.9) => {
    const m = new THREE.InstancedMesh(cross(), new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, color: '#ffffff' }), count);
    for (let i = 0; i < count; i++) {
      const z = zr[0] + hash(i, 1, hue) * (zr[1] - zr[0]);
      const off = (clearTrail + Math.pow(hash(i, 2, hue), 1.7) * spread) * (hash(i, 3, hue) > 0.5 ? 1 : -1);
      const x = trailX(z) + off, s = sMin + hash(i, 4, hue) * (sMax - sMin);
      dummy.position.set(x, groundH(x, z) - 0.03, z); dummy.rotation.set(0, hash(i, 5, hue) * 6.28, 0); const kz = (z > 6 && z < 46 && off > 0 && off < 13 && hash(i, 9, hue) > 0.12) ? 0.0001 : 1; dummy.scale.set(s * kz, s * kz * (0.8 + 0.4 * hash(i, 6, hue)), s * kz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, col.setHSL(hue + (hash(i, 7, hue) - 0.5) * 0.06, 0.35, 0.5 + 0.25 * hash(i, 8, hue)));
    }
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.frustumCulled = false; scene.add(m); return m;
  };
  scatter(P.paintFern(), 1500, 0.6, 1.2, 0.3, [-70, 140], 22, 2.1);
  scatter(P.paintGrass(), 2400, 0.5, 1.0, 0.22, [-70, 140], 14, 1.6);
  scatter(P.paintGrass(), 500, 0.35, 0.6, 0.16, [-70, 140], 3.2, 1.9);

  // ---------- rocks, logs, mushrooms ----------
  {
    const rg = new THREE.DodecahedronGeometry(1, 1); const p = rg.attributes.position;
    for (let i = 0; i < p.count; i++) { const n = 0.75 + 0.45 * hash(Math.round(p.getX(i) * 7), Math.round(p.getY(i) * 7), Math.round(p.getZ(i) * 7)); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * 0.75, p.getZ(i) * n); }
    rg.computeVertexNormals();
    const N = 150, rocks = new THREE.InstancedMesh(rg, new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: toonGrad }), N);
    for (let i = 0; i < N; i++) {
      const z = -70 + hash(i, 1, 40) * 210, off = (2.1 + Math.pow(hash(i, 2, 40), 1.4) * 20) * (hash(i, 3, 40) > 0.5 ? 1 : -1), x = trailX(z) + off, s = 0.25 + Math.pow(hash(i, 4, 40), 2.2) * 1.3;
      dummy.position.set(x, groundH(x, z) + s * 0.15, z); dummy.rotation.set(0, hash(i, 5, 40) * 6.28, 0); dummy.scale.set(s * 1.2, s, s); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
      rocks.setColorAt(i, col.setHSL(0.28 + 0.1 * hash(i, 6, 40), 0.1 + 0.15 * hash(i, 7, 40), 0.38 + 0.12 * hash(i, 8, 40)));
    }
    rocks.instanceMatrix.needsUpdate = true; rocks.instanceColor.needsUpdate = true; rocks.frustumCulled = false; scene.add(rocks);

    // fallen logs (side of trail) + the big hurdle log across it
    const logGeo = new THREE.CylinderGeometry(1, 1, 1, 14, 1).rotateZ(Math.PI / 2);
    const logs = new THREE.InstancedMesh(logGeo, new THREE.MeshLambertMaterial({ map: barkTex, color: '#cdbfa8' }), 40);
    for (let i = 0; i < 40; i++) {
      const z = -70 + hash(i, 1, 50) * 200, off = (3 + hash(i, 2, 50) * 14) * (hash(i, 3, 50) > 0.5 ? 1 : -1), x = trailX(z) + off, r = 0.2 + hash(i, 4, 50) * 0.3, L = 3 + hash(i, 5, 50) * 5; if (z > 26 && z < 56) { dummy.scale.set(0.0001, 0.0001, 0.0001); dummy.position.set(0, -50, 0); dummy.updateMatrix(); logs.setMatrixAt(i, dummy.matrix); logs.setColorAt(i, col.set("#ffffff")); continue; }
      dummy.position.set(x, groundH(x, z) + r * 0.7, z); dummy.rotation.set(0, hash(i, 6, 50) * 3.14, 0); dummy.scale.set(L, r, r); dummy.updateMatrix(); logs.setMatrixAt(i, dummy.matrix); logs.setColorAt(i, col.set(i % 3 ? '#cdbfa8' : '#9aa088'));
    }
    logs.instanceMatrix.needsUpdate = true; logs.instanceColor.needsUpdate = true; logs.frustumCulled = false; scene.add(logs);

    const tx = trailX(Z_LOG), big = new THREE.Group(), r = 0.52;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, 6.2, 18).rotateZ(Math.PI / 2), new THREE.MeshLambertMaterial({ map: barkTex, color: '#d6c8b0' })); body.scale.set(1, 1, 1);
    body.material.map = barkTex.clone(); body.material.map.repeat.set(1, 3); body.material.map.wrapS = body.material.map.wrapT = THREE.RepeatWrapping; body.material.map.needsUpdate = true;
    big.add(body);
    const moss = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshToonMaterial({ color: '#5f8040', gradientMap: toonGrad }));
    for (let i = 0; i < 6; i++) { const m2 = moss.clone(); m2.position.set(-2.3 + i * 0.95, r * 0.85, 0.05 * i); m2.scale.set(0.55, 0.16, 0.34); big.add(m2); }
    for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 18).rotateY(s * Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#b99a6c' })); ring.position.x = s * 3.1; big.add(ring); }
    big.position.set(tx, groundH(tx, Z_LOG) + r * 0.72, Z_LOG); big.rotation.y = 0.04; scene.add(big);
    W.logTop = groundH(tx, Z_LOG) + r * 1.75;

    // mushrooms
    const mg = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6, 0, 6.283, 0, 1.6), new THREE.MeshToonMaterial({ color: '#d0432d', gradientMap: toonGrad }), 90);
    const ms = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.7, 1, 8), new THREE.MeshToonMaterial({ color: '#efe6d2', gradientMap: toonGrad }), 90);
    for (let i = 0; i < 90; i++) {
      const z = -70 + hash(i, 1, 60) * 200, off = (1.7 + hash(i, 2, 60) * 6) * (hash(i, 3, 60) > 0.5 ? 1 : -1), x = trailX(z) + off, s = 0.05 + hash(i, 4, 60) * 0.09, y = groundH(x, z);
      dummy.position.set(x, y + s * 2.2, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s * 2, s * 1.6, s * 2); dummy.updateMatrix(); mg.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, y + s, z); dummy.scale.set(s * 0.9, s * 2.2, s * 0.9); dummy.updateMatrix(); ms.setMatrixAt(i, dummy.matrix);
    }
    mg.instanceMatrix.needsUpdate = true; ms.instanceMatrix.needsUpdate = true; mg.frustumCulled = ms.frustumCulled = false; scene.add(mg, ms);
  }

  // ---------- leaf litter ----------
  {
    const leafTex = P.paintLeaf(28);
    const N = 3200, lm = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide }), N);
    for (let i = 0; i < N; i++) {
      const z = -70 + hash(i, 1, 70) * 215, off = (0.4 + Math.pow(hash(i, 2, 70), 1.3) * 16) * (hash(i, 3, 70) > 0.5 ? 1 : -1), x = trailX(z) + off, s = 0.7 + hash(i, 4, 70) * 1.2;
      dummy.position.set(x, groundH(x, z) + 0.025, z); dummy.rotation.set(0, hash(i, 5, 70) * 6.28, 0); dummy.scale.set(s, 1, s); dummy.updateMatrix(); lm.setMatrixAt(i, dummy.matrix);
      lm.setColorAt(i, col.setHSL(0.02 + hash(i, 6, 70) * 0.12, 0.7, 0.45 + hash(i, 7, 70) * 0.25));
    }
    lm.instanceMatrix.needsUpdate = true; lm.instanceColor.needsUpdate = true; lm.frustumCulled = false; scene.add(lm);
  }

  // ---------- puddles (glassy, with rain rings) ----------
  {
    const c = P.cv(256, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#9fb3c1'); g.addColorStop(0.55, '#6b8392'); g.addColorStop(1, '#3b4f5c'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.fillStyle = 'rgba(30,45,30,.45)'; for (let i = 0; i < 9; i++) x.fillRect(20 + i * 26, 200, 8, 56);
    const ptex = P.tex(c);
    PUDDLES.forEach((p) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ map: ptex, transparent: true, opacity: 0.82 }));
      const px = trailX(p.z) + p.dx; m.rotation.x = -Math.PI / 2; m.scale.set(p.w * 0.98, p.l * 0.98, 1); m.position.set(px, groundH(px, p.z) + 0.03, p.z); m.renderOrder = 1; scene.add(m);
    });
    const ringTex = P.paintRing();
    const RN = 150;
    const rings = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), RN);
    rings.frustumCulled = false; rings.renderOrder = 2; scene.add(rings);
    W.updateRings = (t) => {
      for (let i = 0; i < RN; i++) {
        const p = PUDDLES[i % PUDDLES.length], ph = fract(t * (1.1 + hash(i, 1) * 0.7) + hash(i, 2)), seed = Math.floor(t * 1.3 + hash(i, 3) * 10);
        const px = trailX(p.z) + p.dx + (hash(i, 4, seed) - 0.5) * p.w * 0.8, pz = p.z + (hash(i, 5, seed) - 0.5) * p.l * 0.8;
        dummy.position.set(px, groundH(px, p.z) + 0.05, pz); dummy.rotation.set(0, 0, 0); const s = 0.02 + ph * 0.34; dummy.scale.set(s, 1, s * 0.8); dummy.updateMatrix(); rings.setMatrixAt(i, dummy.matrix);
        rings.setColorAt(i, col.setScalar((1 - ph) * 0.7));
      }
      rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true;
    };
  }

  // ---------- sign + moose + backdrop ----------
  {
    const sx = trailX(-2) + 2.3, sg = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.08), [new THREE.MeshLambertMaterial({ color: '#5b4126' }), new THREE.MeshLambertMaterial({ color: '#5b4126' }), new THREE.MeshLambertMaterial({ color: '#5b4126' }), new THREE.MeshLambertMaterial({ color: '#5b4126' }), new THREE.MeshLambertMaterial({ map: P.paintSign() }), new THREE.MeshLambertMaterial({ color: '#4a3520' })]);
    board.position.y = 1.55; sg.add(board);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 0.14), new THREE.MeshLambertMaterial({ map: barkTex, color: '#a58f73' })); post.position.set(s * 0.62, 1.0, -0.03); sg.add(post); }
    sg.position.set(sx, groundH(sx, -2), -2); sg.rotation.y = -0.35; scene.add(sg);
    W.sign = sg;

    const moose = P.paintMoose(), mm = new THREE.Mesh(new THREE.PlaneGeometry(moose.w * 1.4, moose.h * 1.4), new THREE.MeshBasicMaterial({ map: moose.tex, transparent: true, alphaTest: 0.4, color: '#7d8f98' }));
    const mx = trailX(-34) + 9, mz = -34; mm.position.set(mx, groundH(mx, mz) + 1.3, mz); scene.add(mm); W.moose = mm;

    W.mountains = [0, 1, 2].map((l) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(520 - l * 40, 130 - l * 8), new THREE.MeshBasicMaterial({ map: P.paintMountains(l), transparent: true, fog: false, depthWrite: false }));
      m.renderOrder = -3 + l; scene.add(m); return { m, l };
    });
  }

  // ---------- weather ----------
  const RN = 2600;
  const rainGeo = new THREE.BoxGeometry(0.014, 1.0, 0.014);
  const rain = new THREE.InstancedMesh(rainGeo, new THREE.MeshBasicMaterial({ color: '#cfdce8', transparent: true, opacity: 0.42, depthWrite: false }), RN);
  rain.frustumCulled = false; scene.add(rain); W.rain = rain;
  const LN = 220, leavesM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: P.paintLeaf(24), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), LN);
  leavesM.frustumCulled = false; scene.add(leavesM);
  const softTex = P.paintSoft('220,232,240'), mists = [];
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16 + hash(i, 1) * 10, 5 + hash(i, 2) * 3), new THREE.MeshBasicMaterial({ map: softTex, transparent: true, opacity: 0.2, depthWrite: false, color: '#c7d6df' }));
    m.renderOrder = 3; scene.add(m); mists.push({ m, i });
  }
  const wrap = (v, c, size) => c + ((((v - c + size / 2) % size) + size) % size) - size / 2;
  const tilt = new THREE.Euler(0, 0, 0.1);

  W.update = (t, cam, camDir) => {
    // rain wraps around the camera
    const cx = cam.x + camDir.x * 12, cy = cam.y, cz = cam.z + camDir.z * 12;
    dummy.rotation.copy(tilt); dummy.scale.set(1, 0.7 + 0.5, 1);
    for (let i = 0; i < RN; i++) {
      const a = hash(i, 1), b = hash(i, 2), c = hash(i, 3), sp = 15 + 5 * hash(i, 4);
      const x = wrap(cx + (a - 0.5) * 44 - t * 1.8, cx, 44), z = wrap(cz + (c - 0.5) * 46, cz, 46), y = wrap(b * 24 - t * sp, cy + 3, 24);
      dummy.position.set(x, y, z); dummy.updateMatrix(); rain.setMatrixAt(i, dummy.matrix);
    }
    rain.instanceMatrix.needsUpdate = true;
    // autumn leaves tumbling down
    for (let i = 0; i < LN; i++) {
      const sp = 0.6 + hash(i, 4) * 0.9, x = wrap(cx + (hash(i, 1) - 0.5) * 36 + Math.sin(t * 0.9 + i) * 0.8 - t * 1.4, cx, 36), z = wrap(cz + (hash(i, 3) - 0.5) * 40 + Math.cos(t * 0.7 + i * 1.3) * 0.8, cz, 40), y = wrap(hash(i, 2) * 16 - t * sp, cy + 2, 16);
      dummy.position.set(x, y, z); dummy.rotation.set(t * (1 + hash(i, 5)) + i, t * (1.5 + hash(i, 6)), t * 0.7 + i * 2); dummy.scale.setScalar(1 + hash(i, 7)); dummy.updateMatrix(); leavesM.setMatrixAt(i, dummy.matrix);
    }
    leavesM.instanceMatrix.needsUpdate = true;
    // mist banks drift across the trail and face the camera
    mists.forEach(({ m, i }) => {
      const z = cam.z - 6 - hash(i, 3) * 60, x = trailX(z) + (hash(i, 4) - 0.5) * 22 + Math.sin(t * 0.07 + i) * 4;
      m.position.set(x, 1.2 + hash(i, 5) * 3.5, z); m.lookAt(cam.x, m.position.y, cam.z);
    });
    W.updateRings(t);
    W.mountains.forEach(({ m, l }) => { m.position.set(cam.x * (0.92 - l * 0.02), 36 - l * 2, cam.z - 190 + l * 28); });
    W.moose.lookAt(cam.x, W.moose.position.y, cam.z);
  };
  return W;
}
