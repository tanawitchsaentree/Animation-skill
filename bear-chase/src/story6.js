// story4 timeline + a spring-damped camera (precomputed, deterministic) so the camera never jerks.
import * as S4 from './story4.js';
export * from './story4.js';
const { ben, bear, pol, TC } = S4, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, u) => { const t = clamp((u - a) / (b - a)); return t * t * (3 - 2 * t); };
function target(u) {
  const B = ben(u), K = bear(u), L = pol(u), wk = sm(0.6, 2.4, u) * (1 - sm(11.2, 12.4, u) * 0.0), wl = sm(8.6, 10.0, u) * 0.6;
  const kx = K.hidden ? B.x + 3 : K.x, lx = L.hidden ? B.x + 3 : L.x;
  return (B.x * 1.6 + kx * wk * 1.0 + lx * wl) / (1.6 + wk + wl) + 0.1;
}
const STEP = 1 / 480, N = Math.ceil(16 / STEP), tab = new Float32Array(N + 1), W = 3.2;
{ let x = target(0), v = 0; tab[0] = x; for (let i = 1; i <= N; i++) { const u = i * STEP, a = W * W * (target(u) - x) - 2 * W * v; v += a * STEP; x += v * STEP; tab[i] = x; } }
const camX = (u) => { const f = clamp(u / STEP, 0, N - 1e-6), i = Math.floor(f); return tab[i] + (tab[i + 1] - tab[i]) * (f - i); };
export function cameraAt(u, r) {
  const x = camX(u), ease = (t) => t * t * (3 - 2 * t), seg = (a, b) => clamp((u - a) / (b - a));
  const punch = r > TC ? Math.exp(-(r - TC) * 6) : 0;
  const fov = 40 + 11 * ease(seg(8.2, 9.8)) + 3 * ease(seg(11, 13.5)) - 4 * punch - 4 * ease(seg(2.2, 3.1)) * (u < TC ? 1 : 0);
  return { pos: [x, 1.15, 4.8], look: [x + 0.15, 1.05, 0], fov };
}
