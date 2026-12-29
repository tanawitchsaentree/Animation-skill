// The whole film as pure functions of story-time u (seconds). No state, no randomness at run time.
import { groundH, trailX, Z_LOG, PUDDLES, HERO_TREE, clamp, sstep } from './world.js';

export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeIn = (t) => t * t;
const seg = (u, a, b) => clamp((u - a) / (b - a));
const elastic = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) * -1 * -1);

// ---- slow motion: real time -> story time ----
const SM_A = 5.9, SM_B = 6.7, SM_F = 0.4;
export const realToStory = (t) => (t < SM_A ? t : t < SM_A + (SM_B - SM_A) / SM_F ? SM_A + (t - SM_A) * SM_F : SM_B + (t - SM_A - (SM_B - SM_A) / SM_F));
export const STORY_END = 12.9;
export const DURATION = SM_A + (SM_B - SM_A) / SM_F + (STORY_END - SM_B);

// ---- key moments ----
export const T = { roar: 2.55, turn: 2.78, bang: 2.98, crouch: 3.15, run: 3.4, hurdle: 5.65, slip: 7.3, sit: 8.1, throw: 8.25, catch: 8.55, eat: 9.05, relief: 10.0, plead: 11.3 };

// ================= camper =================
const Z0 = -8, WALK = 1.5, ZSTAND = Z0 + WALK * T.roar;
const runZ = (u) => { const t = u - T.run; return ZSTAND + (t < 0.5 ? 8 * t * t : 2 + 8 * (t - 0.5)); };
export function camperZ(u) {
  if (u < T.roar) return Z0 + WALK * u;
  if (u < T.run) return ZSTAND;
  if (u < T.slip) return runZ(u);
  const z7 = runZ(T.slip), s = Math.min(u - T.slip, 0.8);
  return z7 + 8 * s - 5 * s * s;
}
export const Z_SIT = camperZ(T.sit + 0.01);

// integrate cadence (Hz) into a continuous phase table
function phaseTable(freq, end = 15, step = 1 / 480) {
  const n = Math.ceil(end / step), tab = new Float32Array(n + 1); let ph = 0;
  for (let i = 1; i <= n; i++) { ph += 2 * Math.PI * freq((i - 0.5) * step) * step; tab[i] = ph; }
  return (u) => { const f = clamp(u / step, 0, n - 1e-6), i = Math.floor(f); return tab[i] + (tab[i + 1] - tab[i]) * (f - i); };
}
const camperFreq = (u) => (u < T.roar ? 0.95 : u < T.run ? 0 : u < T.slip ? Math.min(2.5, 1.0 + (u - T.run) * 3.0) : 0);
export const camperPhase = phaseTable(camperFreq);

