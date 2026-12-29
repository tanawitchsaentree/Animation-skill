// Illustration toolkit: tapered ink lines, hatching, stippling, paper grain, limited palette.
export const PAL = { ink: '#1c1b33', pink: '#f0a4a0', pinkD: '#cf6477', peach: '#f5bb92', cream: '#f7e8d0', blue: '#5f7acb', blueL: '#9db4ec', blueD: '#2f3a86', navy: '#1f2252', yellow: '#f0d05c', yellowD: '#c9a23a', coral: '#e0505a', coralD: '#a92f45' };
export const rngf = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
export const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const path = (x, pts, closed = true) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (closed) x.closePath(); };
export const blob = (cx, cy, rx, ry, n, r, j = 0.04) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, k = 1 + (r() - 0.5) * 2 * j; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
// tapered, slightly wobbly ink stroke along a polyline
export function ink(x, pts, w, r, col = PAL.ink, taper = true) {
  const P = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 5)); for (let k = 0; k < n; k++) P.push([a + (c - a) * k / n, b + (d - b) * k / n]); } P.push(pts[pts.length - 1]);
  x.strokeStyle = col; x.lineCap = 'round'; const ph = r() * 9;
  for (let i = 1; i < P.length; i++) { const t = i / (P.length - 1), tp = taper ? Math.pow(Math.sin(Math.PI * t), 0.5) * 0.75 + 0.25 : 1; x.lineWidth = Math.max(1.2, w * tp * (0.8 + 0.35 * Math.sin(i * 0.45 + ph)));
    x.beginPath(); x.moveTo(P[i - 1][0] + (r() - 0.5) * 0.8, P[i - 1][1] + (r() - 0.5) * 0.8); x.lineTo(P[i][0], P[i][1]); x.stroke(); }
}
export const inkPoly = (x, pts, w, r, col) => ink(x, [...pts, pts[0], pts[1]], w, r, col, false);
// hatch lines inside a clip region
export function hatch(x, clip, { ang = 0.8, gap = 12, lw = 3, col = PAL.ink, a = 0.6, box, r, cross = false }) {
  x.save(); clip(); x.clip(); x.globalAlpha = a; x.strokeStyle = col; x.lineCap = 'round';
  const [x0, y0, x1, y1] = box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
  for (const an of cross ? [ang, ang + 1.4] : [ang]) { x.save(); x.translate(cx, cy); x.rotate(an); for (let o = -R; o < R; o += gap) { const j = (r() - 0.5) * gap * 0.35, l = R * (0.55 + r() * 0.45); x.lineWidth = lw * (0.7 + r() * 0.6); x.beginPath(); x.moveTo(o + j, -l); x.lineTo(o + j + (r() - 0.5) * 6, l); x.stroke(); } x.restore(); }
  x.restore();
}
export function stipple(x, clip, { n = 800, col = PAL.ink, rmin = 1, rmax = 2.6, a = 0.55, box, r, p = () => 1 }) {
  x.save(); clip(); x.clip(); x.globalAlpha = a; x.fillStyle = col; const [x0, y0, x1, y1] = box;
  for (let i = 0; i < n; i++) { const px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0); if (r() > p(px, py)) continue; x.beginPath(); x.arc(px, py, rmin + r() * (rmax - rmin), 0, 7); x.fill(); } x.restore();
}
export function grain(x, W, H, r, a = 0.07) { x.save(); for (let i = 0; i < W * H / 500; i++) { x.fillStyle = r() > 0.5 ? `rgba(255,248,235,${a})` : `rgba(40,30,70,${a})`; x.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5); } x.restore(); }
