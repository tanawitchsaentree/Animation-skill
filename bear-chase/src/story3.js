// "Play dead" v3. Pure functions of narration time t. Hard cuts between shots; each shot is HOLD (static + micro drift) or MOVE (A->B).
import { groundH, trailX, clamp } from './world2.js';
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeIn = (t) => t * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
let TL = null; export const setTiming = (j) => { TL = j; };
export const S = (n) => TL.lines[n - 1].start, E = (n) => TL.lines[n - 1].end;
export const duration = () => TL.total + 2.2;

export const ZC = 60, ZP = 100;                         // cutaway stage (grizzly / black / polar demos)
const inW = (t, n) => t >= S(n) && t < S(n + 1);
const tR = () => S(7) + 0.05, T_DIVE = () => S(8) + 0.6, T_LAND = () => T_DIVE() + 0.4, T_FLOP = () => S(12) + 1.6;
export const T = { roar: tR, dive: T_DIVE, land: T_LAND, flop: T_FLOP };

// -------- Ben --------
const benZ = (t) => (t < S(6) ? 6 + 0.9 * t : Math.min(22.8 + 0.95 * (t - S(6)), 22.8 + 0.95 * (tR() - S(6))));
const lyingPose = (s, t, t0) => { const j = seg(t, t0, t0 + 0.35), bounce = Math.exp(-j * 5) * Math.sin(j * 18) * 0.06; s.lying = 1; s.spin = -Math.PI / 2 + bounce; s.hipsDrop = 0.7; s.slide = 1; s.armsUp = 1.0; s.expr = 'dread'; s.amp = 0; return s; };
export function ben(t) {
  const blank = (x, z) => ({ x, z, hop: 0, phase: 0, amp: 0, expr: 'happy', tilt: 0, lean: 0, squash: 1, spin: 0, jar: false, tuck: 0, hipsDrop: 0, armsUp: 0, throwArm: 0, slide: 0, shake: 0, bang: 0, lying: 0 });
  const idle = (s) => { s.squash *= 1 + 0.014 * Math.sin(t * 4.3); s.tilt += 0.025 * Math.sin(t * 2.1 + 1); return s; };
  // cutaways
  if (inW(t, 3)) { const s = lyingPose(blank(trailX(ZC) - 0.4, ZC), t, S(3) - 1); s.squash = 1 + 0.018 * Math.sin(t * 5); s.shake = 0.004; return s; }
  if (inW(t, 4)) {
    const s = blank(trailX(ZC), ZC), imp = S(4) + 1.35; s.expr = t < imp ? 'scream' : 'happy'; s.shake = t < imp ? 0.012 : 0; s.phase = 0; s.squash = 1 + 0.02 * Math.sin(t * 20);
    if (t > imp - 0.3 && t < imp + 0.5) { s.throwArm = Math.sin(clamp((t - (imp - 0.3)) / 0.8) * Math.PI) * 1.1; s.lean = 0.5 * Math.sin(clamp((t - (imp - 0.3)) / 0.8) * Math.PI); }
    if (t > imp + 0.5) { s.armsUp = 0.6 + 0.4 * Math.abs(Math.sin(t * 9)); s.hop = 0.1 * Math.abs(Math.sin(t * 9)); }
    return s;
  }
  if (inW(t, 5)) { const s = blank(trailX(ZP) - 1.1, ZP); s.expr = 'shock'; s.shake = 0.02; s.tilt = 0.3 * Math.sin(t * 13); s.armsUp = 0.7; s.squash = 1 + 0.03 * Math.sin(t * 24); return s; }
  const z = benZ(t), x = trailX(z), s = blank(x, z);
  if (t < tR()) {
    s.phase = 2 * Math.PI * 1.0 * t; s.amp = 0.6; s.hop = 0.03 * Math.abs(Math.sin(s.phase)); s.expr = 'happy';
    if (t < S(2)) {                                                   // hook: hums along, then senses something
      s.tilt = 0.06 * Math.sin(t * 6); s.armsUp = 0.25 + 0.15 * Math.sin(t * 6);
      if (t > 1.7 && t < 2.5) { s.expr = 'look'; s.amp = 0.15; s.tilt = -0.2 * Math.sin(clamp((t - 1.7) / 0.8) * Math.PI); }
      if (t > 2.5) { s.expr = 'happy'; s.armsUp = 0.4; }
    } else if (t < S(3)) {                                            // shrug: "depends on what bear?"
      const q = t - S(2); s.expr = q < 1.8 ? 'look' : 'happy'; s.amp = 0.35; s.armsUp = 0.5 + 0.5 * Math.max(0, Math.sin(q * 3.2)); s.squash = 1 + 0.04 * Math.max(0, Math.sin(q * 3.2)); s.tilt = 0.12 * Math.sin(q * 2);
    } else {                                                          // strutting proud
      s.armsUp = 0.35 + 0.3 * Math.abs(Math.sin(t * 4)); s.tilt = 0.1 * Math.sin(t * 3); s.squash = 1.03 + 0.03 * Math.sin(t * 8); s.amp = 0.75;
      if (t > S(6) + 3.3) { s.expr = 'happy'; s.amp = 0.25; s.squash = 1.05; s.tilt = 0.12; }
    }
    return idle(s);
  }
  s.phase = 0; const k = t - tR();
  if (t < T_DIVE() - 0.6 + 0.0) {                                     // lightning startle then frozen
    const j = seg(t, tR(), tR() + 0.22); s.hop = 0.3 * Math.sin(j * Math.PI); s.expr = 'shock'; s.armsUp = 0.9 * Math.sin(j * Math.PI) + 0.4; s.squash = 1 + 0.12 * Math.sin(j * Math.PI);
    s.bang = k > 0.3 ? Math.min(1, (k - 0.3) * 5) : 0; s.shake = 0.012; return s;
  }
  if (t < T_DIVE()) { const j = ease(seg(t, T_DIVE() - 0.6, T_DIVE())); s.expr = 'scream'; s.hipsDrop = 0.2 * j; s.squash = 1 - 0.14 * j; s.armsUp = 0.2; s.tilt = -0.15 * j; s.shake = 0.01 * (1 - j); return s; }
  if (t < T_LAND()) { const j = seg(t, T_DIVE(), T_LAND()); s.spin = -Math.PI / 2 * easeIn(j); s.hipsDrop = 0.7 * easeIn(j); s.hop = 0.4 * Math.sin(j * Math.PI * 0.8) * (1 - j); s.expr = 'scream'; s.armsUp = 1; s.slide = j; return s; }
  lyingPose(s, t, T_LAND());
  s.squash = 1 + 0.018 * Math.sin(t * 5);                              // breathing while "dead"
  if (t > S(9)) s.shake = 0.004 + 0.003 * Math.sin(t * 40);
  const p0 = S(10) + 0.3; if (t > p0 && t < p0 + 1.6) { const q = t - p0; s.spin += 0.1 * Math.sin(q * 6.5) * Math.exp(-(q % 0.53) * 4); }
  const c0 = S(10) + 2.0; if (t > c0 && t < S(11) - 0.1) s.squash = 1 - 0.1 * Math.abs(Math.sin((t - c0) * 2.4 * Math.PI));
  if (t > S(11) + 1.6 && t < S(11) + 1.75) s.expr = 'scream';
  if (t > S(12) + 1.9) s.expr = 'relief';
  return s;
}

