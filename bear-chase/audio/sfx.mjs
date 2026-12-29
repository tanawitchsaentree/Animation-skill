// Synthesises rain/wind/thunder/steps/roar/sniffs/pokes/fly/flop + a soft music bed, timed from timing.json. Writes audio/sfx.wav (44.1k mono).
import { readFileSync, writeFileSync } from 'node:fs';
const TL = JSON.parse(readFileSync(new URL('./timing.json', import.meta.url)));
const S = (n) => TL.lines[n - 1].start, E = (n) => TL.lines[n - 1].end;
const SR = 44100, DUR = TL.total + 2.0, N = Math.ceil(DUR * SR), buf = new Float32Array(N);
let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const add = (t, fn, len, gain = 1) => { const i0 = Math.floor(t * SR), n = Math.floor(len * SR); for (let i = 0; i < n && i0 + i < N; i++) if (i0 + i >= 0) buf[i0 + i] += fn(i / SR, i / n) * gain; };
const lp = (a) => { let y = 0; return (x) => (y += a * (x - y)); };
const env = (p, a = 0.01, r = 3) => Math.min(1, p / a) * Math.exp(-p * r);
const tROAR = S(7) + 0.05, tDIVE = S(8) + 0.6, tLAND = tDIVE + 0.4, tFLOP = S(12) + 1.6;

// beds
{ const l1 = lp(0.03), l2 = lp(0.4), l3 = lp(0.5), fadeS = S(12) + 1.8, fadeE = S(13) + 0.8;
  for (let i = 0; i < N; i++) { const t = i / SR, n = rnd(), rainG = 1 - Math.min(1, Math.max(0, (t - fadeS) / (fadeE - fadeS)));
    buf[i] += l1(rnd()) * 1.6 * (0.7 + 0.3 * Math.sin(t * 0.3)) + (n - l2(n)) * 0.05 * rainG; } }
