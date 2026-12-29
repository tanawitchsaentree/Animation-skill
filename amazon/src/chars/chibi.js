// True-3D chibi puppets: cel-shaded (toon ramp + inverted-hull outline), big heads, painted expressive faces. Local forward = +z.
import * as THREE from 'three';
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (() => { const d = new Uint8Array([165, 215, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const hooks = {};
const toon = (c) => (hooks.mat ? hooks.mat(c) : new THREE.MeshToonMaterial({ color: c, gradientMap: ramp }));
const faceMaterial = (map) => (hooks.mat ? hooks.mat('#ffffff', map) : new THREE.MeshToonMaterial({ map, gradientMap: ramp }));
const benTex = (n, skin) => (hooks.benFace ? hooks.benFace(n) : paintBenHead(n, skin));
const bearTex = (n, base) => (hooks.bearFace ? hooks.bearFace(n, base) : paintBearHead(n, base));
const INK = '#1c1b33';
const inkMat = (w) => { const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`); }; return m; };
const INK_M = inkMat(0.022), INK_S = inkMat(0.012);
function part(geo, color, parent, { pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0], outline = true, thin = false, mat } = {}) {
  const m = new THREE.Mesh(geo, mat || toon(color)); m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot); m.castShadow = true; m.receiveShadow = true;
  if (outline) { const o = new THREE.Mesh(geo, thin ? INK_S : INK_M); m.add(o); }
  parent.add(m); return m;
}
const G = { sph: new THREE.SphereGeometry(1, 28, 20), cap: new THREE.CapsuleGeometry(1, 1, 6, 14), box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 10), tor: new THREE.TorusGeometry(1, 0.1, 8, 28), dome: new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.36) };
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// ---------------- faces: drawn on an equirect head texture; the front (+z) sits at x = 256
export function eye(x, cx, cy, o) {
  const { kind = 'open', r = 1, px = 0, py = 0, side = 1 } = o;
  x.lineWidth = 7; x.strokeStyle = INK; x.lineCap = 'round'; x.fillStyle = '#fff';
  if (kind === 'open' || kind === 'wide') { const rx = (kind === 'wide' ? 38 : 31) * r, ry = (kind === 'wide' ? 46 : 38) * r; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = INK; x.beginPath(); x.ellipse(cx + px * rx * 0.55, cy + py * ry * 0.5, kind === 'wide' ? 9 : 15 * r, kind === 'wide' ? 11 : 20 * r, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + px * rx * 0.55 - 5, cy + py * ry * 0.5 - 7, 5, 0, 7); x.fill(); }
  else if (kind === 'squeeze') { x.beginPath(); x.moveTo(cx - side * 30, cy - 24); x.lineTo(cx + side * 24, cy); x.lineTo(cx - side * 30, cy + 24); x.lineWidth = 9; x.stroke(); }   // > <
  else if (kind === 'arc') { x.beginPath(); x.arc(cx, cy + 6, 28, Math.PI * 1.1, Math.PI * 1.9); x.lineWidth = 9; x.stroke(); }
  else if (kind === 'spiral') { x.beginPath(); for (let a = 0; a < 17; a += 0.25) x.lineTo(cx + Math.cos(a) * a * 2.1, cy + Math.sin(a) * a * 2.1); x.lineWidth = 6; x.stroke(); }
  else if (kind === 'half') { x.beginPath(); x.ellipse(cx, cy + 4, 30, 24, 0, 0, Math.PI); x.fill(); x.stroke(); x.beginPath(); x.moveTo(cx - 32, cy + 4); x.lineTo(cx + 32, cy + 4); x.stroke(); x.fillStyle = INK; x.beginPath(); x.arc(cx + px * 8, cy + 14, 10, 0, Math.PI); x.fill(); }
  else if (kind === 'watery') { x.beginPath(); x.ellipse(cx, cy, 36, 44, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = INK; x.beginPath(); x.ellipse(cx, cy + 4, 24, 30, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - 9, cy - 8, 9, 0, 7); x.arc(cx + 8, cy + 12, 5, 0, 7); x.fill(); }
}
export function brow(x, cx, cy, ang, len = 38, w = 11) { x.save(); x.translate(cx, cy); x.rotate(ang); x.strokeStyle = INK; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(-len / 2, 0); x.quadraticCurveTo(0, -5, len / 2, 0); x.stroke(); x.restore(); }
export function mouth(x, cx, cy, kind) {
  x.lineWidth = 7; x.strokeStyle = INK; x.lineCap = 'round'; x.lineJoin = 'round';
  if (kind === 'smile') { x.beginPath(); x.arc(cx, cy - 12, 30, 0.25, Math.PI - 0.25); x.stroke(); }
  else if (kind === 'grin') { x.beginPath(); x.moveTo(cx - 36, cy - 8); x.quadraticCurveTo(cx, cy + 46, cx + 36, cy - 8); x.closePath(); x.fillStyle = '#7a1620'; x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(cx - 26, cy - 4, 52, 10); }
  else if (kind === 'O') { x.beginPath(); x.ellipse(cx, cy + 6, 16, 22, 0, 0, 7); x.fillStyle = '#5a0f18'; x.fill(); x.stroke(); }
  else if (kind === 'scream') { x.beginPath(); x.ellipse(cx, cy + 10, 34, 40, 0, 0, 7); x.fillStyle = '#6b1220'; x.fill(); x.stroke(); x.fillStyle = '#e8606a'; x.beginPath(); x.ellipse(cx, cy + 32, 20, 12, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx - 24, cy - 24, 48, 11); }
  else if (kind === 'wavy') { x.beginPath(); x.moveTo(cx - 28, cy); x.bezierCurveTo(cx - 14, cy - 12, cx - 4, cy + 12, cx + 8, cy); x.bezierCurveTo(cx + 16, cy - 8, cx + 24, cy + 4, cx + 30, cy - 2); x.stroke(); }
  else if (kind === 'line') { x.beginPath(); x.moveTo(cx - 20, cy); x.lineTo(cx + 20, cy); x.stroke(); }
  else if (kind === 'sigh') { x.beginPath(); x.ellipse(cx, cy + 4, 14, 10, 0, 0, 7); x.fillStyle = '#5a0f18'; x.fill(); x.stroke(); }
}
export const BEN_FACE = {
  happy: { e: { kind: 'arc' }, b: [-0.12, -0.12], m: 'grin' }, look: { e: { kind: 'open', px: 0.9 }, b: [-0.25, 0.25], m: 'wavy' }, shock: { e: { kind: 'wide' }, b: [0.12, -0.12], by: -14, m: 'O' },
  scream: { e: { kind: 'squeeze' }, b: [0.5, -0.5], by: 4, m: 'scream' }, relief: { e: { kind: 'half', px: -0.5 }, b: [0.25, -0.25], m: 'sigh', sweat: true },
};
function paintBenHead(name, skin = '#f6d3b0') {
  const f = BEN_FACE[name] || BEN_FACE.happy, c = cv(1024, 512), x = c.getContext('2d');
  x.fillStyle = skin; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = 'rgba(235,150,130,.35)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(256 + s * 108, 300, 24, 14, 0, 0, 7); x.fill(); }
  const ey = 262, ex = 66;
  eye(x, 256 - ex, ey, { ...f.e, side: 1 }); eye(x, 256 + ex, ey, { ...f.e, side: -1 });
  const by = ey - 58 + (f.by || 0); brow(x, 256 - ex, by, f.b[0]); brow(x, 256 + ex, by, f.b[1]);
  x.fillStyle = '#e8a98a'; x.beginPath(); x.ellipse(256, 308, 12, 9, 0, 0, 7); x.fill();
  mouth(x, 256, 350, f.m);
  if (f.sweat) { x.fillStyle = '#9fd8ff'; x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(256 + 140, 170); x.quadraticCurveTo(256 + 160, 205, 256 + 140, 222); x.quadraticCurveTo(256 + 120, 205, 256 + 140, 170); x.fill(); x.stroke(); }
  return tex(c);
}
const BEAR_FACE = {
  chase: { e: { kind: 'open', r: 0.8, px: 0.6 }, b: [0.5, -0.5] }, roar: { e: { kind: 'squeeze', side: 1 }, b: [0.45, -0.45] }, dazed: { e: { kind: 'spiral' }, b: [-0.1, 0.1] },
  plead: { e: { kind: 'watery' }, b: [-0.5, 0.5] }, sneak: { e: { kind: 'half', px: 0.5 }, b: [0.3, -0.3] }, grumpy: { e: { kind: 'half', px: 0.3 }, b: [0.35, -0.35] }, happy: { e: { kind: 'arc' }, b: [-0.1, 0.1] },
};
const bearTexCache = {};
function paintBearHead(name, base) {
  const k = name + base; if (bearTexCache[k]) return bearTexCache[k];
  const f = BEAR_FACE[name] || BEAR_FACE.chase, c = cv(1024, 512), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 1024, 512);
  const ey = 214, ex = 78; x.save();
  eye(x, 256 - ex, ey, { ...f.e, side: 1 }); eye(x, 256 + ex, ey, { ...f.e, side: -1 });
  brow(x, 256 - ex, ey - 56, f.b[0], 46, 13); brow(x, 256 + ex, ey - 56, f.b[1], 46, 13); x.restore();
  return (bearTexCache[k] = tex(c));
}

// ---------------- Ben
export function buildChibiBen() {
  const root = new THREE.Group(), R = { root, heads: {} };
  R.hips = grp(root, 0, 0.6, 0);
  R.torso = grp(R.hips, 0, 0, 0);
  part(G.cap, '#f2b92d', R.torso, { pos: [0, 0.3, 0], scale: [0.3, 0.2, 0.26] });                                   // puffy jacket
  part(G.box, '#3b5a8c', R.torso, { pos: [0, 0.02, 0], scale: [0.5, 0.14, 0.4] });                                  // belt/pants top
  part(G.box, '#e0702a', R.torso, { pos: [0, 0.33, -0.3], scale: [0.4, 0.5, 0.2] });                                 // backpack
  part(G.box, '#c8d6dd', R.torso, { pos: [0, 0.36, -0.41], scale: [0.14, 0.14, 0.02], outline: false });
  R.head = grp(R.torso, 0, 0.58, 0);
  const faceMat = new THREE.MeshToonMaterial({ map: paintBenHead('happy'), gradientMap: ramp });
  R.faceMat = faceMat; for (const n of Object.keys(BEN_FACE)) R.heads[n] = paintBenHead(n);
  const head = part(G.sph, '#f6d3b0', R.head, { pos: [0, 0.42, 0], scale: [0.46, 0.43, 0.44], mat: faceMat });
  part(G.sph, '#d2283a', R.head, { pos: [0, 0.5, -0.03], scale: [0.5, 0.42, 0.48], rot: [-0.18, 0, 0] });              // beanie (covers upper head)
  part(G.tor, '#fff', R.head, { pos: [0, 0.37, 0.0], scale: [0.47, 0.47, 0.45], rot: [Math.PI / 2 - 0.18, 0, 0], outline: false });
  part(G.sph, '#ffffff', R.head, { pos: [0, 0.97, -0.1], scale: [0.11, 0.11, 0.11] });
  for (const s of [-1, 1]) part(G.tor, '#33291f', R.head, { pos: [s * 0.16, 0.42, 0.41], scale: [0.13, 0.13, 0.13], rot: [0, s * 0.3, 0], outline: false });   // glasses
  R.arms = [0, 1].map((i) => { const s = i ? -1 : 1, sh = grp(R.torso, s * 0.33, 0.52, 0), up = grp(sh), fo = grp(up, 0, -0.28, 0);
    part(G.cap, '#f2b92d', up, { pos: [0, -0.14, 0], scale: [0.1, 0.12, 0.1] }); part(G.cap, '#e3a41c', fo, { pos: [0, -0.12, 0], scale: [0.09, 0.1, 0.09] }); part(G.sph, '#2a2a30', fo, { pos: [0, -0.3, 0], scale: [0.11, 0.11, 0.11] });
    return { sh, up, fo, s }; });
  R.legs = [0, 1].map((i) => { const s = i ? -1 : 1, th = grp(R.hips, s * 0.15, 0, 0), sn = grp(th, 0, -0.26, 0);
    part(G.cap, '#3b5a8c', th, { pos: [0, -0.13, 0], scale: [0.11, 0.1, 0.11] }); part(G.cap, '#344f7c', sn, { pos: [0, -0.1, 0], scale: [0.1, 0.08, 0.1] }); part(G.sph, '#6b3d22', sn, { pos: [0, -0.25, 0.07], scale: [0.14, 0.09, 0.2] });
    return { th, sn }; });
  return R;
}
export function poseChibiBen(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'happy', tilt = 0, lean = 0, squash = 1, hipsDrop = 0, tuck = 0, armsUp = 0, throwArm = 0, punch = 0 } = st;
  R.faceMat.map = R.heads[expr] || R.heads.happy;
  R.hips.position.y = (R.hipY || 0.6) + amp * 0.045 * Math.abs(Math.cos(ph)) - hipsDrop * 0.8;
  R.torso.rotation.x = lean * 0.3; R.torso.rotation.z = tilt * 0.25 + amp * 0.03 * Math.sin(ph); R.torso.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
  R.head.rotation.z = tilt * 0.6 + amp * 0.04 * Math.sin(2 * ph); R.head.rotation.x = -lean * 0.15; R.head.position.y = (R.headY || 0.58) + 0.01 * amp * Math.cos(2 * ph);
  R.legs.forEach((L, i) => { const p = ph + i * Math.PI, s = Math.sin(p), c = Math.cos(p); L.th.rotation.x = -(amp * 0.8 * s + tuck * 0.9); L.sn.rotation.x = amp * (0.1 + 0.95 * Math.max(0, c)) + tuck * 1.7; });
  R.arms.forEach((A, i) => {
    const near = i === 0, p = ph + (near ? Math.PI : 0), s = Math.sin(p);
    let f = amp * 0.9 * s + armsUp * 0.9 + lean * 0.2, b = 0.2 + amp * (0.4 + 0.6 * Math.max(0, Math.cos(p))) + armsUp * 0.6, out = 0.12 + armsUp * 0.7;
    if (near && throwArm > 0) { f = lerp(f, 3.0, throwArm); b = lerp(b, 0.1, throwArm); }
    if (near && punch !== 0) { const w = Math.abs(punch); if (punch > 0) { f = lerp(f, 1.57, w); b = lerp(b, 0, w); out = lerp(out, 0.05, w); } else { f = lerp(f, -0.9, w); b = lerp(b, 2.0, w); } }
    if (!near && punch !== 0) { f = lerp(f, punch > 0 ? -0.7 : 0.7, Math.abs(punch)); b = lerp(b, 1.1, Math.abs(punch) * 0.8); }
    A.up.rotation.x = -f; A.up.rotation.z = A.s * out; A.fo.rotation.x = -b;
  });
}


// ---------------- Stickman Ben: huge white head, egg torso, thin black line limbs
const LINE = '#16110f';
export function buildStickBen() {
  const root = new THREE.Group(), R = { root, heads: {}, hipY: 0.82, headY: 0.5 };
  R.hips = grp(root, 0, R.hipY, 0); R.torso = grp(R.hips, 0, 0, 0);
  part(G.sph, '#f2b92d', R.torso, { pos: [0, 0.24, 0], scale: [0.27, 0.3, 0.22] });
  part(G.sph, '#e0702a', R.torso, { pos: [0, 0.28, -0.2], scale: [0.2, 0.26, 0.1] });
  R.head = grp(R.torso, 0, R.headY, 0);
  const faceMat = faceMaterial(benTex('happy', '#fffaf0')); R.faceMat = faceMat;
  for (const n of Object.keys(BEN_FACE)) R.heads[n] = benTex(n, '#fffaf0');
  part(G.sph, '#fffaf0', R.head, { pos: [0, 0.5, 0], scale: [0.52, 0.49, 0.48], mat: faceMat });
  part(G.dome, '#d2283a', R.head, { pos: [0, 0.5, -0.02], scale: [0.54, 0.5, 0.52], rot: [-0.12, 0, 0] });
  part(G.tor, '#fff6e6', R.head, { pos: [0, 0.71, -0.0], scale: [0.5, 0.5, 0.48], rot: [Math.PI / 2 - 0.12, 0, 0] });
  part(G.sph, '#ffffff', R.head, { pos: [0, 1.04, -0.05], scale: [0.11, 0.11, 0.11] });
  for (const s of [-1, 1]) part(G.tor, '#33291f', R.head, { pos: [s * 0.2, 0.49, 0.455], scale: [0.14, 0.14, 0.14], rot: [0, s * 0.3, 0], outline: false });
  const lineMat = () => toon(LINE);
  R.arms = [0, 1].map((i) => { const s = i ? -1 : 1, sh = grp(R.torso, s * 0.24, 0.4, 0), up = grp(sh), fo = grp(up, 0, -0.3, 0);
    part(G.cap, 0, up, { pos: [0, -0.15, 0], scale: [0.032, 0.1, 0.032], outline: false, mat: lineMat() }); part(G.cap, 0, fo, { pos: [0, -0.15, 0], scale: [0.032, 0.1, 0.032], outline: false, mat: lineMat() }); part(G.sph, 0, fo, { pos: [0, -0.31, 0], scale: [0.05, 0.05, 0.05], outline: false, mat: lineMat() });
    return { sh, up, fo, s }; });
  R.legs = [0, 1].map((i) => { const s = i ? -1 : 1, th = grp(R.hips, s * 0.1, 0, 0), sn = grp(th, 0, -0.38, 0);
    part(G.cap, 0, th, { pos: [0, -0.19, 0], scale: [0.034, 0.13, 0.034], outline: false, mat: lineMat() }); part(G.cap, 0, sn, { pos: [0, -0.19, 0], scale: [0.034, 0.13, 0.034], outline: false, mat: lineMat() }); part(G.sph, 0, sn, { pos: [0, -0.4, 0.05], scale: [0.07, 0.04, 0.12], outline: false, mat: lineMat() });
    return { th, sn }; });
  return R;
}

// ---------------- Bear
export function buildChibiBear(variant = 'black') {
  const base = variant === 'polar' ? '#f1efe8' : '#3a2c24', shade = variant === 'polar' ? '#f1efe8' : '#3a2c24', muz = variant === 'polar' ? '#e0d2bc' : '#8a6b4f';
  const root = new THREE.Group(), R = { root, base }; R.variant = variant;
  R.tumble = grp(root, 0, 0.95, 0); R.hips = grp(R.tumble, 0, -0.95, 0);                                  // hips y: bounce / sit
  R.rig = grp(R.hips, 0, 0.8, -0.55);                                                                      // pivot at the hind legs
  part(G.sph, shade, R.rig, { pos: [0, 0.18, 0.55], scale: [0.52, 0.5, 0.9] });                          // body
  part(G.sph, shade, R.rig, { pos: [0, 0.4, 0.2], scale: [0.4, 0.3, 0.4], outline: false });             // hump
  part(G.sph, shade, R.rig, { pos: [0, 0.22, -0.32], scale: [0.14, 0.14, 0.14] });                       // tail
  R.head = grp(R.rig, 0, 0.58, 1.18);
  const faceMat = faceMaterial(bearTex('chase', base)); R.faceMat = faceMat;
  part(G.sph, base, R.head, { pos: [0, 0, 0], scale: [0.46, 0.43, 0.43], mat: faceMat });
  for (const s of [-1, 1]) { part(G.sph, shade, R.head, { pos: [s * 0.3, 0.36, -0.08], scale: [0.14, 0.14, 0.09] }); part(G.sph, muz, R.head, { pos: [s * 0.3, 0.36, -0.01], scale: [0.08, 0.08, 0.05], outline: false }); }
  part(G.sph, muz, R.head, { pos: [0, -0.1, 0.34], scale: [0.2, 0.15, 0.22] });
  part(G.sph, '#111', R.head, { pos: [0, -0.04, 0.55], scale: [0.09, 0.065, 0.06], outline: false });
  R.jaw = grp(R.head, 0, -0.2, 0.12);
  part(G.sph, '#8a2230', R.jaw, { pos: [0, 0.02, 0.22], scale: [0.15, 0.06, 0.2], outline: false });
  part(G.sph, muz, R.jaw, { pos: [0, -0.04, 0.24], scale: [0.18, 0.07, 0.22] });
  for (const s of [-1, 1]) { part(G.cone, '#fff', R.jaw, { pos: [s * 0.1, 0.1, 0.38], scale: [0.03, 0.09, 0.03], outline: false }); part(G.cone, '#fff', R.head, { pos: [s * 0.1, -0.2, 0.46], scale: [0.03, 0.09, 0.03], rot: [Math.PI, 0, 0], outline: false }); }
  const leg = (x, z, par, ph0) => { const g = grp(par, x, 0, z); part(G.cap, shade, g, { pos: [0, -0.36, 0], scale: [0.16, 0.18, 0.16] }); part(G.sph, shade, g, { pos: [0, -0.7, 0.05], scale: [0.18, 0.1, 0.22] }); part(G.cone, '#eee', g, { pos: [0, -0.72, 0.25], scale: [0.025, 0.06, 0.025], rot: [Math.PI / 2, 0, 0], outline: false }); return g; };
  R.front = [-1, 1].map((s) => leg(s * 0.3, 1.1, R.rig, 0)); R.front.forEach((g) => (g.position.y = 0));
  R.hind = [-1, 1].map((s) => leg(s * 0.3, 0, R.hips, 0)); R.hind.forEach((g) => { g.position.set(g.position.x, 0.8, -0.55); });
  return R;
}
const OPEN = { roar: 0.95, chase: 0.5, dazed: 0.15, plead: 0, sneak: 0.05, grumpy: 0.1, happy: 0.2 };
export function poseChibiBear(R, st) {
  const { phase: ph = 0, amp = 0, expr = 'grumpy', rise = 0, sit = 0, spin = 0, squash = 1, droop = 0, armsOut = 0, bounce = 0 } = st;
  R.faceMat.map = bearTex(expr in BEAR_FACE ? expr : 'chase', R.base);
  R.jaw.rotation.x = (OPEN[expr] ?? 0.2) * 0.75 * (1 + 0.15 * Math.sin(ph * 2));
  const gal = Math.abs(Math.sin(ph)), lift = Math.max(rise, sit * 0.8);
  R.hips.position.y = -0.95 + amp * 0.12 * gal + bounce - 0.3 * sit + 0.0; R.tumble.rotation.x = spin;
  R.rig.rotation.x = -1.05 * lift - amp * 0.07 * Math.sin(ph * 2); R.rig.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
  R.head.rotation.x = 0.55 * droop + 0.5 * lift + amp * 0.1 * Math.sin(ph * 2 + 1);
  R.front.forEach((L, i) => { L.rotation.x = -(amp * 0.9 * Math.sin(ph + i * 0.9) + lift * 0.4 + armsOut * 1.6) ; });
  R.hind.forEach((L, i) => { L.rotation.x = -(amp * 0.9 * Math.sin(ph + Math.PI + i * 0.9)) - sit * 1.3 + lift * 0.1; });
}
