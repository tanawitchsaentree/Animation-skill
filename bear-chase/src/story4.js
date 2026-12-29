// Side-scroller test (15 s). Characters travel left/right on z = 0; the camera tracks them from z = +10. Pure functions of time.
import { SIDE_X, clamp } from './world2.js';
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeIn = (t) => t * t;
export const seg = (u, a, b) => clamp((u - a) / (b - a));
const X0 = SIDE_X - 0.15;                                     // where Ben stands his ground
export const TC = 3.2, FREEZE = 0.14, SLOW_LEN = 0.7, SLOW_F = 0.4, U_END = 14;
// real time r -> story time u (hit-stop at the punch, then slow motion)
export const realToStory = (r) => (r < TC ? r : r < TC + FREEZE ? TC : r < TC + FREEZE + SLOW_LEN / SLOW_F ? TC + (r - TC - FREEZE) * SLOW_F : TC + SLOW_LEN + (r - TC - FREEZE - SLOW_LEN / SLOW_F));
export const duration = () => U_END + FREEZE + SLOW_LEN / SLOW_F - SLOW_LEN;
const phaseTable = (freq, end = 16, step = 1 / 480) => { const n = Math.ceil(end / step), tab = new Float32Array(n + 1); let ph = 0; for (let i = 1; i <= n; i++) { ph += 2 * Math.PI * freq((i - 0.5) * step) * step; tab[i] = ph; } return (u) => { const f = clamp(u / step, 0, n - 1e-6), i = Math.floor(f); return tab[i] + (tab[i + 1] - tab[i]) * (f - i); }; };
const T_RUN = 10.3;
const benFreq = (u) => (u < 1.9 ? 0.85 : u >= T_RUN ? Math.min(2.4, 1.0 + (u - T_RUN) * 3.0) : 0);
const brFreq = (u) => (u >= 1.2 && u < TC ? 2.4 : u >= 7.6 && u < 9 ? 0.0 : u >= 10.2 ? 2.4 : 0);
const plFreq = (u) => (u >= 8.6 ? (u < 10.3 ? 0.8 : 1.5) : 0);
const benPh = phaseTable(benFreq), brPh = phaseTable(brFreq), plPh = phaseTable(plFreq);

