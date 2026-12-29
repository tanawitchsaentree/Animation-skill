// Deterministic actor + camera timeline for the 12 s Amazon scene. Everything is a pure function of t (seconds).
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
export const sm5 = (u) => u * u * u * (u * (u * 6 - 15) + 10);
const L3 = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const HZ = 240, N = 12 * HZ + 2;
// integrate velocity functions into position + gait phase (distance based, signed so backing up runs the gait in reverse)
function integ(x0, z0, vfn, cyc) {
  const X = new Float32Array(N), Z = new Float32Array(N), PH = new Float32Array(N), SP = new Float32Array(N); let x = x0, z = z0, ph = 0;
  for (let i = 0; i < N; i++) { const t = i / HZ, [vx, vz, dir] = vfn(t), sp = Math.hypot(vx, vz); x += vx / HZ; z += vz / HZ; ph += (vx * dir >= 0 || dir === 0 ? 1 : -1) * sp / HZ / cyc * Math.PI * 2; X[i] = x; Z[i] = z; PH[i] = ph; SP[i] = sp; }
  return { X, Z, PH, SP };
}
const at = (a, t) => { const f = clamp(t * HZ, 0, N - 2), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };
const benV = (t) => { const f = 1.15 * (1 - sm(2.2, 2.9, t)), b = sm(6.4, 6.9, t) * (1 - sm(8.5, 9.0, t)); return [f - 0.5 * b, -0.85 * b, 1]; };
const jagV = (t) => [-1.3 * sm(8.2, 8.7, t), 0, -1];
const BEN = integ(-4.2, 0, benV, 1.35), JAG = integ(1.6, -0.1, jagV, 1.0);
export const ben = (t) => { const sp = at(BEN.SP, t), back = benV(t)[0] < -0.05;
  const expr = t < 2.0 ? 'content' : t < 3.0 ? 'stunned' : t < 4.0 ? 'scared' : t < 4.6 ? 'nervous' : t < 5.0 ? 'scared' : t < 5.4 ? 'stunned' : t < 6.0 ? 'nervous' : t < 8.7 ? 'nervous' : t < 9.5 ? 'stunned' : t < 10.6 ? 'nervous' : t < 11.2 ? 'sweet' : 'laugh';
  return { x: at(BEN.X, t), z: at(BEN.Z, t), phase: at(BEN.PH, t), amp: clamp(sp * 0.75), flip: 1, expr, look: sm(1.7, 2.1, t) * (1 - sm(11, 11.5, t)), armsUp: 0.22 * sm(3.1, 3.5, t) * (1 - sm(8.6, 9.2, t)), tilt: 0.25 * sm(3.2, 3.8, t) * (1 - sm(8.6, 9.2, t)), hipsDrop: 0.05 * sm(3.2, 3.8, t) * (1 - sm(6.3, 6.6, t)), squash: 1 + 0.03 * Math.sin(t * 7) * sm(3, 3.5, t), lean: back ? -0.25 : 0 }; };
export const jag = (t) => { const sp = at(JAG.SP, t);
  return { hidden: t < 3.0, x: at(JAG.X, t), z: at(JAG.Z, t), phase: at(JAG.PH, t) * 1.0, amp: sp < 0.1 ? 0 : clamp(0.3 + sp * 0.3, 0, 0.9), flip: -1, expr: t < 6.4 ? 'grumpy' : t < 8.2 ? 'dazed' : 'grumpy', droop: t < 3.6 ? 0.05 : 0.35 * sm(8.2, 8.8, t) + 0.1, rise: 0, sit: 0, armsOut: 0, squash: 1, bounce: 0 }; };
// camera: [start, end, fn(t,u)->{p,l,fov,roll}]
const bx = (t) => at(BEN.X, t), jx = (t) => at(JAG.X, t);
export const SHOTS = [
  [0, 3.1, (t, u) => ({ p: [bx(t) - 2.2 + 0.5 * u, 0.42, 3.1], l: [bx(t) + 0.3, 0.95, 0], fov: lerp(66, 60, u), roll: 0.0 })],
  [3.1, 4.6, (t, u) => ({ p: L3([0.0, 0.55, 3.4], [0.4, 0.6, 3.3], u), l: [1.2, 0.55, -0.1], fov: 48, roll: 0.06 })],
  [4.6, 6.0, (t, u) => ({ p: L3([-1.15, 1.4, 1.5], [-1.25, 1.45, 1.05], u), l: [-1.36, 1.45, 0], fov: 32, roll: -0.07 })],
  [6.0, 8.7, (t, u) => ({ p: L3([0.2, 0.9, 6.9], [0.4, 1.0, 6.4], u), l: [0.1, 0.9, -0.3], fov: 60, roll: lerp(0.07, -0.04, u) })],
  [8.7, 10.6, (t, u) => { const j = jx(t); return { p: [j + 1.0, 0.5, 3.9], l: [j, 0.7, 0], fov: 55, roll: 0.03 }; }],
  [10.6, 12.1, (t, u) => ({ p: L3([-3.5, 0.9, -0.9], [-3.3, 1.1, -0.8], u), l: [-2.3, 1.2, -1.6], fov: lerp(40, 36, u), roll: -0.04 })],
];
export const cameraAt = (t) => { const s = SHOTS.find((x) => t >= x[0] && t < x[1]) || SHOTS[SHOTS.length - 1]; return s[2](t, clamp((t - s[0]) / (s[1] - s[0]))); };
// transition fx: whip blur at cuts (peak at the cut), light flash at the dissolve
export const fx = (t) => { const w = (c, d) => Math.max(0, 1 - Math.abs(t - c) / d); const whip = Math.max(w(3.1, 0.2), w(8.7, 0.2)), fl = w(6.0, 0.16); return { blur: whip * 22, tx: whip * (t < 5 ? 1 : -1) * 60, sc: 1 + whip * 0.06, flash: fl * 0.7 }; };
export const SUBS = [[0.0, 1.5, 'เดินอยู่ในป่าอเมซอน'], [1.5, 3.0, 'แล้วก็เจอ... เสือจากัวร์'], [3.25, 4.6, 'ขวางอยู่กลางทาง'], [4.6, 6.0, 'คุณจะทำยังไง?'], [6.0, 8.7, 'ส่วนใหญ่ มันโจมตีตอนถูกต้อนจนมุม'], [8.9, 10.6, 'ก็แค่อย่าต้อนมัน'], [10.6, 12, 'เปิดทางให้มันไป']];
// SHOT SPEC: what each shot MUST show. [actor, [points that must be inside frame], minHeight, maxHeight] (fractions of frame height). Written BEFORE camera moves are tuned.
export const SPEC = [
  { note: 'Ben walks in, whole body + place', must: [['ben', ['feet', 'head'], 0.18, 0.8]] },
  { note: 'jaguar blocking the trail, head+shoulders readable', must: [['jag', ['head', 'feet'], 0.25, 0.8]] },
  { note: 'Ben reacts: face fills frame', must: [['ben', ['face'], 0, 1]] },
  { note: 'both: Ben retreats, jaguar ahead (why it is dangerous)', must: [['ben', ['feet', 'head'], 0.17, 0.8], ['jag', ['head', 'feet'], 0.1, 0.8]] },
  { note: 'jaguar walks past, whole animal', must: [['jag', ['head', 'tail'], 0.1, 0.9]] },
  { note: 'Ben relief, face + shoulders', must: [['ben', ['face'], 0, 1]] },
];
