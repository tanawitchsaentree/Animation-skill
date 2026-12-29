// Cut-out puppet rigs: flat 2D sprites on pivots, living in the 3D scene.
import * as THREE from 'three';
import * as P from './paint.js';

export const MAT = { ctor: THREE.MeshBasicMaterial };
export const SPRITE_MATS = [];           // every sprite material, tinted together (weather / lightning)
export const tintSprites = (r, g, b) => SPRITE_MATS.forEach(m => m.color.setRGB(r, g, b));

const geoCache = new Map();
const planeGeo = (w, h) => { const k = `${w.toFixed(3)}_${h.toFixed(3)}`; if (!geoCache.has(k)) geoCache.set(k, new THREE.PlaneGeometry(w, h)); return geoCache.get(k); };

// spec: {tex,w,h,ax,ay}; pivot sits at (ax,ay) of the sprite (fraction from left / bottom)
export function mk(spec, parent, x = 0, y = 0, z = 0, name = '') {
  const pivot = new THREE.Group(); pivot.position.set(x, y, z); pivot.name = name;
  const mat = new MAT.ctor({ map: spec.tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  SPRITE_MATS.push(mat);
  const mesh = new THREE.Mesh(planeGeo(spec.w, spec.h), mat);
  mesh.position.set((0.5 - spec.ax) * spec.w, (0.5 - spec.ay) * spec.h, 0);
  mesh.renderOrder = 2; mesh.castShadow = true; mesh.receiveShadow = true;
  pivot.add(mesh); pivot.userData.mesh = mesh; pivot.userData.mat = mat; pivot.userData.spec = spec;
  parent.add(pivot);
  return pivot;
}
export const swapTex = (pivot, spec) => { pivot.userData.mat.map = spec.tex; pivot.userData.mat.needsUpdate = true; };

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const cosc = (a) => Math.max(0.22, Math.cos(a));

// ------------------------------------------------------------------ CAMPER
export function buildCamper() {
  const root = new THREE.Group();
  const heads = {};
  for (const e of ['happy', 'look', 'shock', 'scream', 'pant', 'relief', 'dread']) heads[e] = P.paintHead(e);
  const S = { torso: P.paintTorso(), pack: P.paintPack(), uarm: P.paintUpperArm(), farm: P.paintForeArm(), thigh: P.paintThigh(), shin: P.paintShin(), jar: P.paintJar() };

  const hips = new THREE.Group(); hips.position.y = 0.95; root.add(hips);
  const legs = [-1, 1].map((s) => {
    const thigh = mk(S.thigh, hips, s * 0.13, 0.07, 0.0, 'thigh');
    const shin = mk(S.shin, thigh, 0, -0.4, 0.002, 'shin');
    return { thigh, shin, side: s };
  });
  const torso = mk(S.torso, hips, 0, 0, 0.02, 'torso');
  const pack = mk(S.pack, torso, 0, 0.1, -0.08, 'pack');
  const head = mk(heads.happy, torso, 0, 0.58, 0.06, 'head');
  const arms = [-1, 1].map((s) => {
    const up = mk(S.uarm, torso, s * 0.27, 0.5, 0.05, 'uarm');
    const fo = mk(S.farm, up, 0, -0.33, 0.004, 'farm');
    return { up, fo, side: s };
  });
  const jar = mk(S.jar, arms[1].fo, 0.0, -0.3, 0.02, 'jar');   // lives in the right-hand sprite
  return { root, hips, legs, torso, pack, head, arms, jar, heads, S };
}

// state: {phase, amp, mode, expr, tilt, lean, squash, spin, jar, bob, armsUp, throwArm}
export function poseCamper(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'happy', tilt = 0, lean = 0, squash = 1, spin = 0, jar = true, hipsDrop = 0, tuck = 0, armsUp = 0, throwArm = 0, slide = 0, punch = 0 } = st;
  swapTex(R.head, R.heads[expr]);
  R.jar.visible = jar;

  const bob = amp * 0.05 * Math.cos(2 * ph);
  R.hips.position.y = 0.95 + bob - hipsDrop;
  R.hips.rotation.z = spin + 0.05 * amp * Math.sin(ph) + lean * 0.25;
  R.torso.rotation.z = -0.03 * amp * Math.sin(ph) - lean * 0.2 + tilt * 0.3;
  R.torso.scale.set(1 / Math.sqrt(squash), squash, 1);
  R.pack.rotation.z = -0.07 * amp * Math.sin(ph + 0.8) - lean * 0.1;
  R.pack.position.y = 0.1 + 0.02 * amp * Math.sin(2 * ph + 0.6);
  R.head.rotation.z = tilt + 0.05 * amp * Math.sin(2 * ph + 1);
  R.head.position.y = 0.58 + 0.015 * amp * Math.cos(2 * ph + 0.5);

  R.legs.forEach((L, i) => {
    const s = L.side, p = ph + (i === 0 ? 0 : Math.PI), sn = Math.sin(p);
    const lift = Math.max(0, sn) * amp;
    let f1 = 0.95 * lift + 1.0 * tuck, f2 = 1.25 * lift + 0.2 * amp + 1.45 * tuck;
    L.thigh.scale.y = cosc(f1); L.thigh.scale.x = 1 + 0.05 * lift;
    L.thigh.rotation.z = s * (0.05 + 0.1 * Math.max(0, -sn) * amp + 0.25 * tuck + 0.3 * slide);
    L.shin.position.y = -0.4 * L.thigh.scale.y;
    L.shin.scale.y = cosc(f2);
    L.shin.rotation.z = s * 0.05 * lift;
  });
  R.arms.forEach((A, i) => {
    const s = A.side, p = ph + (i === 0 ? Math.PI : 0), sn = Math.sin(p);
    const pump = Math.max(0, sn) * amp;
    const out = 0.12 + 0.35 * armsUp + 0.18 * pump;
    A.up.rotation.z = s * (out + 0.1 * Math.abs(sn) * amp) + (A.side > 0 ? throwArm * -2.0 : 0);
    A.up.scale.y = cosc(0.55 * pump + 0.0);
    A.fo.position.y = -0.33 * A.up.scale.y;
    A.fo.rotation.z = s * (-0.2 - 1.15 * pump * 0.9 - 0.6 * armsUp) + (A.side > 0 ? throwArm * 0.8 : 0);
    A.fo.scale.y = cosc(0.45 * pump);
    if (punch !== 0) {                                           // side-view jab: right arm swings out horizontally, left arm counter-swings
      if (A.side > 0) { const tgt = punch > 0 ? 1.57 : -0.9; const w = Math.abs(punch); A.up.rotation.z = A.up.rotation.z * (1 - w) + tgt * w; A.fo.rotation.z *= (1 - w); A.up.scale.y = 1; A.fo.position.y = -0.33; A.fo.scale.y = 1; }
      else { A.up.rotation.z = A.up.rotation.z * (1 - Math.abs(punch)) - 0.9 * Math.abs(punch); }
    }
  });
  R.hips.rotation.z += -0.22 * punch;
}

// ------------------------------------------------------------------ BEAR
const TINTS = { brown: null, black: 'brightness(0.5) saturate(0.7)', polar: 'grayscale(0.9) brightness(2.1) contrast(0.92)' };
function tintSpec(spec, f) { if (!f) return spec; const src = spec.tex.image, c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d'); x.filter = f; x.drawImage(src, 0, 0); const t = spec.tex.clone(); t.image = c; t.needsUpdate = true; return { ...spec, tex: t }; }
export function buildBear(variant = 'brown') {
  const root = new THREE.Group(), f = TINTS[variant];
  const heads = {};
  for (const e of ['grumpy', 'sneak', 'roar', 'chase', 'dazed', 'happy', 'plead']) heads[e] = tintSpec(P.paintBearHead(e), f);
  const S = { body: tintSpec(P.paintBearBody(), f), arm: tintSpec(P.paintBearArm(), f), leg: tintSpec(P.paintBearLeg(), f), jar: P.paintJar() };
  const hips = new THREE.Group(); root.add(hips);                  // whole-body pivot (rotates for tumbles)
  const legs = [-1, 1].map((s) => ({ side: s, g: mk(S.leg, hips, s * 0.46, 0.5, -0.04, 'hind') }));
  const body = mk(S.body, hips, 0, 0.0, 0.0, 'body');
  const head = mk(heads.grumpy, body, 0, 0.76, 0.06, 'bhead');
  const arms = [-1, 1].map((s) => ({ side: s, g: mk(S.arm, body, s * 0.5, 0.86, 0.08, 'barm') }));
  const jar = mk(S.jar, body, 0, 0.55, 0.14, 'bjar'); jar.scale.setScalar(1.5); jar.visible = false;
  return { root, hips, legs, body, head, arms, jar, heads, S };
}

// st: {phase, amp, expr, rise (0 on all fours -> 1 standing), sit, spin, squash, jar, droop}
export function poseBear(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'grumpy', rise = 0, sit = 0, spin = 0, squash = 1, jar = false, droop = 0, armsOut = 0, bounce = 0 } = st;
  swapTex(R.head, R.heads[expr]);
  R.jar.visible = jar;
  const b = Math.abs(Math.sin(ph));                          // gallop bound
  R.hips.position.y = amp * 0.2 * b + bounce;
  R.hips.rotation.z = spin;
  const sy = squash * (1 + 0.7 * rise - 0.18 * sit) * (1 + amp * 0.06 * Math.cos(ph * 2));
  R.body.scale.set(1 / Math.sqrt(sy) * (1 + 0.1 * sit), sy, 1);
  R.body.rotation.z = amp * 0.05 * Math.sin(ph);
  R.head.position.y = 0.76 + 0.02 * amp * Math.sin(ph * 2 + 1) - 0.1 * droop;
  R.head.rotation.z = amp * 0.08 * Math.sin(ph + 0.6) + droop * 0.2;
  R.head.scale.setScalar(1 + 0.12 * rise);
  R.arms.forEach((A, i) => {
    const s = A.side, p = ph + (i === 0 ? 0 : Math.PI), sn = Math.sin(p), fwd = Math.max(0, sn);
    A.g.scale.setScalar(1 + amp * 0.26 * fwd - amp * 0.1 * (1 - fwd));
    A.g.position.y = 0.86 + amp * 0.1 * fwd * 1.2;
    A.g.rotation.z = s * (0.06 + 0.12 * (1 - fwd) * amp) + s * (-(2.5 * rise) - 0.9 * sit + armsOut);
  });
  R.legs.forEach((L, i) => {
    const s = L.side, p = ph + (i === 0 ? 0.8 : Math.PI + 0.8), sn = Math.sin(p), lift = Math.max(0, sn);
    L.g.scale.set(1, 1 - amp * 0.1 * lift, 1);
    L.g.position.y = 0.5 + amp * 0.18 * lift - 0.28 * sit;
    L.g.rotation.z = s * (0.05 + 0.1 * amp * lift + 0.85 * sit);
  });
  R.jar.position.y = 0.45 + 0.35 * sit;
}
