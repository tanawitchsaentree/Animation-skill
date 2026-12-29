// Same action as story4, but: (1) pose parameters pass through critically-damped followers (smooth, with follow-through),
// (2) a perspective camera that cuts between angles, orbits, pans and pushes, all eased.
import * as S4 from './story4.js';
export * from './story4.js';
const { ben: ben0, bear: bear0, pol: pol0, TC } = S4, X0 = 899.85, SX = 900;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm5 = (t) => t * t * t * (t * (t * 6 - 15) + 10), sm = (a, b, u) => { const t = clamp((u - a) / (b - a)); return t * t * (3 - 2 * t); };
const STEP = 1 / 240, N = Math.ceil(16 / STEP);
const SMOOTH = { amp: 10, tilt: 12, lean: 10, squash: 16, hipsDrop: 14, armsUp: 11, throwArm: 14, punch: 26, tuck: 12, rise: 9, sit: 9, droop: 9, armsOut: 11, hop: 0 };
function smoothActor(fn) {
  const keys = Object.keys(SMOOTH).filter((k) => SMOOTH[k] > 0 && typeof fn(0)[k] === 'number'), tabs = {}, pos = {}, vel = {};
  keys.forEach((k) => { tabs[k] = new Float32Array(N + 1); pos[k] = fn(0)[k]; vel[k] = 0; tabs[k][0] = pos[k]; });
  for (let i = 1; i <= N; i++) { const s = fn(i * STEP); keys.forEach((k) => { const w = SMOOTH[k], a = w * w * (s[k] - pos[k]) - 2 * w * vel[k]; vel[k] += a * STEP; pos[k] += vel[k] * STEP; tabs[k][i] = pos[k]; }); }
  return (u) => { const s = { ...fn(u) }, f = clamp(u / STEP, 0, N - 1e-6), i = Math.floor(f); keys.forEach((k) => { s[k] = tabs[k][i] + (tabs[k][i + 1] - tabs[k][i]) * (f - i); }); return s; };
}
export const ben = smoothActor(ben0), bear = smoothActor(bear0), pol = smoothActor(pol0);
const tgtGroup = (u) => { const B = ben0(u), K = bear0(u), L = pol0(u), wk = sm(0.8, 2.4, u), wl = sm(8.6, 10, u) * 0.7; const kx = K.hidden ? B.x + 2 : K.x, lx = L.hidden ? B.x + 2 : L.x; return (B.x * 1.4 + kx * wk + lx * wl) / (1.4 + wk + wl) - SX; };
const tgtBen = (u) => ben0(u).x - SX;
function table(f, w) { const t = new Float32Array(N + 1); let x = f(0), v = 0; t[0] = x; for (let i = 1; i <= N; i++) { const a = w * w * (f(i * STEP) - x) - 2 * w * v; v += a * STEP; x += v * STEP; t[i] = x; } return (u) => { const q = clamp(u / STEP, 0, N - 1e-6), i = Math.floor(q); return t[i] + (t[i + 1] - t[i]) * (q - i); }; }
const gx = table(tgtGroup, 3.0), bx = table(tgtBen, 4.0);
// shots: [start, end, mode, az0, az1, el0, el1, dist0, dist1, targetY, fov, lookAhead]
const SHOTS = [
  [0, 1.9, 'g', -0.6, -0.28, 0.05, 0.08, 7.0, 5.8, 1.0, 40, 1.0],
  [1.9, 2.95, 'b', 0.2, 0.05, 0.02, 0.0, 4.2, 3.2, 1.45, 34, 0.0],
  [2.95, 4.6, 'g', 0.6, 0.38, 0.06, 0.1, 7.8, 6.6, 0.95, 40, 0.0],
  [4.6, 7.4, 'g', -0.42, -0.08, 0.1, 0.04, 6.4, 7.4, 1.0, 40, 0.0],
  [7.4, 10.2, 'g', 0.15, 0.55, 0.05, 0.1, 6.2, 5.0, 1.15, 38, 0.0],
  [10.2, 20, 'g', 0.75, -0.55, 0.06, 0.24, 9.0, 13.5, 1.0, 44, -1.0],
];
export function cameraAt(u, r) {
  const S = SHOTS.find((s) => u >= s[0] && u < s[1]) || SHOTS[SHOTS.length - 1], t = sm5(clamp((u - S[0]) / (Math.min(S[1], 14.6) - S[0])));
  const az = lerp(S[3], S[4], t), el = lerp(S[5], S[6], t), d = lerp(S[7], S[8], t), tx = (S[2] === 'b' ? bx(u) : gx(u)) + S[11] + 0.0;
  const punch = r > TC ? Math.exp(-(r - TC) * 6) : 0, fov = S[10] - 4 * punch * (S[2] === 'g' ? 1 : 0);
  const ty = S[9] + (S[2] === 'b' ? 0.0 : 0);
  return { pos: [tx + Math.sin(az) * d * Math.cos(el), ty + Math.sin(el) * d, Math.cos(az) * d * Math.cos(el)], look: [tx, ty, 0], fov, az };
}
export { SX };
