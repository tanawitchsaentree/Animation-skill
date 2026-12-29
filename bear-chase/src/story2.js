// "Play dead" short. Every value is a pure function of narration time t (seconds), driven by audio/timing.json.
import { groundH, trailX, clamp } from './world.js';
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeIn = (t) => t * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));

export let TL = null;                       // timing.json
export const setTiming = (j) => { TL = j; };
const S = (n) => TL.lines[n - 1].start;      // start of narration line n
const E = (n) => TL.lines[n - 1].end;
export const duration = () => TL.total + 2.0;

const Z0 = 17, SPEED = 0.6;
export const T_ROAR = () => S(5) + 0.05;
const Z_STAND = () => Z0 + SPEED * T_ROAR();
export const T_DIVE = () => S(6) + 0.9;
export const T_LAND = () => T_DIVE() + 0.45;
export const T_SNIFF = () => S(7);

export function ben(t) {
  const tr = T_ROAR(), zS = Z_STAND();
  const z = t < tr ? Z0 + SPEED * t : zS;
  const x = trailX(z);
  const s = { x, z, hop: 0, phase: 2 * Math.PI * 0.8 * Math.min(t, tr), amp: t < tr ? 0.5 : 0, expr: 'happy', tilt: 0, lean: 0, squash: 1, spin: 0, jar: false, tuck: 0, hipsDrop: 0, armsUp: 0, throwArm: 0, slide: 0, shake: 0, bang: 0, lying: 0 };
  if (t < tr) {
    if (t > S(3) && t < S(5)) { s.expr = 'happy'; s.armsUp = 0.35 + 0.25 * Math.sin(t * 5); s.squash = 1.03; }
    if (t > S(4)) { s.armsUp = 0.5 + 0.45 * Math.abs(Math.sin(t * 4)); s.tilt = 0.08 * Math.sin(t * 3); }
    return s;
  }
  const k = t - tr;
  if (t < T_DIVE() - 0.9) {                                   // lightning startle, then frozen
    const j = seg(t, tr, tr + 0.22); s.hop = 0.28 * Math.sin(j * Math.PI); s.expr = 'shock'; s.armsUp = 0.9 * Math.sin(j * Math.PI) + 0.4; s.squash = 1 + 0.1 * Math.sin(j * Math.PI);
    s.bang = k > 0.35 ? Math.min(1, (k - 0.35) * 5) : 0; s.shake = 0.01;
    return s;
  }
  if (t < T_DIVE()) {                                         // anticipation: slow gulp
    const j = ease(seg(t, T_DIVE() - 0.9, T_DIVE())); s.expr = 'scream'; s.hipsDrop = 0.18 * j; s.squash = 1 - 0.12 * j; s.armsUp = 0.2; s.tilt = -0.15 * j; s.bang = 0.0;
    return s;
  }
  if (t < T_LAND()) {                                         // the dive: fall sideways in the picture plane
    const j = seg(t, T_DIVE(), T_LAND()); s.spin = -Math.PI / 2 * easeIn(j); s.hipsDrop = 0.7 * easeIn(j); s.hop = 0.35 * Math.sin(j * Math.PI * 0.8) * (1 - j); s.expr = 'scream'; s.armsUp = 1.0; s.slide = j;
    return s;
  }
  const j = seg(t, T_LAND(), T_LAND() + 0.35), bounce = Math.exp(-j * 5) * Math.sin(j * 18) * 0.06;
  s.lying = 1; s.spin = -Math.PI / 2 + bounce; s.hipsDrop = 0.7; s.slide = 1; s.armsUp = 1.0; s.expr = 'dread'; s.squash = 1;
  const tp = T_SNIFF();
  if (t > S(8)) s.shake = 0.006 * Math.sin(t * 60) + 0.004;
  // poked, rolled around
  const p0 = S(9) + 0.5; if (t > p0 && t < p0 + 3.0) { const q = (t - p0); s.spin += 0.09 * Math.sin(q * 7) * Math.exp(-((q % 1.0) * 3)); }
  // chest pumps
  const c0 = S(9) + 3.9; if (t > c0 && t < S(10)) { const q = (t - c0) * 2.4; s.squash = 1 - 0.1 * Math.abs(Math.sin(q * Math.PI)); }
  // fly on nose: face holds, one micro twitch
  if (t > S(10) + 3.4 && t < S(10) + 3.55) s.expr = 'scream';
  if (t > S(10) + 0.2 && t < S(10) + 4.0) s.expr = (t > S(10) + 3.4 && t < S(10) + 3.55) ? 'scream' : 'dread';
  if (t > S(11) + 2.4) s.expr = 'relief';
  return s;
}