// ---------------- Ben ----------------
export function ben(u) {
  const s = { x: X0, z: 0, flip: 1, hop: 0, phase: benPh(u), amp: 0, expr: 'happy', tilt: 0, lean: 0, squash: 1, spin: 0, jar: false, tuck: 0, hipsDrop: 0, armsUp: 0, throwArm: 0, slide: 0, shake: 0, bang: 0, punch: 0 };
  if (u < 1.9) { s.x = X0 - 1.9 * 1.5 + 1.5 * u; s.amp = 0.6; s.hop = 0.03 * Math.abs(Math.sin(s.phase)); s.armsUp = 0.3 + 0.15 * Math.sin(u * 6); s.tilt = 0.06 * Math.sin(u * 6); if (u > 1.45) { s.expr = 'look'; s.amp = 0.2; s.tilt = -0.18; } }
  else if (u < 2.35) { const j = seg(u, 1.9, 2.1); s.expr = 'shock'; s.hop = 0.3 * Math.sin(j * Math.PI); s.armsUp = 0.9 * Math.sin(j * Math.PI) + 0.3; s.squash = 1 + 0.12 * Math.sin(j * Math.PI); s.bang = Math.min(1, (u - 1.95) * 6); s.shake = 0.01; }
  else if (u < TC - 0.12) { const j = ease(seg(u, 2.35, 2.95)); s.expr = 'scream'; s.punch = -0.6 * j; s.hipsDrop = 0.1 * j; s.squash = 1 - 0.08 * j; s.shake = 0.01 * (1 - j); s.lean = -0.4 * j; }
  else if (u < TC + 0.5) { const j = seg(u, TC - 0.12, TC); s.expr = 'scream'; s.punch = lerp(-0.6, 1, easeOut(j)); s.lean = lerp(-0.4, 0.8, easeOut(j)); s.hipsDrop = 0.1 * (1 - j); s.squash = 1 + 0.1 * j; s.hop = 0.05; s.x = X0 + 0.25 * easeOut(j); }
  else if (u < 3.9) { const j = seg(u, TC + 0.5, 3.9); s.punch = 1 - j; s.expr = 'happy'; s.x = X0 + 0.25 * (1 - j); s.lean = 0.5 * (1 - j); }
  else if (u < 7.4) { const q = u - 3.9; s.expr = 'happy'; s.hop = 0.35 * Math.abs(Math.sin(q * 6)); s.armsUp = 0.7 + 0.3 * Math.sin(q * 12); s.squash = 1 + 0.06 * Math.sin(q * 12 + 1); s.tilt = 0.1 * Math.sin(q * 4); s.throwArm = 0.8 * (Math.sin(q * 6) > 0.7 ? 1 : 0); if (u > 6.2) { s.expr = 'relief'; s.hop *= 0.3; } }
  else if (u < T_RUN - 0.3) { s.expr = 'relief'; s.armsUp = 0.3; s.tilt = 0.08 * Math.sin(u * 3); s.squash = 1 + 0.02 * Math.sin(u * 4); if (u > 9.4) { s.expr = 'look'; s.tilt = -0.2; } if (u > 9.9) { s.expr = 'shock'; s.bang = Math.min(1, (u - 9.9) * 6); s.hop = 0.25 * Math.sin(seg(u, 9.9, 10.1) * Math.PI); s.armsUp = 0.8; } }
  else {                                                              // bolts left with a wind-up
    const tau = u - T_RUN, v = 7, acc = 0.55; s.flip = -1; s.expr = 'scream'; s.amp = 1; s.lean = 0.5;
    if (tau < 0) { s.x = X0; } else { s.x = X0 - (tau < acc ? (v / acc) * tau * tau / 2 : v * (tau - acc / 2)); }
    if (tau < 0.2) { s.hipsDrop = 0.2 * (1 - tau / 0.2); s.squash = 0.9; }
    s.hop = 0.04 * Math.abs(Math.sin(s.phase));
  }
  if (u >= T_RUN - 0.3 && u < T_RUN) { const j = seg(u, T_RUN - 0.3, T_RUN); s.flip = j > 0.5 ? -1 : 1; s.expr = 'scream'; s.hipsDrop = 0.2 * j; s.squash = 1 - 0.1 * j; }
  s.squash *= 1 + 0.012 * Math.sin(u * 4.3);
  return s;
}