// -------- grizzly (main bear) --------
export function bear(t) {
  const b = { x: 0, z: 0, phase: 0, amp: 0, expr: 'sneak', rise: 0, sit: 0, spin: 0, squash: 1, jar: false, droop: 0, armsOut: 0, bounce: 0, scale: 1.15, shake: 0, hidden: false };
  const breathe = () => { b.squash *= 1 + 0.02 * Math.sin(t * 2.9 + 1); };
  if (inW(t, 4) || inW(t, 5)) { b.hidden = true; b.x = 0; b.z = 0; return b; }
  if (inW(t, 3)) {                                                    // demo: rears, roars, sniffs the "dead" camper, loses interest
    const q = t - S(3), sx = trailX(ZC); b.x = sx + 1.8; b.z = ZC - 0.5; b.scale = 1.2;
    if (q < 0.15) { b.expr = 'sneak'; b.droop = 0.8; } else if (q < 1.7) { b.rise = easeOut(clamp((q - 0.15) / 0.4)) * 0.85; b.expr = 'roar'; b.shake = 0.03 * Math.exp(-(q - 0.15) * 2); b.armsOut = 0.25; }
    else { b.rise = 0.85 * (1 - ease(clamp((q - 1.7) / 0.5))); b.expr = q < 2.6 ? 'chase' : 'grumpy'; b.droop = 0.9 + 0.2 * Math.sin(t * 8); if (q > 3.3) { b.sit = 0.7 * ease(clamp((q - 3.3) / 0.6)); b.expr = 'dazed'; } }
    breathe(); return b;
  }
  const bz = benZ(Math.min(t, tR())), bx = trailX(bz);
  if (t < tR()) {                                                     // stalking Ben, 2.5 m behind
    b.z = bz - 2.5; b.x = trailX(b.z) + 0.55 + 0.1 * Math.sin(t * 1.3); b.phase = 2 * Math.PI * 1.0 * t; b.amp = 0.55; b.droop = 0.7; b.expr = 'sneak';
    if (t > 1.7 && t < 2.5) { b.amp = 0; b.phase = 1.6; b.droop = 0.2; b.expr = 'grumpy'; b.squash = 1 - 0.04; b.armsOut = -0.15; }   // freezes mid-step when Ben looks round
    if (t > S(6) + 1.0 && t < S(7)) { b.droop = 0.4; b.amp = 0.7; }
    breathe(); return b;
  }
  const lx = trailX(bz), k = t - tR(); b.z = bz - 2.5; b.x = lx + 0.55;
  if (t < T_DIVE() + 0.9) { b.rise = easeOut(clamp(k / 0.35)) * 0.85; b.expr = 'roar'; b.armsOut = 0.25; b.shake = 0.05 * Math.exp(-k * 1.2) + 0.012; b.z = bz - 1.9; b.x = lx + 0.7; breathe(); return b; }
  const tl = T_DIVE() + 0.9, a = seg(t, tl, S(9) + 1.1), zA = lerp(bz - 1.9, bz - 0.25, ease(a)), xA = lerp(lx + 0.7, lx + 2.0, ease(a));
  b.z = zA; b.x = xA; b.rise = 0.85 * (1 - ease(seg(t, tl, tl + 0.6)));
  b.phase = 2 * Math.PI * 1.1 * t; b.amp = a < 1 && t > tl + 0.5 ? 0.5 : 0; b.expr = 'sneak'; b.droop = 1.0 + 0.4 * Math.sin(t * 10) * (t > S(9) + 0.9 ? 1 : 0);
  if (t > S(9) + 2.0) { b.expr = 'grumpy'; b.droop = 0.6; }
  const P = S(10) + 0.3; if (t > P && t < P + 1.6) { b.expr = 'chase'; b.droop = 0.4; b.phase = 0; b.amp = 0; b.armsOut = 0.9 * Math.max(0, Math.sin((t - P) * 6.5)); }
  const C = S(10) + 2.0; if (t >= C && t < S(11) - 0.1) { b.expr = 'plead'; b.rise = 0.35; b.bounce = 0.1 * Math.abs(Math.sin((t - C) * 2.4 * Math.PI)); b.armsOut = 0.5 + 0.5 * Math.abs(Math.sin((t - C) * 2.4 * Math.PI)); }
  if (t >= S(11) - 0.1 && t < S(12)) { b.expr = 'sneak'; b.droop = 0.3; b.rise = 0; b.shake = 0.004; }
  if (t >= S(12)) {
    const q = seg(t, T_FLOP(), T_FLOP() + 0.7); b.expr = t < T_FLOP() ? 'grumpy' : 'dazed'; b.droop = 0.5; b.sit = 0.8 * ease(clamp((t - S(12)) / 1.2));
    b.spin = Math.PI * easeIn(q); b.bounce = 0.8 * easeIn(q); b.x = lx + 2.0 + 0.45 * ease(q);
    if (q >= 1) b.squash = 1 + 0.02 * Math.sin(t * 4);
  }
  breathe(); return b;
}