export function camperState(u) {
  const z = camperZ(u), x = trailX(z);
  const s = { x, z, y: 0, phase: camperPhase(u), amp: 0, expr: 'happy', tilt: 0, lean: 0, squash: 1, spin: 0, jar: u < T.throw, tuck: 0, hipsDrop: 0, armsUp: 0, throwArm: 0, slide: 0, shake: 0, hop: 0 };
  if (u < T.roar) { s.amp = 0.5; s.tilt = 0.06 * Math.sin(u * 5.6); }
  else if (u < T.turn) {                       // thunder: startled little jump, freeze
    const k = seg(u, T.roar, T.roar + 0.2); s.hop = 0.2 * Math.sin(k * Math.PI); s.expr = 'shock'; s.squash = 1 + 0.12 * Math.sin(k * Math.PI) - 0.05; s.armsUp = 0.7 * Math.sin(k * Math.PI);
    s.amp = 0.12 * (1 - k);
  } else if (u < T.bang) { s.expr = 'look'; s.tilt = -0.22 * easeOut(seg(u, T.turn, T.turn + 0.15)); s.squash = 1.02; s.shake = 0.01; }
  else if (u < T.crouch) { const k = seg(u, T.bang, T.bang + 0.12); s.expr = 'shock'; s.squash = 1 + 0.18 * Math.sin(k * Math.PI * 0.9) * (1 - k); s.shake = 0.02; s.tilt = -0.08; }
  else if (u < T.run) { const k = easeInOut(seg(u, T.crouch, T.run)); s.expr = 'scream'; s.hipsDrop = 0.32 * k; s.tuck = 0.55 * k; s.squash = 1 - 0.2 * k; s.lean = 0.5 * k; s.armsUp = -0.4 * k; s.tilt = 0.18 * k; }
  else if (u < T.slip) {
    s.expr = 'scream'; s.amp = 1.0; s.lean = 0.0; s.tilt = 0.05 * Math.sin(s.phase); s.squash = 1;
    const k = easeOut(seg(u, T.run, T.run + 0.5)); s.lean = 0.25 * (1 - k) + 0.12; s.amp = 0.5 + 0.5 * k;
    // puddle splash slows the cycle for a beat
    // hurdle over the log
    const dz = z - Z_LOG, hw = 1.75;
    if (Math.abs(dz) < hw) { const q = dz / hw; s.hop = 1.2 * (1 - q * q); s.tuck = 1.0; s.amp = 0; s.expr = 'shock'; s.armsUp = 1.0; s.squash = 1 + 0.08 * (1 - Math.abs(q)); s.lean = -0.15 * q; }
    else if (dz > hw && dz < hw + 1.2) { const k2 = 1 - (dz - hw) / 1.2; s.squash = 1 - 0.18 * k2; s.hipsDrop = 0.12 * k2; }
  } else if (u < T.sit) {                     // banana-peel spin, lands on rear
    const k = seg(u, T.slip, T.sit - 0.15), air = Math.sin(clamp(k * 1.25) * Math.PI);
    s.expr = k < 0.85 ? 'shock' : 'pant'; s.spin = -Math.PI * 2 * easeOut(Math.min(1, k * 1.15)); s.hop = 0.9 * air * (1 - k * 0.4); s.armsUp = 1.0; s.tuck = 0.7; s.amp = 0;
    if (k > 0.95) { s.hipsDrop = 0.55; s.squash = 0.78; }
  } else {                                    // sitting in the mud
    const k = seg(u, T.sit, T.sit + 0.35);
    s.hipsDrop = 0.62; s.tuck = 0.85; s.slide = 1; s.squash = 0.88 + 0.12 * Math.min(1, k + 0.4) - 0.03 * Math.sin((u - T.sit) * 30) * (1 - k);
    s.expr = u < T.sit + 0.18 ? 'look' : u < T.eat ? 'shock' : u < T.relief ? 'pant' : u < T.plead ? 'relief' : 'dread';
    s.armsUp = 0.5; s.tilt = 0;
    if (u >= T.throw && u < T.throw + 0.35) { const kk = seg(u, T.throw, T.throw + 0.3); s.throwArm = Math.sin(kk * Math.PI) * 1.0; s.armsUp = 0.9; s.expr = 'scream'; }
    if (u >= T.relief && u < T.plead) { s.armsUp = 0.9; s.tilt = -0.1 * Math.sin((u - T.relief) * 2); s.squash = 0.9 + 0.03 * Math.sin((u - T.relief) * 5); }
    if (u >= T.plead) { s.shake = 0.03; s.tilt = 0.05; s.armsUp = 0.2; }
    if (u >= T.eat && u < T.relief) s.squash = 0.9 + 0.04 * Math.sin((u - T.eat) * 14);
  }
  s.bangK = elastic(seg(u, T.bang, T.bang + 0.35)) * (u < T.crouch + 0.2 ? 1 : 1 - seg(u, T.crouch + 0.2, T.crouch + 0.4));
  return s;
}

