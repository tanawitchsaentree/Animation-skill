// 90 s "survive a bear" film: Bella Coola hook, Parks Canada play-dead, black bear, polar bear. Deterministic: frame = f(t).
import * as THREE from 'three';
import * as P from './paint.js';
import { buildRealScene } from './realscene.js';
import { buildIceScene } from './icescene.js';
import { mk } from './rig.js';
import { buildPerson, posePerson, PERSONS } from './person.js';
import { buildBearQuad, poseBearQuad } from './bearquad.js';
import { buildProne, poseProne } from './prone.js';

const W = 1080, H = 1920, DUR = 90, HZ = 120, DT = 1 / HZ, N = DUR * HZ + 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); }, sm5 = (u) => u * u * u * (u * (u * 6 - 15) + 10), L3 = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const CUTS = [20, 24, 45.5, 60, 68, 79, 85];
const hold = (t, keys, d = 0) => { let v = d; for (const [k, x] of keys) if (t >= k) v = x; return v; };
const lin = (t, keys) => { if (t <= keys[0][0]) return keys[0].slice(1); for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i], u = b[0] === a[0] ? 1 : (t - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, j) => lerp(v, b[j + 1], u)); } return keys[keys.length - 1].slice(1); };
const spline = (keys, t) => { const n = keys.length; if (t <= keys[0][0]) return keys[0].slice(1); if (t >= keys[n - 1][0]) return keys[n - 1].slice(1); let i = 0; while (t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], pa = keys[Math.max(0, i - 1)], nb = keys[Math.min(n - 1, i + 2)], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
  return a.slice(1).map((_, j) => { const m0 = (b[j + 1] - pa[j + 1]) / (b[0] - pa[0]) * h, m1 = (nb[j + 1] - a[j + 1]) / (nb[0] - a[0]) * h; return (2 * u3 - 3 * u2 + 1) * a[j + 1] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[j + 1] + (u3 - u2) * m1; }); };

// ---------- renderer / scene
const out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#d79bb8'); scene.fog = new THREE.Fog('#efb6ae', 38, 120);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
const n0 = scene.children.length; const real = buildRealScene(scene); const forest = scene.children.slice(n0);
const ice = buildIceScene(scene); ice.set(false);
const T = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(40,30,70,.55)'); g.addColorStop(1, 'rgba(40,30,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return T(c); })();
const mkShadow = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, fog: false })); m.renderOrder = 3; m.position.y = 0.02; scene.add(m); return m; };