// -------- black bear + polar bear (cutaways) --------
export function blk(t) {
  const b = { x: 0, z: 0, phase: 0, amp: 0, expr: 'chase', rise: 0, sit: 0, spin: 0, squash: 1, droop: 0, armsOut: 0, bounce: 0, scale: 0.9, shake: 0, hidden: !inW(t, 4), stars: 0 };
  if (b.hidden) return b; const q = t - S(4), imp = 1.35, sx = trailX(ZC);
  if (q < imp) { const a = easeIn(clamp(q / imp)); b.z = lerp(ZC - 11, ZC - 1.5, a * 0.6 + 0.4 * (q / imp)); b.x = sx + 0.9; b.phase = 2 * Math.PI * 2.4 * q; b.amp = 1.0; b.expr = 'chase'; }
  else { const r = q - imp, rec = Math.exp(-r * 5); b.z = ZC - 1.5 - 0.9 * (1 - rec) + 0.0; b.x = sx + 0.9; b.expr = 'dazed'; b.shake = 0.05 * rec; b.squash = 1 - 0.1 * rec; b.droop = 0.5; b.sit = 0.6 * ease(clamp(r / 0.4)); b.stars = r > 0.3 ? 1 : 0; b.armsOut = 0.0; }
  return b;
}
export function pol(t) {
  const b = { x: 0, z: 0, phase: 0, amp: 0, expr: 'sneak', rise: 0, sit: 0, spin: 0, squash: 1, droop: 0.7, armsOut: 0, bounce: 0, scale: 1.45, shake: 0, hidden: !inW(t, 5) };
  if (b.hidden) return b; const q = t - S(5), sx = trailX(ZP);
  b.z = lerp(ZP - 13, ZP - 2.6, ease(clamp(q / 3.2))); b.x = sx + 0.3; b.phase = 2 * Math.PI * 0.9 * q; b.amp = q < 3.2 ? 0.4 : 0;
  if (q > 2.6) { b.expr = 'grumpy'; b.droop = 1.0 + 0.3 * Math.sin(t * 7); }
  b.squash = 1 + 0.02 * Math.sin(t * 2.8); return b;
}