// ================= bear =================
const BEAR_Z0 = HERO_TREE.z, BZ_STAND = BEAR_Z0 + 1.8 * (T.roar - 0.8);   // -12.85
const U_TO = T.run + 0.35 + (Z_LOG - 1.6 - BZ_STAND) / 9.4;                 // takeoff time
const U_LAND = U_TO + 0.5, U_SLIDE = U_LAND + 0.4, U_DAZE_END = 7.7, U_ROLL = 8.0;
export const T_BEAR = { takeoff: U_TO, land: U_LAND, recover: U_DAZE_END };
const bearGallopZ = (u) => { const t = u - T.run; return BZ_STAND + (t < 0.7 ? (9.4 * t * t) / 1.4 : 9.4 * (t - 0.35)); };
const Z_STOP = Z_SIT - 2.7;

export function bearZ(u) {
  if (u < 0.8) return BEAR_Z0;
  if (u < T.roar) return BEAR_Z0 + 1.8 * (u - 0.8);
  if (u < T.run) return BZ_STAND;
  if (u < U_TO) return bearGallopZ(u);
  const zt = Z_LOG - 1.6;
  if (u < U_LAND) return lerp(zt, Z_LOG + 1.9, easeOut(seg(u, U_TO, U_LAND)) * 0.85 + 0.15 * seg(u, U_TO, U_LAND));
  const zl = Z_LOG + 1.9;
  if (u < U_SLIDE) return lerp(zl, zl + 1.8, easeOut(seg(u, U_LAND, U_SLIDE)));
  const zs = zl + 1.8;
  if (u < U_ROLL + 0.3) return zs;
  const catchZ = Z_STOP - 0.25;
  if (u < T.catch + 0.3) return lerp(zs, catchZ, easeIn(seg(u, U_ROLL + 0.3, T.catch + 0.3)) * 0.35 + easeInOut(seg(u, U_ROLL + 0.3, T.catch + 0.3)) * 0.65);
  if (u < T.catch + 0.7) return lerp(catchZ, Z_STOP, easeOut(seg(u, T.catch + 0.3, T.catch + 0.7)));
  return Z_STOP;
}
const bearFreq = (u) => (u < 0.8 ? 0 : u < T.roar ? 0.7 : u < T.run ? 0 : u < U_TO ? Math.min(2.2, 0.8 + (u - T.run) * 2.2) : u > U_ROLL + 0.3 && u < T.catch + 0.3 ? 2.4 : 0);
export const bearPhase = phaseTable(bearFreq);