// ---------- actors: per-actor precomputed tables (position follower, speed, distance-based gait phase, smoothed pose params)
const KID = { ...PERSONS.ben, scale: 0.8, jacket: ['#7cc0ee', '#4a8fd0', '#2f68a8'], hatColor: '#2b9a5a', patch: false, glasses: false };
function table(cfg) {
  const { keys, ex, cuts = CUTS, kind } = cfg, X = new Float32Array(N), Z = new Float32Array(N), SP = new Float32Array(N), PH = new Float32Array(N), FL = new Float32Array(N), E = {}, W2 = { punch: 26, look: 14, armsUp: 11, hipsDrop: 14, default: 9 };
  let x = lin(0, keys)[0], z = lin(0, keys)[1], vx = 0, vz = 0, sp = 0, ph = 0, fl = 1, last = [x, z]; const pos = {}, vel = {}, k0 = ex(0), nk = Object.keys(k0).filter((k) => typeof k0[k] === 'number');
  nk.forEach((k) => { E[k] = new Float32Array(N); pos[k] = k0[k]; vel[k] = 0; });
  for (let i = 0; i < N; i++) {
    const t = i * DT, tg = lin(t, keys), cut = cuts.some((c) => t >= c && t < c + DT);
    if (cut) { x = tg[0]; z = tg[1]; vx = vz = 0; nk.forEach((k) => { pos[k] = ex(t)[k]; vel[k] = 0; }); last = [x, z]; }
    const w = 5, ax = w * w * (tg[0] - x) - 2 * w * vx, az = w * w * (tg[1] - z) - 2 * w * vz; vx += ax * DT; vz += az * DT; x += vx * DT; z += vz * DT;
    const v = Math.hypot(x - last[0], z - last[1]) / DT; last = [x, z]; const w3 = 12; sp += (v - sp) * Math.min(1, w3 * DT * 1.2);
    const sc = kind === 'p' ? (cfg.sc || 1) : 1, cyc = kind === 'p' ? clamp(1.5 + (sp - 1.5) * 0.35, 1.2, 2.5) * sc : clamp(1.15 + (sp - 1) * 0.3, 0.9, 2.6);
    ph += sp * DT / cyc * Math.PI * 2; if (Math.abs(vx) > 0.2) fl = vx > 0 ? 1 : -1;
    X[i] = x; Z[i] = z; SP[i] = sp; PH[i] = ph; FL[i] = fl;
    const e = ex(t); nk.forEach((k) => { const ww = W2[k] || W2.default, a = ww * ww * (e[k] - pos[k]) - 2 * ww * vel[k]; vel[k] += a * DT; pos[k] += vel[k] * DT; E[k][i] = pos[k]; });
  }
  return { cfg, X, Z, SP, PH, FL, E, nk };
}
const at = (a, t) => { const f = clamp(t / DT, 0, N - 2), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };
function sample(A, t) {
  const e = A.cfg.ex(t), s = { x: at(A.X, t), z: at(A.Z, t), sp: at(A.SP, t), phase: at(A.PH, t), flip: e.face || at(A.FL, t) }; A.nk.forEach((k) => (s[k] = at(A.E[k], t))); s.expr = e.expr;
  const run = clamp((s.sp - 2.2) / 2.5); s.amp = A.cfg.kind === 'p' ? clamp(s.sp * 0.62, 0, 1) * (1 + run * 0.5) * (s.sp < 0.12 ? 0 : 1) : (s.sp < 0.12 ? 0 : clamp(0.28 + s.sp * 0.26, 0, 1.25));
  if (A.cfg.kind === 'p' && s.sp > 1.2) s.lean = (s.lean || 0) + clamp((s.sp - 1) * 0.12, 0, 0.6); return s;
}
const RAN = PERSONS.ranger, GRAN = PERSONS.gran;
const ACT = {
  ben: table({ kind: 'p', sc: 0.95, keys: [[0, -9.9, 0], [4.6, -5.6, 0], [19.99, -5.6, 0], [20, -0.65, 0], [59.99, -0.65, 0], [60, -3.5, 0], [64, 0.8, 0], [67.99, 0.8, 0], [68, 0.5, 0], [90, 0.5, 0]],
    ex: (t) => ({ expr: hold(t, [[0, 'content'], [3, 'stunned'], [4.4, 'scared'], [6.5, 'nervous'], [9, 'scared'], [13, 'stunned'], [15, 'scared'], [17.5, 'nervous'], [24, 'nervous'], [27, 'stunned'], [29, 'scared'], [33.2, 'scared'], [60, 'nervous'], [64, 'angry'], [66.6, 'laugh'], [85, 'nervous']], 'content'), face: hold(t, [[0, 0], [24, 1], [64, -1], [66.6, 0], [85, 1]]),
      look: hold(t, [[0, 0], [2.8, 1], [60, -0.9], [63.8, 0.6], [85, 0.8]]), armsUp: hold(t, [[4.4, 0.3], [20, 0.1], [24, 0.14], [29, 0.3], [33.5, 0.15], [60, 0], [64, 0.7], [66.5, 0.1], [85, 0.14]]), tilt: hold(t, [[4.4, 0.4], [20, 0]]),
      hipsDrop: t > 33.5 && t < 34.5 ? 0.18 : 0, tuck: t > 33.5 && t < 34.5 ? 0.4 : 0, squash: t > 33.4 && t < 33.9 ? 1.1 : 1, punch: t > 64.8 && t < 66.4 ? (t < 65.7 ? -0.8 : 1) : 0, lean: t > 33.4 && t < 33.9 ? -0.7 : 0 }) }),
  ranger: table({ kind: 'p', sc: 1.0, keys: [[0, -9.0, -0.6], [4.6, -4.7, -0.6], [13.2, -4.7, -0.6], [15.8, -13, -0.6], [67.99, -12.5, -0.6], [68, 1.0, 0], [90, 1.0, 0]],
    ex: (t) => ({ expr: hold(t, [[0, 'gentleman'], [3.2, 'stunned'], [4.4, 'scared'], [68, 'nervous'], [71.6, 'angry'], [75.6, 'smirk']], 'content'), face: t > 68 ? 1 : 0, look: hold(t, [[0, 0], [2.8, 1]]), armsUp: hold(t, [[4.4, 0.3], [68, 0.1], [71.5, 0.75], [75.5, 0.1]]), tilt: 0, punch: t > 72 && t < 75.4 ? 0.6 * Math.sin((t - 72) * 9) : 0, hipsDrop: 0, tuck: 0, squash: 1, lean: 0 }) }),
  gran: table({ kind: 'p', sc: 0.92, keys: [[0, -10.7, 0.4], [4.6, -6.4, 0.4], [13.4, -6.4, 0.4], [16.2, -15, 0.4], [78.99, -15, 0.5], [79, 0.5, 0], [90, 0.5, 0]],
    ex: (t) => ({ expr: hold(t, [[0, 'sweet'], [3.4, 'stunned'], [4.4, 'scared'], [79, 'stunned'], [82, 'scared'], [84, 'nervous']], 'sweet'), face: t > 79 ? 1 : 0, look: hold(t, [[0, 0], [2.8, 1]]), armsUp: hold(t, [[4.4, 0.3], [79, 0.35], [83.5, 0.7]]), tilt: 0.0, hipsDrop: 0, tuck: 0, squash: 1, lean: 0, punch: 0 }) }),
  kid: table({ kind: 'p', sc: 0.8, keys: [[0, -11.4, -0.35], [4.6, -7.15, -0.35], [13.6, -7.15, -0.35], [16, -16, -0.4], [19.99, -16, -0.4], [20, 4, 0.2], [24, -9.2, 0.2], [90, -9.2, 0.2]],
    ex: (t) => ({ expr: hold(t, [[0, 'cheer'], [3.6, 'stunned'], [4.4, 'scared'], [20, 'scared']], 'cheer'), face: 0, look: hold(t, [[0, 0], [2.8, 1], [20, -0.8]]), armsUp: hold(t, [[4.4, 0.3], [20, 0.0]]), tilt: 0, hipsDrop: 0, tuck: 0, squash: 1, lean: 0, punch: 0 }) }),
  grz: table({ kind: 'b', keys: [[0, 7.2, -0.6], [4.5, 6.6, -0.6], [13, -0.8, -0.5], [19.99, -3.6, -0.5], [20, 12, 0], [23.99, -8, 0], [24, 7, 0], [27, 3.5, 0], [32.5, 3.5, 0], [33.4, 0.45, 0], [34.6, 2.4, -0.9], [45.4, 2.4, -0.9], [45.5, -6, -1.1], [48.2, -0.7, -1.1], [50, -0.7, -1.1], [51.4, 0.95, -1.1], [52, 0.95, -0.9], [58.4, 0.95, -0.9], [59.99, 4.6, -1.8], [60, -5.9, -0.3], [64, -1.6, -0.3], [65.4, -1.45, -0.3], [66, -0.4, -0.3], [66.3, -0.4, -0.3], [68, -9, -0.3], [84.99, -9, -0.3], [85, 3.2, -0.5], [87.3, 3.2, -0.5], [89, 9, -0.5], [90, 11, -0.5]],
    ex: (t) => ({ expr: hold(t, [[0, 'sneak'], [5.4, 'chase'], [6.4, 'grumpy'], [20, 'chase'], [24, 'dazed'], [29, 'grumpy'], [31.6, 'roar'], [34.6, 'grumpy'], [45.5, 'grumpy'], [52.5, 'dazed'], [56.5, 'dazed'], [60, 'sneak'], [64.8, 'chase'], [66.2, 'dazed'], [67, 'plead'], [85, 'grumpy'], [87.4, 'dazed']], 'sneak'),
      face: hold(t, [[0, -1], [19.9, 0], [24, 0], [24.01, -1], [34.6, 0], [45.5, 0], [60, 0], [85, -1], [87.4, 0]], 0),
      droop: hold(t, [[0, 0.3], [5.4, 0.1], [29, 0.2], [34.6, 0.6], [45.5, 0.8], [51, 0.8], [52.5, 0.1], [60, 0.7], [64.6, 0], [66.2, 0.4], [85, 0.1]]), rise: hold(t, [[0, 0], [32, 0.2], [33.2, 0.9], [34, 0]]), sit: 0, armsOut: 0, squash: t > 33.4 && t < 33.8 ? 1.12 : (t > 66.2 && t < 66.6 ? 1.15 : 1), bounce: 0 }) }),
  blk: table({ kind: 'b', keys: [[0, 20, 0], [67.99, 20, 0], [68, 8, 0], [72, 2.9, 0], [73.5, 2.9, 0], [74.5, 3.4, 0], [75.8, 3.4, 0], [79, 12, 0], [90, 13, 0]],
    ex: (t) => ({ expr: hold(t, [[0, 'sneak'], [68, 'sneak'], [71, 'chase'], [72.4, 'dazed'], [75.5, 'plead'], [76.6, 'chase']], 'sneak'), face: hold(t, [[0, 0], [72.4, -1], [75.8, 0]]), droop: hold(t, [[68, 0.5], [72, 0.1], [75.5, 0]]), rise: hold(t, [[68, 0], [73.2, 0.3], [74.6, 0]]), sit: 0, armsOut: 0, squash: 1, bounce: 0 }) }),
  pol: table({ kind: 'b', keys: [[0, 30, 0], [78.99, 30, 0], [79, 6.5, 0], [85, 2.0, 0], [90, 2.8, 0]], ex: (t) => ({ expr: hold(t, [[0, 'sneak'], [82, 'sneak']], 'sneak'), face: -1, droop: 0.55, rise: 0, sit: 0, armsOut: 0, squash: 1, bounce: 0 }) }),
};
// characters
const R = { ben: buildPerson(PERSONS.ben), ranger: buildPerson(RAN), gran: buildPerson(GRAN), kid: buildPerson(KID), grz: buildBearQuad('brown'), blk: buildBearQuad('black'), pol: buildBearQuad('polar') };
const prone = buildProne(PERSONS.ben); Object.values(R).forEach((r) => scene.add(r.root)); scene.add(prone.root);
const SH = Object.fromEntries([...Object.keys(R), 'prone'].map((k) => [k, mkShadow()]));
const SCALE = { ben: 0.95, ranger: 1.0, gran: 0.92, kid: 0.8, grz: 1.0, blk: 0.88, pol: 1.15 };
const VIS = { ben: (t) => t < 20 || (t >= 24 && t < 34.5) || (t >= 60 && t < 68) || t >= 85, ranger: (t) => t < 16 || (t >= 68 && t < 79), gran: (t) => t < 16.5 || (t >= 79 && t < 85), kid: (t) => t < 16.2 || (t >= 20 && t < 24), grz: (t) => !((t >= 36 && t < 45.5) || (t >= 68 && t < 85)), blk: (t) => t >= 68 && t < 79, pol: (t) => t >= 79 && t < 85 };
// props
const can = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 12), new THREE.MeshBasicMaterial({ color: '#d02a2a' })); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 10), new THREE.MeshBasicMaterial({ color: '#111' })); cap.position.y = 0.12; can.add(cap); scene.add(can);
const stick = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.7, 4, 8), new THREE.MeshBasicMaterial({ color: '#6b4a2a' })); scene.add(stick);