// footsteps while walking (cadence 1 Hz, a step every 0.5 s) — hook and "Banff" walk
for (const [a0, a1] of [[0.2, S(3) - 0.2], [S(6), tROAR]]) for (let t = a0; t < a1; t += 0.5) { const l = lp(0.2); add(t, (x) => (Math.sin(2 * Math.PI * 70 * x) * 0.5 + l(rnd()) * 0.5) * env(x, 0.004, 28), 0.2, 0.45); }
// grizzly demo roar
{ const l = lp(0.25); add(S(3) + 0.2, (x) => { const f = 90 + 25 * Math.sin(x * 22) + 40 * Math.exp(-x * 2); let s = 0; for (let h = 1; h < 8; h++) s += Math.sin(2 * Math.PI * f * h * x) / h; return Math.tanh(s * 2.2) * l(1) * env(x, 0.05, 1.1) * (0.7 + 0.3 * rnd()); }, 1.4, 0.45); }
// black bear charge (stomps speed up), punch, yelp
for (let t = S(4) + 0.05; t < S(4) + 1.35; t += 0.2) add(t, (x) => Math.sin(2 * Math.PI * 52 * x) * env(x, 0.004, 14), 0.25, 0.7);
add(S(4) + 1.35, (x) => (Math.sin(2 * Math.PI * 90 * x) + rnd() * 0.6) * env(x, 0.002, 18), 0.3, 1.0);
add(S(4) + 1.45, (x) => Math.sin(2 * Math.PI * (900 - 500 * x) * x) * env(x, 0.004, 8), 0.4, 0.25);
// polar: cold wind swell + slow heavy steps
{ const l = lp(0.02); add(S(5), (x, p) => l(rnd()) * 12 * Math.sin(Math.PI * p), 3.5, 0.4); }
for (let t = S(5) + 0.4; t < S(5) + 3.2; t += 0.7) add(t, (x) => Math.sin(2 * Math.PI * 40 * x) * env(x, 0.004, 12), 0.35, 0.8);
// thunder + lightning crack, then roar
add(tROAR, (x) => rnd() * env(x, 0.001, 30), 0.3, 0.9);
{ const l = lp(0.02); add(tROAR + 0.1, (x, p) => l(rnd()) * 6 * env(x, 0.05, 1.3), 3.2, 0.9); }
{ const l = lp(0.25); add(tROAR + 0.15, (x, p) => { const f = 90 + 25 * Math.sin(x * 22) + 40 * Math.exp(-x * 2); let s = 0; for (let h = 1; h < 8; h++) s += Math.sin(2 * Math.PI * f * h * x) / h; return Math.tanh(s * 2.2) * l(1) * env(x, 0.05, 0.9) * (0.7 + 0.3 * rnd()); }, 2.0, 0.55); }
// dive whoosh + thud
add(tDIVE, (x, p) => { const l = lp(0.05 + 0.4 * p); return l(rnd()) * Math.sin(Math.PI * p) * 3; }, 0.4, 0.7);
{ const l = lp(0.15); add(tLAND, (x) => (Math.sin(2 * Math.PI * 55 * x * (1 - x)) + l(rnd()) * 0.6) * env(x, 0.002, 9), 0.6, 1.0); }
// bear walks in and sniffs
for (let t = S(9) + 0.1; t < S(9) + 1.1; t += 0.5) add(t, (x) => Math.sin(2 * Math.PI * 48 * x) * env(x, 0.004, 14), 0.35, 0.9);
for (const t of [S(9) + 1.1, S(9) + 1.5, S(9) + 1.9, S(9) + 2.2]) { const l = lp(0.3); add(t, (x, p) => (rnd() - l(rnd())) * Math.sin(Math.PI * p) * 1.8, 0.35, 0.55); }
// pokes (boing) and chest pumps
for (const dt of [0.3, 0.83, 1.36]) add(S(10) + dt, (x) => Math.sin(2 * Math.PI * (320 - 160 * x) * x) * env(x, 0.003, 12), 0.35, 0.55);
for (let t = S(10) + 2.0; t < S(11) - 0.1; t += 1 / 2.4) { add(t, (x) => Math.sin(2 * Math.PI * 60 * x) * env(x, 0.003, 16), 0.3, 0.8); add(t + 0.03, (x) => Math.sin(2 * Math.PI * (500 - 300 * x) * x) * env(x, 0.003, 18), 0.2, 0.3); }
// fly buzz (circling, then idle on the nose), micro twitch
add(S(11) - 0.1, (x, p) => { const f = 190 + 40 * Math.sin(x * 11); return (Math.sign(Math.sin(2 * Math.PI * f * x)) * 0.35 + Math.sin(2 * Math.PI * f * 2 * x) * 0.15) * (0.55 + 0.45 * Math.sin(x * 70)) * Math.min(1, x * 8); }, S(12) - S(11) + 0.6, 0.08);
add(S(11) + 1.6, (x) => Math.sin(2 * Math.PI * (900 - 600 * x) * x) * env(x, 0.003, 25), 0.15, 0.5);
// bear sigh, flop + puff
{ const l = lp(0.08); add(S(12) + 0.2, (x, p) => l(rnd()) * Math.sin(Math.PI * p) * 5, 1.0, 0.45); }
{ const l = lp(0.12); add(tFLOP, (x) => (Math.sin(2 * Math.PI * 45 * x * (1 - x * 0.5)) * 1.1 + l(rnd()) * 0.7) * env(x, 0.002, 7), 0.8, 1.0); }
// sun comes out: soft bell notes
[0, 3, 7, 12].forEach((st, k) => add(S(13) + 0.1 + k * 0.4, (x) => Math.sin(2 * Math.PI * 523.25 * 2 ** (st / 12) * x) * env(x, 0.004, 3.2) * 0.8, 1.5, 0.13));
// music bed: tense drone that turns warm after the flop
{ const tw = tFLOP; for (let i = 0; i < N; i++) { const t = i / SR, warm = Math.min(1, Math.max(0, (t - tw) / 3));
    const tense = (Math.sin(2 * Math.PI * 55 * t) + 0.6 * Math.sin(2 * Math.PI * 58.3 * t)) * (0.4 + 0.3 * Math.sin(t * 0.7));
    const happy = (Math.sin(2 * Math.PI * 130.8 * t) + Math.sin(2 * Math.PI * 164.8 * t) * 0.8 + Math.sin(2 * Math.PI * 196 * t) * 0.6) * 0.3;
    const fadeIn = Math.min(1, t / 2), fadeOut = Math.min(1, (DUR - t) / 2); buf[i] += (tense * (1 - warm) + happy * warm) * 0.07 * fadeIn * fadeOut; } }
// normalise
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(buf[i])); const g = 0.85 / pk;
const pcm = Buffer.alloc(N * 2 + 44); pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 2, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(buf[i] * g * 32767))), 44 + i * 2);
writeFileSync(new URL('./sfx.wav', import.meta.url), pcm); console.log('sfx.wav', DUR.toFixed(1), 's, peak', pk.toFixed(2));