export function bear(t) {
  const tr = T_ROAR(), zS = Z_STAND(), bz0 = 13.2;
  const b = { x: 0, z: 0, phase: 0, amp: 0, expr: 'sneak', rise: 0, sit: 0, spin: 0, squash: 1, jar: false, droop: 0, armsOut: 0, bounce: 0, scale: 1.15, shake: 0, fly: 0 };
  const bx0 = trailX(zS);
  if (t < tr) {                                                // stalking Ben, 4 m behind, stopping when he turns
    const zb = Math.max(bz0, Z0 + SPEED * t - 4.2) ; b.z = zb; b.x = trailX(zb) + 0.45 * Math.sin(t * 0.8);
    b.phase = 2 * Math.PI * 0.7 * t; b.amp = 0.4; b.droop = 0.8; b.expr = 'sneak';
    return b;
  }
  b.z = zS - 3.6; b.x = trailX(b.z) + 0.2;
  const k = t - tr;
  if (t < T_DIVE() - 0.9 + 0.6) {                              // rises on hind legs and roars
    b.rise = easeOut(clamp(k / 0.4)) * 0.85; b.expr = 'roar'; b.armsOut = 0.25; b.shake = 0.04 * Math.exp(-k * 1.5) + 0.01;
    return b;
  }
  const lx = trailX(zS), zB = zS - 0.1;
  const tw = T_LAND() + 2.0, tapp = S(7);                      // after dive: wait, then approach
  if (t < tapp) { b.rise = 0.85 * (1 - ease(seg(t, T_DIVE(), T_LAND()))); b.expr = t < T_LAND() ? 'roar' : 'chase'; b.shake = 0.02 * (t < T_LAND()); b.z = zS - 3.6; return b; }
  // approach and sniff
  const a = seg(t, tapp, tapp + 2.6), zApp = lerp(zS - 3.6, zB, ease(a));
  b.z = zApp; b.x = lerp(bx0 + 0.2, lx + 2.3, ease(a));
  b.phase = 2 * Math.PI * 0.8 * t; b.amp = a < 1 ? 0.45 : 0; b.expr = 'sneak'; b.droop = 0.9 + 0.35 * Math.sin(t * 7) * (a >= 1 ? 1 : 0);
  if (t > S(8)) { b.expr = 'grumpy'; b.droop = 1.0 + 0.25 * Math.sin(t * 9); }
  const P9 = S(9) + 0.5;
  if (t > P9 && t < P9 + 3.0) { b.expr = 'chase'; b.droop = 0.4; const q = (t - P9); b.armsOut = 0.9 * Math.max(0, Math.sin(q * 7)) ; b.phase = 0; }
  const C = S(9) + 3.9;
  if (t >= C && t < S(10)) { b.expr = 'plead'; b.rise = 0.35; b.bounce = 0.08 * Math.abs(Math.sin((t - C) * 2.4 * Math.PI)); b.armsOut = 0.5 + 0.5 * Math.abs(Math.sin((t - C) * 2.4 * Math.PI)); b.shake = 0.01; }
  if (t >= S(10)) { b.expr = 'grumpy'; b.rise = 0; b.droop = 0.3; }
  if (t >= S(11)) {
    const q = seg(t, S(11) + 1.6, S(11) + 2.4);                // sighs, then flops down beside Ben
    b.sit = 0.8 * ease(clamp((t - S(11)) / 1.4)); b.expr = t < S(11) + 1.6 ? 'grumpy' : 'dazed'; b.droop = 0.6;
    b.spin = Math.PI * easeIn(q); b.bounce = 0.8 * easeIn(q); b.x = lx + 2.3 + 0.4 * ease(q); b.z = zB;
  }
  return b;
}