// ---------- camera plan
const shake = (t, a) => [Math.sin(t * 7.3) * a + Math.sin(t * 13.1) * a * 0.5, Math.sin(t * 9.1 + 1) * a + Math.sin(t * 17.3) * a * 0.4, 0];
const bearX = (t) => at(ACT.grz.X, t), blkX = (t) => at(ACT.blk.X, t), polX = (t) => at(ACT.pol.X, t);
const SHOTS = [
  [0, 4.5, (t, u) => ({ p: L3([-13.5, 0.55, 5.4], [-7.2, 1.0, 4.4], sm5(u)), l: L3([-10.3, 1.0, 0], [-5.6, 1.1, 0], sm5(u)), fov: lerp(64, 56, u) })],
  [4.5, 6, (t, u) => ({ p: L3([4.2, 0.5, 3.4], [4.8, 0.6, 2.8], u), l: [6.0, 0.95, 0], fov: 50 })],
  [6, 8.5, (t) => { const b = bearX(t); return { p: [b + 1.8, 0.4, 3.2], l: [b - 0.3, 0.9, 0], fov: 52 }; }],
  [8.5, 11, (t, u) => ({ p: L3([-3.8, 1.2, 2.6], [-4.2, 1.25, 2.1], u), l: [-5.4, 1.2, 0], fov: 42 })],
  [11, 13, (t, u) => ({ p: L3([-1.8, 1.4, 8.8], [-1.4, 2.0, 10], u), l: [-3.0, 1.0, 0], fov: 58 })],
  [13, 18.3, (t, u) => ({ p: L3([-4.0, 1.25, 2.6], [-4.5, 1.2, 2.2], u), l: [-5.7, 1.25, 0], fov: 44, sh: 0.012 })],
  [18.3, 20, (t, u) => ({ p: L3([-1.6, 0.5, 2.8], [-1.9, 0.55, 2.4], u), l: [-3.5, 0.9, 0], fov: 46, sh: 0.01 })],
  [20, 24, (t) => { const k = at(ACT.kid.X, t); return { p: [k - 0.1, 0.9, 4.4], l: [k - 1.0, 0.95, 0], fov: 56, sh: 0.01 }; }],
  [24, 29, (t, u) => ({ p: L3([0.9, 0.9, 8.6], [1.1, 0.8, 8.0], u), l: [1.3, 1.0, 0], fov: 60 })],
  [29, 31.8, (t, u) => ({ p: L3([0.2, 1.2, 2.6], [0.1, 1.25, 2.1], u), l: [-0.65, 1.2, 0], fov: 44 })],
  [31.8, 34, (t) => { const b = bearX(t); return { p: [b + 1.1, 0.3, 3.0], l: [b - 0.5, 0.8, 0], fov: 56, sh: 0.012 }; }],
  [34, 38, (t, u) => ({ p: L3([0.9, 3.0, 3.2], [0.4, 2.6, 2.6], u), l: [0.1, 0.2, 0], fov: 50 })],
  [38, 52, (t) => { const k = spline([[38, 0.9, 0.15, 1.5, 0.95, 0.15], [41.5, 0.15, 0.2, 1.9, 0.85, 0.0], [45, -0.55, 0.15, 2.3, 0.7, -0.1], [46.5, -0.55, 0.2, 2.6, 0.62, -0.1], [52, 0.0, 0.5, 9.0, 0.28, 0.0]], t); return { p: [k[0] + Math.sin(k[4]) * k[2] * Math.cos(k[3]), k[1] + Math.sin(k[3]) * k[2], Math.cos(k[4]) * k[2] * Math.cos(k[3])], l: [k[0], k[1], 0], fov: 50 }; }],
  [52, 54.5, (t, u) => ({ p: L3([2.4, 0.95, 1.4], [2.5, 0.95, 1.1], u), l: [1.55, 0.85, -0.9], fov: 42 })],
  [54.5, 56.5, (t, u) => ({ p: L3([1.3, 0.7, 0.9], [1.1, 0.5, 0.7], u), l: [0.82, 0.2, 0], fov: 42 })],
  [56.5, 58.5, (t, u) => ({ p: L3([2.6, 1.0, 1.1], [2.4, 1.0, 0.9], u), l: [1.5, 0.85, -0.9], fov: 42 })],
  [58.5, 60, (t, u) => ({ p: [3.2, 1.2, 6.5], l: L3([2.0, 0.8, 0], [3.4, 0.8, 0], u), fov: 58 })],
  [60, 64, (t, u) => ({ p: L3([-3.2, 1.0, 8.4], [-1.4, 1.0, 7.6], u), l: L3([-4.6, 0.9, 0], [-0.5, 0.9, 0], u), fov: 52 })],
  [64, 68, (t, u) => ({ p: L3([0.2, 1.0, 5.6], [0.4, 1.0, 5.0], u), l: [-0.3, 0.95, 0], fov: 54, sh: 0.012 })],
  [68, 70.5, (t) => { const b = blkX(t); return { p: [b + 0.9, 0.5, 3.4], l: [b - 0.4, 0.8, 0], fov: 54 }; }],
  [70.5, 75.5, (t, u) => ({ p: L3([2.0, 1.1, 6.0], [2.2, 1.1, 5.6], u), l: [2.0, 1.0, 0], fov: 58 })],
  [75.5, 79, (t) => { const b = blkX(t); return { p: [b - 1.0, 0.6, 3.8], l: [b + 0.5, 0.8, 0], fov: 54 }; }],
  [79, 82, (t, u) => ({ p: L3([2.8, 1.0, 8.0], [3.0, 1.0, 7.6], u), l: [2.8, 0.95, 0], fov: 60 })],
  [82, 85, (t) => { const b = polX(t); return { p: [b + 1.0, 0.8, 2.9], l: [b - 0.6, 0.8, 0], fov: 50 }; }],
  [85, 90, (t, u) => ({ p: L3([1.0, 1.0, 3.4], [1.6, 2.0, 9.5], sm5(u)), l: L3([0.6, 1.1, 0], [1.6, 1.0, 0], u), fov: lerp(50, 58, u) })],
];
const SUBS = [[0, 3, '20 พฤศจิกายน 2025 · Bella Coola, แคนาดา'], [3, 4.8, 'นักเรียนกับครูเดินบนทางเดินป่า'], [4.8, 6, 'แล้วหมีกริซลีก็โผล่มา'], [6, 8.5, 'บาดเจ็บ 11 คน'], [8.5, 11, 'โจมตีกลุ่มใหญ่ที่สุดที่มีบันทึก'], [11, 13, 'ถ้าคุณอยู่ตรงนั้น คุณจะทำอะไร'], [13, 15.5, 'คนส่วนใหญ่จะวิ่ง'], [15.5, 18.5, 'คนที่วิ่ง โดนโจมตีมากกว่า'], [18.5, 20, 'คนที่ยืนนิ่ง'], [20, 22.5, 'Parks Canada: ห้ามวิ่ง'], [22.5, 25, 'การวิ่งอาจกระตุ้นให้หมีไล่'], [25, 29, 'ยืนนิ่ง มือจับสเปรย์หมี'], [29, 32.5, 'แต่ถ้าหมีพุ่งชนจริง'], [32.5, 36, 'Parks Canada: แกล้งตาย'], [36, 38, '(เมื่อหมีป้องกันตัว)'], [38, 41.5, 'นอนคว่ำ ขากางออก'], [41.5, 45, 'มือไขว้ปิดท้ายทอย'], [45, 48.5, 'ไม่ทิ้งเป้ มันช่วยกันหลัง'], [48.5, 52, 'ปกป้องหน้า คอ และท้ายทอย'], [52, 56, 'แล้วนิ่งไว้'], [56, 60, 'จนแน่ใจว่าหมีไปแล้ว'], [60, 62.5, 'แต่ถ้าหมียังไม่หยุด'], [62.5, 65.5, 'มันอาจเปลี่ยนจากป้องกันตัวเป็นล่า'], [65.5, 68, 'ห้ามแกล้งตาย สู้กลับ ตะโกน ใช้หิน'], [68, 71.5, 'ในแคนาดามีทั้งกริซลีและหมีดำ'], [71.5, 75, 'กฎ Parks Canada ใช้กับทั้งคู่: ห้ามวิ่ง'], [75, 79, 'กับหมีดำ การสู้กลับมีโอกาสสำเร็จกว่า'], [79, 82.5, 'หมีขั้วโลกล่าคนเป็นอาหาร'], [82.5, 85, 'โดยเฉพาะตัวผู้ที่อดอยาก'], [85, 86.2, 'จำสามข้อ'], [86.2, 87.4, 'ไม่วิ่ง'], [87.4, 88.8, 'แกล้งตาย มือปิดท้ายทอย'], [88.8, 90, 'ถ้ายังโดน สู้กลับ']];