export function bearState(u) {
  const z = bearZ(u);
  let x = trailX(z), s = { z, x: 0, phase: bearPhase(u), amp: 0, expr: 'grumpy', rise: 0, sit: 0, spin: 0, squash: 1, jar: false, droop: 0, armsOut: 0, bounce: 0, hidden: false, scale: 1.15, stars: 0, shake: 0, visible: true };
  const hx = trailX(BEAR_Z0) + HERO_TREE.dx;
  if (u < 0.8 || u < 1.6) {                         // peeking round the big spruce, then ducking back
    const peek = u < 0.45 ? easeInOut(seg(u, 0.05, 0.35)) : u < 0.8 ? 1 - easeInOut(seg(u, 0.55, 0.8)) : u < 1.1 ? easeInOut(seg(u, 0.9, 1.1)) : 1;
    s.x = lerp(hx + 0.1, hx + 1.05, easeInOut(seg(u, 0.8, 1.7)) * (u > 0.8 ? 1 : 0)) + (u < 0.8 ? 0.9 * peek : 0) * 1;
    s.expr = 'sneak'; s.droop = 0.8; s.amp = u > 0.8 ? 0.35 : 0;
    s.z = BEAR_Z0 + 0.2 - (u < 0.8 ? 0.0 : 0);
    if (u < 0.8) { s.x = hx + 0.35 + 0.8 * peek; s.hiddenPart = 1 - peek; }
  }
  if (u >= 1.6 && u < T.roar) { s.x = trailX(z) + 0.5 * Math.sin(u * 2); s.expr = 'sneak'; s.droop = 0.7; s.amp = 0.4; }
  if (u >= 0.8 && u < 1.6) { s.x = lerp(hx + 0.35, trailX(z) + 0.2, easeInOut(seg(u, 0.8, 1.6))); }
  if (u >= T.roar && u < T.roar + 0.55) { const k = seg(u, T.roar, T.roar + 0.4); s.x = trailX(z); s.rise = easeOut(k) * 0.85; s.expr = 'roar'; s.armsOut = 0.2 * k; s.shake = 0.05 * (1 - k); s.amp = 0; s.squash = 1; }
  else if (u >= T.roar + 0.55 && u < T.crouch) { s.x = trailX(z); s.rise = 0.85 + 0.03 * Math.sin((u - T.roar) * 30); s.expr = 'roar'; s.shake = 0.03; s.armsOut = 0.2; }
  else if (u >= T.crouch && u < T.run) { const k = easeIn(seg(u, T.crouch, T.run)); s.x = trailX(z); s.rise = 0.85 * (1 - k); s.expr = 'chase'; s.squash = 1 - 0.1 * k; }
  else if (u >= T.run && u < U_TO) { s.x = trailX(z) + 0.2 * Math.sin(u * 3); s.expr = 'chase'; s.amp = 1.0; s.bounce = 0; }
  else if (u >= U_TO && u < U_LAND) {                  // late, clumsy leap -> flips over the log
    const k = seg(u, U_TO, U_LAND); s.x = trailX(z); s.amp = 0.2; s.expr = 'roar'; s.spin = -Math.PI * easeInOut(k) * 1.0; s.bounce = 1.5 * Math.sin(k * Math.PI) - 0.05; s.squash = 1 + 0.06 * Math.sin(k * Math.PI);
  } else if (u >= U_LAND && u < U_ROLL) { // on its back
    const k = seg(u, U_LAND, U_LAND + 0.18); s.x = trailX(z); s.spin = -Math.PI; s.expr = 'dazed'; s.squash = 1 - 0.18 * Math.sin(k * Math.PI) ; s.bounce = 0.0;
    s.stars = u > U_LAND + 0.25 ? 1 : 0; s.shake = u < U_LAND + 0.2 ? 0.04 : 0;
  } else if (u >= U_ROLL && u < U_ROLL + 0.3) {        // rolls up onto its feet
    const k = easeInOut(seg(u, U_ROLL, U_ROLL + 0.3)); s.x = trailX(z); s.spin = -Math.PI - Math.PI * k; s.expr = 'chase'; s.bounce = 0.4 * Math.sin(k * Math.PI);
  } else if (u >= U_ROLL + 0.3 && u < T.catch + 0.3) { s.x = trailX(z) + 0.1; s.expr = 'chase'; s.amp = 1.1; s.spin = -Math.PI * 2; s.scale = 1.15; }
  else if (u >= T.catch + 0.3 && u < T.catch + 0.7) {  // snatches the jar mid-air then skids to a stop
    const k = seg(u, T.catch + 0.3, T.catch + 0.7); s.x = trailX(z) + 0.1; s.spin = -Math.PI * 2; s.expr = 'happy'; s.jar = true; s.bounce = 0.7 * Math.sin(k * Math.PI) * (1 - k); s.amp = 0.4 * (1 - k); s.squash = 1 - 0.2 * Math.sin(k * Math.PI);
    s.rise = 0.0; s.sit = 0.5 * k;
  } else if (u >= T.catch + 0.7) {
    s.x = trailX(z) + 0.1; s.spin = -Math.PI * 2; s.jar = u < T.plead + 0.4; s.sit = 1; s.expr = u < T.plead ? 'happy' : 'plead';
    s.squash = 1 + 0.025 * Math.sin((u - T.catch) * 11);
    if (u >= T.plead) { s.sit = 0.8; s.armsOut = 0.0; }
  }
  if (s.expr === 'happy') s.squash *= 1 + 0.02 * Math.sin(u * 13);
  s.spin = s.spin || 0;
  return s;
}