// ---------------- black bear ----------------
export function bear(u) {
  const b = { x: X0 + 9, z: 0, flip: -1, phase: brPh(u), amp: 0, expr: 'chase', rise: 0, sit: 0, spin: 0, squash: 1, droop: 0, armsOut: 0, bounce: 0, scale: 1.0, shake: 0, hidden: false, stars: 0, slideDust: 0 };
  if (u < 1.2) { b.hidden = true; return b; }
  if (u < TC) { const k = (u - 1.2) / (TC - 1.2); b.x = X0 + 5.5 - 4.2 * easeIn(clamp(k)); b.amp = 1.0; b.expr = k < 0.3 ? 'roar' : 'chase'; b.bounce = 0.0; return b; }
  const q = (u - TC) / 0.9, land = X0 + 1.3 + 2.3;
  if (u < TC + 0.9) { b.x = X0 + 1.3 + 2.3 * easeOut(clamp(q)); b.bounce = 0.95 + 1.35 * Math.sin(clamp(q) * Math.PI) ; b.spin = -Math.PI * 4 * easeOut(clamp(q)); b.expr = 'dazed'; b.squash = 1 - 0.1 * Math.max(0, 1 - q * 8); b.shake = 0.04 * Math.exp(-q * 6); return b; }
  b.x = land + 0.4 * (1 - Math.exp(-(u - TC - 0.9) * 6));
  if (u < 7.4) { const r = u - TC - 0.9; b.expr = 'dazed'; b.sit = 0.7 * ease(clamp(r / 0.3)); b.stars = r > 0.3 ? 1 : 0; b.droop = 0.5; b.squash = 1 + 0.02 * Math.sin(u * 3); b.bounce = 0.0; return b; }
  if (u < 8.8) { const j = ease(seg(u, 7.4, 8.0)); b.sit = 0.7 * (1 - j); b.expr = u < 8.0 ? 'dazed' : 'plead'; b.droop = 0.3 * (1 - j); b.squash = 1 + 0.03 * Math.sin(u * 5); b.bounce = 0; b.armsOut = 0.2 * Math.sin(u * 6) * j; return b; }
  if (u < 10.2) { b.expr = 'plead'; b.squash = 1 + 0.03 * Math.sin(u * 8); if (u > 9.6) { b.expr = 'roar'; b.rise = 0; b.shake = 0.02; b.squash = 1 + 0.12 * Math.sin(seg(u, 9.9, 10.1) * Math.PI); } return b; }
  const tau = u - 10.2, v = 7.4, acc = 0.45; b.x = land + 0.4 - (tau < acc ? (v / acc) * tau * tau / 2 : v * (tau - acc / 2)); b.amp = 1; b.expr = 'roar'; return b;
}
// ---------------- polar bear ----------------
export function pol(u) {
  const b = { x: 0, z: -0.4, flip: -1, phase: plPh(u), amp: 0, expr: 'roar', rise: 0, sit: 0, spin: 0, squash: 1, droop: 0, armsOut: 0, bounce: 0, scale: 1.9, shake: 0, hidden: u < 8.6 };
  if (b.hidden) return b;
  const land = X0 + 3.6 + 0.4;
  if (u < 10.3) { b.x = lerp(X0 + 11, land + 2.6, ease(seg(u, 8.6, 10.3))); b.amp = 0.5; b.expr = u < 9.5 ? 'sneak' : 'roar'; b.droop = u < 9.5 ? 0.6 : 0; b.rise = u > 9.7 ? 0.8 * easeOut(seg(u, 9.7, 10.1)) : 0; b.shake = u > 9.7 && u < 10.4 ? 0.03 : 0; return b; }
  const tau = u - 10.3; b.x = land + 2.6 - (tau < 0.8 ? (5.2 / 0.8) * tau * tau / 2 : 5.2 * (tau - 0.4)); b.amp = 1; b.expr = 'chase'; b.rise = 0.8 * (1 - ease(seg(u, 10.3, 10.7))); return b;
}

// ---------------- camera ----------------
const trackX = (u) => { const B = ben(u), K = bear(u), L = pol(u); if (u < 1.2) return B.x + 0.9; if (u < 8.6) return (B.x + (K.hidden ? B.x : K.x)) / 2; if (u < 10.3) return (B.x + K.x + (L.hidden ? K.x : L.x)) / 3 + 0.3; return B.x * 0.5 + K.x * 0.3 + L.x * 0.2 - 0.6; };
export function cameraAt(u, r) {
  let x = 0; for (let i = 0; i < 6; i++) x += trackX(Math.max(0, u - i * 0.07)) / 6;
  const zoom = Math.exp(-(r - TC) * 9) * (r > TC ? 1 : 0), shake = 0.05 * Math.exp(-(r - TC) * 5) * (r > TC ? 1 : 0);
  const fov = 40 + 12 * ease(seg(u, 8.2, 9.6)) + 4 * ease(seg(u, 11, 13)) - 8 * zoom - 5 * ease(seg(u, 2.2, 3.1)) * (u < TC ? 1 : 0);
  const dist = 5.2 - 0.6 * ease(seg(u, 2.2, 3.1)) * (u < TC ? 1 : 0);
  return { pos: [x + shake * Math.sin(r * 83), 1.15 + shake * Math.sin(r * 97) + 0.04 * Math.sin(u * 1.2), dist], look: [x + 0.2, 1.15, 0], fov };
}
export function flashAt(r) { const p = Math.max(0, 1 - (r - TC) / 0.12); return r >= TC ? p : 0; }