// ---------- frame
const CAM = { x: 0, z: 0 };
const yawTo = (x, z) => Math.atan2(CAM.x - x, CAM.z - z) * 0.85;
function placePerson(k, t) {
  const r = R[k], A = ACT[k], vis = VIS[k](t); r.root.visible = vis; SH[k].visible = vis; if (!vis) return null; const s = sample(A, t), sc = SCALE[k];
  r.root.position.set(s.x, 0, s.z); r.root.rotation.y = yawTo(s.x, s.z); r.root.scale.set(sc * s.flip, sc, sc); posePerson(r, s); r.head.rotation.y = (s.look || 0) * 0.55; r.head.position.x = (s.look || 0) * 0.035;
  SH[k].position.set(s.x, 0.02, s.z); SH[k].scale.set(1.5 * sc, 1, 0.9 * sc); return s;
}
function placeBear(k, t) {
  const r = R[k], A = ACT[k], vis = VIS[k](t); r.root.visible = vis; SH[k].visible = vis; if (!vis) return null; const s = sample(A, t), sc = SCALE[k];
  r.root.position.set(s.x, 0, s.z); r.root.rotation.y = yawTo(s.x, s.z); r.root.scale.set(sc * s.flip, sc, sc); poseBearQuad(r, s);
  SH[k].position.set(s.x, 0.02, s.z); SH[k].scale.set(2.4 * sc, 1, 1.4 * sc); return s;
}
function frame(t0) {
  const t = clamp(t0, 0, DUR - 0.001), tt = t >= 33.4 && t < 33.52 ? 33.4 : t;            // hit-stop
  const isIce = t >= 79 && t < 85; forest.forEach((n) => (n.visible = !isIce)); ice.set(isIce); scene.background.set(isIce ? '#dfe8f4' : '#d79bb8'); scene.fog = isIce ? null : new THREE.Fog('#efb6ae', 38, 120);
  real.update(tt, 0); ice.update(tt, 2);
  const sh = SHOTS.find((s) => tt >= s[0] && tt < s[1]) || SHOTS[SHOTS.length - 1], u = clamp((tt - sh[0]) / (sh[1] - sh[0])), c = sh[2](tt, u), nz = shake(tt, c.sh || 0);
  camera.position.set(c.p[0] + nz[0], c.p[1] + nz[1], c.p[2]); camera.lookAt(c.l[0] + nz[0] * 0.5, c.l[1] + nz[1] * 0.5, c.l[2]); camera.fov = c.fov; camera.updateProjectionMatrix(); CAM.x = c.p[0]; CAM.z = c.p[2];
  const bs = placePerson('ben', tt); placePerson('ranger', tt); placePerson('gran', tt); placePerson('kid', tt); placeBear('grz', tt); placeBear('blk', tt); placeBear('pol', tt);
  // prone puppet replaces standing Ben at 34.5
  const pv = tt >= 34.5 && tt < 60; prone.root.visible = pv; SH.prone.visible = pv;
  if (pv) { const τ = tt - 34.5, fall = clamp(τ / 0.38), pitch = (1 - fall * fall) * 1.45, arms = sm(0.55, 1.4, τ), legs = sm(0.9, 1.7, τ), br = tt > 37 ? Math.sin((tt - 37) * 1.9) : 0;
    prone.root.position.set(0.45, 0, 0); poseProne(prone, { pitch, arms, legs, breath: br * clamp((tt - 36.5) / 1)}); SH.prone.position.set(-0.1, 0.02, 0); SH.prone.scale.set(2.6, 1, 1.2); }
  // props
  const showCan = bs && ((tt >= 24 && tt < 34) || tt >= 85); can.visible = !!showCan; if (showCan) { const p = new THREE.Vector3(); R.ben.arms[0].hand.getWorldPosition(p); can.position.set(p.x + 0.0, p.y + 0.09, p.z + 0.05); can.rotation.set(0, 0, -0.5 * ACT.ben.cfg.ex(tt).face); }
  const stickOn = (bs && tt >= 64 && tt < 68) || (tt >= 71.5 && tt < 75.6); stick.visible = stickOn; if (stickOn) { const rg = tt >= 71; const rr2 = rg ? R.ranger : R.ben, p = new THREE.Vector3(); rr2.arms[0].hand.getWorldPosition(p); const sg = rg ? 1 : -1, pu = rg ? 0.6 * Math.sin((tt - 72) * 9) : (tt > 65.7 ? 1 : 0), ang = 0.25 + pu * 0.9; stick.position.set(p.x - Math.sin(ang) * 0.35 * sg, p.y + Math.cos(ang) * 0.35, p.z + 0.06); stick.rotation.set(0, 0, ang * sg); }
}
// ---------- overlay: vignette, grain, flash, fade, subtitle
const rr = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
function overlay(t) {
  const c = octx; const g = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.85); g.addColorStop(0, 'rgba(20,10,50,0)'); g.addColorStop(1, 'rgba(20,10,50,.3)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const q = rr(Math.floor(t * 12) + 3); for (let k = 0; k < 700; k++) { c.fillStyle = q() > 0.5 ? 'rgba(255,245,230,.06)' : 'rgba(30,20,60,.06)'; c.fillRect(q() * W, q() * H, 2 + q() * 3, 2 + q() * 3); }
  if (t >= 33.4 && t < 33.5) { c.fillStyle = `rgba(255,255,255,${0.55 * (1 - (t - 33.4) / 0.1)})`; c.fillRect(0, 0, W, H); }
  const s = SUBS.find((x) => t >= x[0] && t < x[1]);
  if (s) { c.font = '800 74px "Thonburi","Sukhumvit Set","Noto Sans Thai","Helvetica Neue",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = 'rgba(15,10,25,.95)'; const MAXW = W * 0.84; let lines = [s[2]];
    if (c.measureText(s[2]).width > MAXW) { const sp = s[2].split(' '); if (sp.length > 1) { let best = 1, bd = 1e9; for (let i = 1; i < sp.length; i++) { const d = Math.abs(c.measureText(sp.slice(0, i).join(' ')).width - c.measureText(sp.slice(i).join(' ')).width); if (d < bd) { bd = d; best = i; } } lines = [sp.slice(0, best).join(' '), sp.slice(best).join(' ')]; } else { const m = Math.ceil(s[2].length / 2); lines = [s[2].slice(0, m), s[2].slice(m)]; } }
    lines.forEach((ln, i) => { const y = H * 0.70 + i * 92; c.strokeText(ln, W / 2, y); c.fillStyle = '#fff'; c.fillText(ln, W / 2, y); }); }
  c.font = '600 22px "Thonburi","Helvetica Neue",sans-serif'; c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,.7)'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 5; c.strokeText('ภาพจำลอง', W - 30, 150); c.fillText('ภาพจำลอง', W - 30, 150);
  if (t > DUR - 0.8) { c.fillStyle = `rgba(15,8,30,${Math.min(1, (t - (DUR - 0.8)) / 0.7)})`; c.fillRect(0, 0, W, H); }
}
window.renderFrame = (t) => { frame(t); renderer.render(scene, camera); octx.globalAlpha = 1; octx.drawImage(gl, 0, 0); overlay(t); };
window.DURATION = DUR; window.READY = true;