// ================= props =================
// the honey jar after the throw: arcs from the camper over the bear's head
export function flyingJar(u) {
  if (u < T.throw + 0.1 || u > T.catch + 0.3) return null;
  const k = seg(u, T.throw + 0.1, T.catch + 0.3), zc = Z_SIT, zb = bearZ(T.catch + 0.3) + 0.2;
  const z = lerp(zc - 0.2, zb, easeOut(k)), x = trailX(z) + 0.1;
  return { x, z, y: 0.8 + 1.8 * Math.sin(k * Math.PI) + 0.4 * (1 - k), rot: k * 12 };
}

// ================= camera =================
// keyframes: u, anchor weight (0 = camper, 1 = bear, .5 = mid), offset [side, height, ahead], look [side, height, ahead], fov
const CAM = [
  [0.0, 0, [0.5, 1.9, 8.2], [0, 1.0, -2], 40],
  [2.3, 0, [0.2, 1.8, 7.2], [0, 1.0, -3], 38],
  [2.75, 0, [0.0, 1.2, 4.6], [0, 1.2, -1], 33],
  [3.35, 0, [0.0, 1.1, 4.4], [0, 1.0, -3], 34],
  [3.95, 0, [1.5, 0.9, 6.8], [0, 1.1, -3.5], 40],
  [5.2, 0.15, [1.2, 0.95, 6.6], [0, 1.1, -3.5], 40],
  [5.7, 0.9, [8.5, 1.7, 2.6], [0, 0.9, 0], 50],
  [7.0, 0.8, [8.5, 1.7, 3.4], [0, 0.9, 0], 50],
  [7.7, 0, [1.6, 1.5, 6.6], [0, 1.1, -3], 40],
  [8.2, 0.0, [2.4, 1.5, 6.8], [0, 1.0, -3], 42],
  [9.4, 0.3, [4.8, 1.6, 8.0], [0, 0.9, 0], 38],
  [11.2, 0.5, [6.6, 1.4, 8.6], [0, 0.9, 0], 40],
  [12.9, 0.5, [5.4, 1.3, 7.2], [0, 0.9, 0], 38],
];
export function cameraAt(u) {
  let i = 0; while (i < CAM.length - 2 && u >= CAM[i + 1][0]) i++;
  const A = CAM[i], B = CAM[i + 1], k = easeInOut(seg(u, A[0], B[0]));
  const w = lerp(A[1], B[1], k), off = A[2].map((v, j) => lerp(v, B[2][j], k)), lk = A[3].map((v, j) => lerp(v, B[3][j], k)), fov = lerp(A[4], B[4], k);
  const cz = camperZ(u - 0.12), bz = bearZ(u - 0.12), az = lerp(cz, bz, w);
  const ax = trailX(az);
  const sh = (a, f) => a * Math.sin(u * f) ;
  let shake = 0;
  shake += 0.06 * Math.exp(-(u - T.roar) * 4) * (u > T.roar ? 1 : 0) + 0.05 * Math.exp(-(u - 6.7) * 5) * (u > 6.7 ? 1 : 0) + 0.04 * Math.exp(-(u - T.slip - 0.7) * 5) * (u > T.slip + 0.7 ? 1 : 0);
  const pos = [ax + off[0] + 0.12 * Math.sin(u * 0.9) + shake * Math.sin(u * 73), off[1] + 0.05 * Math.sin(u * 1.3) + shake * Math.sin(u * 91), az + off[2] + 0.1 * Math.sin(u * 0.7)];
  const look = [ax + lk[0] + 0.06 * Math.sin(u * 1.1), lk[1], az + lk[2]]; look[1] += groundH(look[0], look[2]); pos[1] += Math.max(groundH(pos[0], pos[2]), 0) ;
  return { pos, look, fov, w };
}

export function flashAt(u) {
  const p = (c, w) => Math.max(0, 1 - Math.abs(u - c) / w);
  return Math.min(1, 1.2 * p(T.roar + 0.03, 0.05) + 0.7 * p(T.roar + 0.13, 0.04) + 1.0 * p(T.roar + 0.24, 0.16) + 0.55 * p(T.roar + 0.5, 0.2));
}
export { PUDDLES };
