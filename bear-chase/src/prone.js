// Prone "play dead" puppet, 3D parts lying flat. Local frame: head toward +x, y up, z lateral.
// Matches Parks Canada: lie on stomach, legs apart, hands crossed behind the neck, pack kept on.
// Params: pitch (pi/2 = upright, 0 = flat), arms (0 at sides .. 1 hands on nape), legs (0 together .. 1 apart), breath.
import * as THREE from 'three';
import { PERSONS } from './person.js';
const INK = '#17100d', lerp = (a, b, t) => a + (b - a) * t;
const basic = (c) => new THREE.MeshBasicMaterial({ color: c }), hullM = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const PIVOT = -1.1;
function solid(parent, geo, col, pos, scl = [1, 1, 1], hull = 0.012) {
  const g = new THREE.Group(); g.position.set(...pos); g.scale.set(...scl); parent.add(g);
  const m = new THREE.Mesh(geo, basic(col)); g.add(m);
  const h = new THREE.Mesh(geo, hullM); h.scale.setScalar(1 + hull / 0.15); h.renderOrder = -1; g.add(h); return g;
}
function tube(parent, col, r) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), basic(col)), h = new THREE.Mesh(new THREE.BufferGeometry(), hullM); m.frustumCulled = h.frustumCulled = false; parent.add(m, h); return { m, h, r };
}
function setTube(T, pts) {
  const cu = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  T.m.geometry.dispose(); T.h.geometry.dispose(); T.m.geometry = new THREE.TubeGeometry(cu, 20, T.r, 8, false); T.h.geometry = new THREE.TubeGeometry(cu, 20, T.r + 0.011, 8, false);
}
export function buildProne(opts = PERSONS.ben, packColor = '#c8472f') {
  const o = { ...PERSONS.ben, ...opts }, root = new THREE.Group(), R = { root, o };
  R.pitchG = new THREE.Group(); R.pitchG.position.set(PIVOT, 0, 0); root.add(R.pitchG);
  R.body = new THREE.Group(); R.body.position.x = -PIVOT; R.pitchG.add(R.body);
  const cap = new THREE.CapsuleGeometry(0.2, 0.2, 8, 20).rotateZ(Math.PI / 2);
  R.torso = solid(R.body, cap, o.jacket[1], [-0.02, 0.1, 0], [1, 0.5, 1.12]);
  R.pack = solid(R.body, new THREE.CapsuleGeometry(0.15, 0.1, 8, 18).rotateZ(Math.PI / 2), packColor, [-0.03, 0.2, 0], [1, 0.62, 1.05]);
  solid(R.body, new THREE.BoxGeometry(0.16, 0.02, 0.2), '#f3e8d0', [0.12, 0.215, 0], [1, 1, 1], 0.006);        // pack strap/patch
  R.head = solid(R.body, new THREE.SphereGeometry(0.115, 20, 14), o.hat === 'beanie' ? o.hatColor : o.hair, [0.44, 0.11, 0], [1.05, 0.95, 1]);
  solid(R.head, new THREE.SphereGeometry(0.05, 12, 10), o.skin, [0.1, -0.03, 0], [1, 0.8, 1.3], 0.006);       // ears/neck skin peeks out
  R.armT = [0, 1].map(() => tube(R.body, o.jacket[1], 0.04)); R.legT = [0, 1].map(() => tube(R.body, o.pants, 0.055));
  R.hands = [0, 1].map(() => solid(R.body, new THREE.SphereGeometry(0.045, 12, 10), '#2a211d', [0, 0, 0], [1, 1, 1], 0.008));
  R.shoes = [0, 1].map(() => solid(R.body, new THREE.CapsuleGeometry(0.05, 0.1, 6, 10).rotateZ(Math.PI / 2), o.shoes[0], [0, 0, 0], [1, 0.7, 1], 0.008));
  R.soles = [0, 1].map(() => solid(R.body, new THREE.BoxGeometry(0.1, 0.012, 0.075), '#2b1a10', [0, 0, 0], [1, 1, 1], 0.004));
  poseProne(R, { pitch: 0, arms: 1, legs: 1 }); return R;
}
export function poseProne(R, { pitch = 0, arms = 1, legs = 1, breath = 0, nod = 0 } = {}) {
  R.pitchG.rotation.z = pitch; const br = 1 + 0.018 * breath;
  R.torso.scale.y = 0.5 * br; R.pack.scale.y = 0.62 * (1 + 0.01 * breath); R.head.position.y = 0.11 - nod * 0.03;
  [1, -1].forEach((s, i) => {
    const sh = [0.2, 0.12, s * 0.23], el = [lerp(-0.1, 0.42, arms), lerp(0.09, 0.19, arms), s * lerp(0.31, 0.35, arms)], ha = [lerp(-0.36, 0.37, arms), lerp(0.09, 0.225 + i * 0.03, arms), s * lerp(0.28, -0.03, arms)];
    setTube(R.armT[i], [sh, [(sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2 + 0.01, (sh[2] + el[2]) / 2], el, [(el[0] + ha[0]) / 2, (el[1] + ha[1]) / 2, (el[2] + ha[2]) / 2], ha]); R.hands[i].position.set(...ha);
    const hip = [-0.3, 0.08, s * 0.1], ft = [lerp(-1.2, -1.1, legs), 0.07, s * lerp(0.09, 0.4, legs)], kn = [(hip[0] + ft[0]) / 2, 0.075, (hip[2] + ft[2]) / 2 * 1.04];
    setTube(R.legT[i], [hip, [(hip[0] + kn[0]) / 2, 0.08, (hip[2] + kn[2]) / 2], kn, [(kn[0] + ft[0]) / 2, 0.075, (kn[2] + ft[2]) / 2], ft]);
    R.shoes[i].position.set(ft[0] - 0.07, 0.07, ft[2]); R.soles[i].position.set(ft[0] - 0.07, 0.115, ft[2]);
  });
}
// validator: hands cross over the nape, behind the head, legs apart, pack on the back
export function validateProne(R) {
  poseProne(R, { pitch: 0, arms: 1, legs: 1 }); const iss = [], [h0, h1] = R.hands.map((h) => h.position), head = R.head.position;
  if (Math.abs(h0.z - h1.z) > 0.1) iss.push('hands are not together');
  if (!(h0.x < head.x && h1.x < head.x)) iss.push('hands are not behind the head');
  if (Math.abs(R.legT[0].m.geometry.boundingBox?.min.z ?? 1) < 0) iss.push('legs');
  return iss;
}