export function fly(t) {
  const t0 = S(11) - 0.1; if (t < t0 || t > S(12) + 0.5) return null;
  const bn = ben(t), hx = bn.x + 1.0, hy = 0.42, hz = bn.z + 0.2, q = t - t0, land = 1.9;
  if (q < land) { const r = 0.7 * (1 - q / land) + 0.1; return { x: hx + Math.cos(q * 11) * r, y: hy + 0.2 + Math.sin(q * 7) * 0.15 * (1 - q / land), z: hz + Math.sin(q * 11) * r * 0.6 }; }
  return { x: hx + 0.02, y: hy + 0.1 + Math.sin(t * 50) * 0.008, z: hz + 0.05 };
}

// -------- shots --------
const sh = (t0, t1, s, A, B = null, o = {}) => ({ t0, t1, s, A, B: B || A, move: !!B, ...o });
let SHOTS = null;
const camP = (off, lk, fov) => ({ off, lk, fov });
export function buildShots() {
  const s = S; const c = camP;
  SHOTS = [
    sh(0, s(1) + 1.6, 'ben', c([0.5, 1.3, 4.8], [0, 1.1, -1.5], 38), c([0.3, 1.25, 3.7], [0, 1.1, -1.5], 36)),
    sh(s(1) + 1.6, s(2) - 0.35, 'ben', c([0.2, 1.45, 2.7], [0, 1.5, 0], 30)),
    sh(s(2) - 0.35, s(2) + 1.6, 'ben', c([-0.9, 1.0, 4.2], [0, 1.1, 0], 36)),
    sh(s(2) + 1.6, s(3), 'pair', c([2.2, 1.0, 5.8], [0, 1.0, 0], 38), c([1.6, 1.0, 5.0], [0, 1.0, 0], 36)),
    sh(s(3), s(3) + 1.7, 'bear', c([0.3, 0.6, 5.8], [0, 1.2, 0], 40), c([0.1, 0.7, 4.8], [0, 1.2, 0], 40)),
    sh(s(3) + 1.7, s(4), 'pair', c([1.2, 0.7, 5.2], [0, 0.6, 0], 40)),
    sh(s(4), s(4) + 1.1, 'ben', c([0.8, 1.2, 5.2], [0, 1.0, -3], 38), c([0.5, 1.1, 4.2], [0, 1.0, -3], 38)),
    sh(s(4) + 1.1, s(4) + 1.9, 'blk', c([1.4, 1.0, 5.2], [0, 1.0, 0], 40)),
    sh(s(4) + 1.9, s(5), 'blk1', c([1.8, 0.9, 4.2], [0, 0.9, 0], 34)),
    sh(s(5), s(5) + 1.8, 'pol', c([1.5, 1.0, 9.5], [0, 1.0, 0], 40), c([0.6, 1.0, 8.0], [0, 1.0, 0], 40)),
    sh(s(5) + 1.8, s(6), 'pol', c([0.9, 1.0, 7.4], [0, 1.6, 0], 34), c([0.7, 1.1, 6.4], [0, 1.6, 0], 34)),
    sh(s(6), s(6) + 1.7, 'ben', c([2.6, 1.3, 7.0], [1.3, 1.3, 0], 40), c([1.4, 1.3, 6.0], [0.6, 1.3, 0], 40)),
    sh(s(6) + 1.7, s(6) + 3.3, 'pair', c([-1.6, 1.1, 5.4], [0, 1.0, 0], 38)),
    sh(s(6) + 3.3, s(7), 'ben', c([0.2, 1.45, 2.6], [0, 1.5, 0], 30)),
    sh(s(7), s(7) + 1.05, 'pair', c([0, 1.3, 7.0], [0, 1.3, 0], 38), c([0, 1.3, 6.0], [0, 1.4, 0], 36)),
    sh(s(7) + 1.05, s(8), 'ben', c([0, 1.6, 2.5], [0, 1.7, 0], 28)),
    sh(s(8), s(8) + 0.6, 'ben', c([0.1, 1.3, 2.8], [0, 1.3, 0], 30)),
    sh(s(8) + 0.6, s(8) + 1.6, 'ben', c([2.0, 0.35, 6.0], [0.2, 0.4, 0], 40)),
    sh(s(8) + 1.6, s(9), 'pair', c([1.0, 0.5, 5.4], [0, 0.7, 0], 40), c([-1.5, 0.5, 5.0], [0, 0.7, 0], 40)),
    sh(s(9), s(9) + 1.0, 'pair', c([2.2, 0.5, 6.0], [0, 0.7, 0], 38), c([1.6, 0.5, 4.6], [0, 0.7, 0], 38)),
    sh(s(9) + 1.0, s(9) + 1.9, 'bear', c([0.4, 0.8, 3.0], [0, 0.8, 0], 28)),
    sh(s(9) + 1.9, s(10), 'ben', c([0.2, 0.5, 2.3], [0.9, 0.35, 0], 26)),
    sh(s(10), s(10) + 1.4, 'pair', c([1.9, 0.9, 6.0], [0, 0.6, 0], 40)),
    sh(s(10) + 1.4, s(10) + 2.1, 'ben', c([0.2, 0.5, 2.3], [0.9, 0.35, 0], 26)),
    sh(s(10) + 2.1, s(10) + 3.0, 'pair', c([2.4, 0.8, 6.2], [0, 0.6, 0], 40)),
    sh(s(10) + 3.0, s(11), 'bear', c([0.3, 1.0, 3.0], [0, 1.1, 0], 30)),
    sh(s(11), s(11) + 1.3, 'ben', c([0.2, 0.55, 2.0], [0.62, 0.4, 0], 24), c([0.2, 0.5, 1.7], [0.62, 0.4, 0], 18)),
    sh(s(11) + 1.3, s(12), 'ben', c([0.2, 0.55, 2.0], [0.62, 0.4, 0], 20)),
    sh(s(12), s(12) + 1.2, 'bear', c([0.3, 1.0, 3.2], [0, 1.0, 0], 32)),
    sh(s(12) + 1.2, s(12) + 2.5, 'pair', c([2.0, 0.8, 6.0], [0, 0.5, 0], 40)),
    sh(s(12) + 2.5, s(13), 'pair', c([2.0, 0.8, 6.0], [0, 0.5, 0], 40), c([0.4, 1.3, 9.5], [0, 0.5, 0], 42)),
    sh(s(13), s(13) + 1.4, 'pair', c([0.4, 1.3, 9.5], [0, 0.5, 0], 42)),
    sh(s(13) + 1.4, 999, 'pair', c([0.4, 1.3, 9.5], [0, 0.5, 0], 42), c([0.3, 1.0, 7.6], [0, 0.5, 0], 40), { dur: 3 }),
  ];
}
const subj = (name, t) => {
  const B = ben(t), R = bear(t), K = blk(t), P = pol(t), m = (a, b) => [(a.x + b.x) / 2, (a.z + b.z) / 2];
  switch (name) { case 'ben': return [B.x, B.z]; case 'bear': return [R.x, R.z]; case 'blk': return m(B, K); case 'blk1': return [K.x, K.z]; case 'pol': return [P.x, P.z]; default: return m(B, R); }
};
export function cameraAt(t) {
  if (!SHOTS) buildShots();
  let sI = SHOTS.length - 1; for (let i = 0; i < SHOTS.length; i++) if (t < SHOTS[i].t1) { sI = i; break; }
  const S1 = SHOTS[sI], t1 = S1.dur ? S1.t0 + S1.dur : S1.t1, k = S1.move ? ease(seg(t, S1.t0, Math.min(S1.t1, t1))) : 0;
  const [ax, az] = subj(S1.s, t), A = S1.A, B = S1.B, L = (a, b) => a.map((v, j) => lerp(v, b[j], k));
  const off = L(A.off, B.off).map((v, j) => (j === 0 ? v * 0.3 : v)), lk = L(A.lk, B.lk), fov = lerp(A.fov, B.fov, k);
  const age = t - S1.t0, shake = 0.045 * Math.exp(-(t - tR()) * 4) * (t > tR() ? 1 : 0) + 0.05 * Math.exp(-(t - T_LAND()) * 6) * (t > T_LAND() ? 1 : 0) + 0.025 * Math.exp(-(t - T_FLOP() - 0.35) * 6) * (t > T_FLOP() + 0.35 ? 1 : 0);
  const dr = S1.move ? 0.0 : 0.05;    // HOLD shots get a slow breathing drift so they never look frozen
  const pos = [ax + off[0] + dr * Math.sin(t * 0.9) + shake * Math.sin(t * 77), off[1] + dr * 0.5 * Math.sin(t * 1.3) + shake * Math.sin(t * 91), az + off[2] - dr * age * 0.15];
  pos[1] += groundH(pos[0], pos[2]);
  const look = [ax + lk[0], lk[1] + groundH(ax + lk[0], az + lk[2]), az + lk[2]];
  return { pos, look, fov, subj: S1.s, shot: sI, cut: t - S1.t0 };
}
export function flashAt(t) {
  const p = (c, w) => Math.max(0, 1 - Math.abs(t - c) / w), r = tR();
  return { flash: Math.min(1, 1.2 * p(r + 0.03, 0.05) + 0.7 * p(r + 0.13, 0.04) + p(r + 0.24, 0.16) + 0.5 * p(r + 0.5, 0.2)), sun: ease(seg(t, S(12) + 1.8, S(13) + 0.8)), cold: inW(t, 5) ? 1 : 0 };
}