export function fly(t) {                                       // circles the nose, lands, sits
  const t0 = S(10) + 0.3; if (t < t0) return null;
  const bn = ben(t), hx = bn.x + 1.0, hy = 0.42, hz = bn.z + 0.18;
  const q = t - t0, land = 2.9;
  if (q < land) { const r = 0.9 * (1 - q / land) + 0.12; return { x: hx + Math.cos(q * 9) * r, y: hy + 0.25 + Math.sin(q * 6) * 0.2 * (1 - q / land), z: hz + Math.sin(q * 9) * r * 0.6, still: false }; }
  const w = Math.sin(t * 50) * 0.01; return { x: hx + 0.02, y: hy + 0.1 + w, z: hz + 0.05, still: true };
}

const CAM = [
  [0.0, 0, [0.6, 1.5, 7.5], [0, 1.1, -3], 40],
  [4.9, 0, [0.4, 1.4, 6.5], [0, 1.1, -3], 38],
  [8.8, 0, [-0.8, 1.1, 5.0], [0, 1.1, -2], 36],
  [13.0, 0, [1.0, 1.2, 5.6], [0, 1.1, -2.5], 38],
  [18.2, 0.5, [0.3, 1.3, 7.0], [0, 1.2, 0], 38],
  [19.2, 0.5, [0.0, 1.4, 8.0], [0, 1.3, 0], 34],
  [21.5, 0.5, [0.0, 1.2, 6.2], [0, 1.2, 0], 32],
  [24.4, 0, [0.6, 1.0, 5.2], [0, 0.9, 0], 38],
  [26.5, 0, [1.6, 1.0, 7.5], [0.0, 0.3, 0], 42],
  [31.2, 0.5, [2.5, 0.7, 6.5], [0, 0.7, 0], 42],
  [34.5, 0.5, [1.4, 0.5, 4.8], [0, 0.6, 0], 40],
  [36.9, 0.3, [1.6, 0.6, 3.6], [0.5, 0.4, 0], 34],
  [40.7, 0.5, [1.9, 1.0, 7.5], [0, 0.5, 0], 42],
  [47.3, 0, [1.9, 0.5, 2.5], [1.0, 0.35, 0], 26],
  [52.2, 0.5, [1.8, 1.0, 7.5], [0, 0.5, 0], 40],
  [58.0, 0.5, [1.6, 1.4, 8.5], [0, 0.55, 0], 44],
  [65.8, 0.5, [1.2, 2.2, 12.5], [0, 0.5, 0], 44],
  [80.0, 0.5, [1.2, 2.2, 12.5], [0, 0.5, 0], 44],
];
export function cameraAt(t) {
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
  const A = CAM[i], B = CAM[i + 1], k = ease(seg(t, A[0], B[0]));
  const bn = ben(t), br = bear(t), w = lerp(A[1], B[1], k);
  const az = lerp(bn.z, br.z, w), ax = lerp(bn.x, br.x, w);
  const off = A[2].map((v, j) => lerp(v, B[2][j], k)), lk = A[3].map((v, j) => lerp(v, B[3][j], k)), fov = lerp(A[4], B[4], k);
  const sh = 0.05 * Math.exp(-(t - T_ROAR()) * 3) * (t > T_ROAR() ? 1 : 0) + 0.04 * Math.exp(-(t - T_LAND()) * 6) * (t > T_LAND() ? 1 : 0);
  const pos = [ax + off[0] + 0.05 * Math.sin(t * 0.8) + sh * Math.sin(t * 77), off[1] + 0.03 * Math.sin(t * 1.1) + sh * Math.sin(t * 91), az + off[2]];
  pos[1] += groundH(pos[0], pos[2]);
  const look = [ax + lk[0], lk[1] + groundH(ax + lk[0], az + lk[2]), az + lk[2]];
  return { pos, look, fov, w };
}
export function flashAt(t) {
  const p = (c, w) => Math.max(0, 1 - Math.abs(t - c) / w), r = T_ROAR();
  const sun = ease(seg(t, S(11) + 2.2, S(12) + 3));
  return { flash: Math.min(1, 1.2 * p(r + 0.03, 0.05) + 0.7 * p(r + 0.13, 0.04) + p(r + 0.24, 0.16) + 0.5 * p(r + 0.5, 0.2)), sun };
}
export const marks = () => ({ S, E });
