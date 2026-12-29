// Shot-spec validator: every shot declares what MUST be seen; we project those points through the real camera and fail if cut off / too small / too big.
// usage: node check_shots.mjs   (pure math, no browser)
import * as TL from './src/timeline.js';
const ASPECT = 1080 / 1920;
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
function project(cam, P) {
  const f = norm(sub(cam.l, cam.p)), r0 = norm(cross(f, [0, 1, 0])), u0 = cross(r0, f), c = Math.cos(cam.roll || 0), s = Math.sin(cam.roll || 0), r = r0.map((v, i) => v * c + u0[i] * s), u = u0.map((v, i) => u0[i] * c - r0[i] * s);
  const d = sub(P, cam.p), z = dot(d, f); if (z < 0.05) return null; const th = Math.tan(cam.fov * Math.PI / 360); return [dot(d, r) / (z * th * ASPECT) * 0.5 + 0.5, 0.5 - dot(d, u) / (z * th) * 0.5, z];   // x,y in 0..1 (y down)
}
const ACT = { ben: (t) => { const b = TL.ben(t); return { feet: [b.x, 0, b.z], head: [b.x, 1.72, b.z], face: [b.x, 1.5, b.z] }; }, jag: (t) => { const j = TL.jag(t); return { feet: [j.x, 0, j.z], head: [j.x - 0.75, 0.95, j.z], face: [j.x - 0.75, 0.75, j.z], tail: [j.x + 0.8, 0.4, j.z] }; } };
let bad = 0;
for (const [i, s] of TL.SHOTS.entries()) {
  const spec = TL.SPEC[i]; if (!spec) { console.log(`shot ${i} ${s[0]}-${s[1]}: NO SPEC`); bad++; continue; }
  for (const k of [0.05, 0.35, 0.65, 0.95]) {
    const t = s[0] + (s[1] - s[0]) * k, cam = TL.cameraAt(t), msgs = [];
    for (const [who, parts, minH, maxH] of spec.must) {
      if (who === 'jag' && TL.jag(t).hidden) continue;
      const a = ACT[who](t), pts = parts.map((p) => project(cam, a[p]));
      if (pts.some((p) => !p)) { msgs.push(`${who}: behind camera`); continue; }
      const out = pts.filter((p) => p[0] < 0.04 || p[0] > 0.96 || p[1] < 0.03 || p[1] > 0.97).length;
      const ys = pts.map((p) => p[1]), h = Math.max(...ys) - Math.min(...ys), xs = pts.map((p) => p[0]);
      if (out) msgs.push(`${who}: ${out}/${pts.length} must-see points outside frame`);
      if (parts.length > 1 && h < minH) msgs.push(`${who}: too small (${(h * 100).toFixed(0)}% of height, want >=${minH * 100}%)`);
      if (parts.length > 1 && h > maxH) msgs.push(`${who}: too big (${(h * 100).toFixed(0)}%, want <=${maxH * 100}%)`);
      if (spec.centre && Math.abs(xs.reduce((a, b) => a + b) / xs.length - 0.5) > spec.centre) msgs.push(`${who}: off-centre`);
    }
    if (msgs.length) { bad++; console.log(`shot ${i} [${s[0]}-${s[1]}] ${spec.note} @t=${t.toFixed(2)}: ${msgs.join('; ')}`); }
  }
}
console.log(bad ? `FAIL ${bad} problems` : 'OK all shots show what they promise'); process.exit(bad ? 1 : 0);
