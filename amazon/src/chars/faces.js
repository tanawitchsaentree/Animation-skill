// Retro rubber-hose cartoon face library: 21 named emotions, drawn in ink on any head canvas.
// usage: drawRetro(ctx, 'smirk', cx, cy, { skin, k })  (cx,cy = centre of the face area; k = scale, 1 fits the 576x640 person head)
// Every face has an English key (emotion), a Thai label and a use hint, so the director can call faces by feeling.
const INK = '#17100d';
const strk = (x, w = 8) => { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };

function pie(x, cx, cy, w, h, o = {}) {                     // big white eye, big black pupil with a white crescent highlight, double lid line, curved lashes
  const { dx = 0, dy = 0, pw = 0.78, ph = 0.92, lash = 0, lid = 0, tilt = 0, skin = '#fffaf0', wedge = true, side = 1 } = o; w *= 1.12; h *= 1.08;
  x.save(); x.translate(cx, cy); x.rotate(tilt);
  x.beginPath(); x.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); x.fillStyle = '#fff'; x.fill();
  x.save(); x.beginPath(); x.ellipse(0, 0, w / 2 - 2, h / 2 - 2, 0, 0, 7); x.clip();
  const px = dx * w * 0.18, py = dy * h * 0.12; x.beginPath(); x.ellipse(px, py, w * pw / 2, h * ph / 2, 0, 0, 7); x.fillStyle = INK; x.fill();
  if (wedge) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px - w * pw * 0.05, py - h * ph * 0.5); x.quadraticCurveTo(px + w * pw * 0.55, py - h * ph * 0.42, px + w * pw * 0.5, py - h * ph * 0.02); x.quadraticCurveTo(px + w * pw * 0.12, py - h * ph * 0.05, px - w * pw * 0.05, py - h * ph * 0.5); x.fill(); x.beginPath(); x.ellipse(px - w * pw * 0.18, py + h * ph * 0.22, w * 0.05, h * 0.05, 0, 0, 7); x.fill(); }
  if (lid > 0) { const y0 = -h / 2 + h * lid, sl = (o.slant || 0) * w * 0.5 * side; x.fillStyle = skin; x.beginPath(); x.moveTo(-w, -h); x.lineTo(w, -h); x.lineTo(w, y0 - sl); x.lineTo(-w, y0 + sl); x.closePath(); x.fill(); x.beginPath(); x.moveTo(-w, y0 + sl); x.lineTo(w, y0 - sl); strk(x, 9); }
  x.restore();
  x.beginPath(); x.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); strk(x, 9);
  x.beginPath(); x.ellipse(0, -h * 0.02, w / 2 + 9, h / 2 + 9, 0, Math.PI * 1.15, Math.PI * 1.85); strk(x, 5);          // upper lid crease
  for (let i = 0; i < lash; i++) { const a = -Math.PI / 2 + (i - (lash - 1) / 2) * 0.62 - 0.1, r0 = [w * 0.52, h * 0.52]; x.beginPath(); x.moveTo(Math.cos(a) * r0[0], Math.sin(a) * r0[1]); x.quadraticCurveTo(Math.cos(a) * (r0[0] + 14), Math.sin(a) * (r0[1] + 22) - 4, Math.cos(a + 0.35) * (r0[0] + 26), Math.sin(a + 0.35) * (r0[1] + 30)); strk(x, 7); }
  x.restore();
}
function dot(x, cx, cy, w, h) { x.beginPath(); x.ellipse(cx, cy, w / 2, h / 2, 0, 0, 7); x.fillStyle = INK; x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx + w * 0.12, cy - h * 0.2, w * 0.1, h * 0.1, 0, 0, 7); x.fill(); }
function arcEye(x, cx, cy, w, up = true) { x.beginPath(); x.arc(cx, cy + (up ? w * 0.25 : -w * 0.25), w / 2, up ? Math.PI * 1.1 : Math.PI * 0.1, up ? Math.PI * 1.9 : Math.PI * 0.9); strk(x, 11); }
function freckles(x, cx, cy, s, n = 3) { x.fillStyle = INK; for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { x.beginPath(); x.arc(cx + sd * (100 + (i % 2) * 22 + i * 4) * s, cy + (i * 12 - 4) * s, 3.2, 0, 7); x.fill(); } }
function brow(x, cx, cy, w, ang, th = 10) { x.save(); x.translate(cx, cy); x.rotate(ang); x.beginPath(); x.moveTo(-w / 2, 0); x.quadraticCurveTo(0, -w * 0.18, w / 2, 0); strk(x, th); x.restore(); }
function teeth(x, cx, cy, w, h, rows = 1, cols = 6) { x.save(); x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, h * 0.4); x.fillStyle = '#fff'; x.fill(); x.clip(); x.lineWidth = 4; x.strokeStyle = INK; for (let i = 1; i < cols; i++) { x.beginPath(); x.moveTo(cx - w / 2 + (w * i) / cols, cy - h / 2); x.lineTo(cx - w / 2 + (w * i) / cols, cy + h / 2); x.stroke(); } for (let r = 1; r < rows; r++) { x.beginPath(); x.moveTo(cx - w / 2, cy - h / 2 + (h * r) / rows); x.lineTo(cx + w / 2, cy - h / 2 + (h * r) / rows); x.stroke(); } x.restore(); x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, h * 0.4); strk(x, 8); }
function mouth(x, type, cx, cy, w) {
  x.save(); x.translate(cx, cy);
  if (type === 'grin') { x.beginPath(); x.moveTo(-w / 2, -8); x.quadraticCurveTo(0, 18, w / 2, -8); x.quadraticCurveTo(0, 80, -w / 2, -8); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.save(); x.clip(); x.lineWidth = 4; x.strokeStyle = INK; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * w / 8, -20); x.lineTo(i * w / 8, 60); x.stroke(); } x.beginPath(); x.moveTo(-w, 18); x.lineTo(w, 18); x.stroke(); x.restore(); x.beginPath(); x.moveTo(-w / 2, -8); x.quadraticCurveTo(0, 18, w / 2, -8); x.quadraticCurveTo(0, 80, -w / 2, -8); strk(x, 8); }
  else if (type === 'smile') { x.beginPath(); x.moveTo(-w / 2, 0); x.quadraticCurveTo(0, w * 0.5, w / 2, 0); strk(x, 8); }
  else if (type === 'open') { x.beginPath(); x.moveTo(-w / 2, -6); x.quadraticCurveTo(0, 8, w / 2, -6); x.quadraticCurveTo(w * 0.42, w * 0.55, 0, w * 0.58); x.quadraticCurveTo(-w * 0.42, w * 0.55, -w / 2, -6); x.closePath(); x.fillStyle = INK; x.fill(); x.save(); x.clip(); x.fillStyle = '#e8606a'; x.beginPath(); x.ellipse(0, w * 0.5, w * 0.28, w * 0.18, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(-w * 0.2, -8, w * 0.4, 12); x.restore(); x.beginPath(); x.moveTo(-w / 2, -6); x.quadraticCurveTo(0, 8, w / 2, -6); x.quadraticCurveTo(w * 0.42, w * 0.55, 0, w * 0.58); x.quadraticCurveTo(-w * 0.42, w * 0.55, -w / 2, -6); strk(x, 8); }
  else if (type === 'laugh') { x.beginPath(); x.moveTo(-w / 2, -10); x.lineTo(w / 2, -10); x.quadraticCurveTo(w * 0.4, w * 0.62, 0, w * 0.64); x.quadraticCurveTo(-w * 0.4, w * 0.62, -w / 2, -10); x.closePath(); x.fillStyle = INK; x.fill(); x.save(); x.clip(); x.fillStyle = '#fff'; x.fillRect(-w * 0.3, -10, w * 0.6, 18); x.fillStyle = '#e8606a'; x.beginPath(); x.ellipse(0, w * 0.55, w * 0.3, w * 0.2, 0, 0, 7); x.fill(); x.restore(); x.beginPath(); x.moveTo(-w / 2, -10); x.lineTo(w / 2, -10); x.quadraticCurveTo(w * 0.4, w * 0.62, 0, w * 0.64); x.quadraticCurveTo(-w * 0.4, w * 0.62, -w / 2, -10); x.closePath(); strk(x, 8); }
  else if (type === 'tongue') { x.beginPath(); x.moveTo(-w / 2, 0); x.quadraticCurveTo(0, w * 0.45, w / 2, 0); strk(x, 8); x.beginPath(); x.moveTo(-w * 0.12, w * 0.2); x.lineTo(-w * 0.12, w * 0.6); x.quadraticCurveTo(0, w * 0.74, w * 0.12, w * 0.6); x.lineTo(w * 0.12, w * 0.2); x.fillStyle = '#e8606a'; x.fill(); strk(x, 7); }
  else if (type === 'frown') { x.beginPath(); x.moveTo(-w / 2, 12); x.quadraticCurveTo(0, -w * 0.28, w / 2, 12); strk(x, 8); }
  else if (type === 'oh') { x.beginPath(); x.ellipse(0, 14, w * 0.3, w * 0.4, 0, 0, 7); x.fillStyle = INK; x.fill(); x.fillStyle = '#e8606a'; x.beginPath(); x.ellipse(0, 30, w * 0.18, w * 0.12, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(0, 14, w * 0.3, w * 0.4, 0, 0, 7); strk(x, 8); }
  else if (type === 'smirk') { x.beginPath(); x.moveTo(-w / 2, 6); x.quadraticCurveTo(-w * 0.1, 22, w * 0.2, 6); x.quadraticCurveTo(w * 0.42, -10, w / 2, -16); strk(x, 8); }
  else if (type === 'grit') { teeth(x, 0, 14, w, w * 0.34, 2, 6); }
  else if (type === 'kiss') { x.beginPath(); x.moveTo(-w * 0.16, 6); x.quadraticCurveTo(0, -6, w * 0.16, 6); x.quadraticCurveTo(0, 26, -w * 0.16, 6); x.fillStyle = '#e8606a'; x.fill(); strk(x, 7); }
  else if (type === 'lips') { x.beginPath(); x.ellipse(0, 8, w * 0.34, w * 0.14, 0, 0, 7); x.fillStyle = '#f4a6a6'; x.fill(); strk(x, 8); x.beginPath(); x.moveTo(-w * 0.34, 8); x.lineTo(w * 0.34, 8); strk(x, 5); }
  else if (type === 'mustache') { teeth(x, 0, 22, w * 0.8, w * 0.24, 1, 6); x.beginPath(); x.moveTo(0, -14); x.bezierCurveTo(-w * 0.2, -34, -w * 0.62, -20, -w * 0.62, 6); x.bezierCurveTo(-w * 0.4, -6, -w * 0.15, -4, 0, 2); x.bezierCurveTo(w * 0.15, -4, w * 0.4, -6, w * 0.62, 6); x.bezierCurveTo(w * 0.62, -20, w * 0.2, -34, 0, -14); x.fillStyle = INK; x.fill(); }
  x.restore();
}
// ---- the library. eyes: [kind, params]; keys are emotions, label_th is what the director says.
export const RETRO = {
  grin:      { th: 'ยิ้มกว้าง ตื่นเต้น', use: 'ดีใจ/เห็นของดี', eyes: ['pie', { w: 98, h: 124, dx: 0.5, dy: -0.2 }], mouth: ['grin', 150] },
  content:   { th: 'สุขสงบ', use: 'เดินสบายๆ/ตอนเปิดเรื่อง', eyes: ['dot', { w: 28, h: 46 }], mouth: ['smile', 120], freckles: 1 },
  laugh:     { th: 'หัวเราะ', use: 'ขำ/โล่งอก', eyes: ['pie', { w: 80, h: 100, lash: 3, dx: 0.3 }], mouth: ['open', 100] },
  delight:   { th: 'ดีใจสุดขีด', use: 'สำเร็จ/รอด', eyes: ['pie', { w: 100, h: 130, dy: -0.5 }], mouth: ['laugh', 110] },
  angry:     { th: 'โกรธขบฟัน', use: 'โมโห/ข่มขู่', eyes: ['pie', { w: 92, h: 100, lid: 0.42, slant: 0.5, dx: 0.2 }], mouth: ['grit', 150], brow: -0.45 },
  shy:       { th: 'เขินอาย', use: 'อาย/ประหม่าเบาๆ', eyes: ['pie', { w: 60, h: 80, dx: -0.3, dy: 0.3 }], mouth: ['kiss', 100], freckles: 1 },
  cheer:     { th: 'ร่าเริง', use: 'ตื่นตัว/สนุก', eyes: ['pie', { w: 92, h: 100, pw: 0.4, ph: 0.5, wedge: false }], mouth: ['open', 110] },
  coy:       { th: 'อ้อนๆ', use: 'ขอร้อง/น่าสงสาร', eyes: ['pie', { w: 76, h: 96, lash: 3, dy: -0.3 }], mouth: ['lips', 130] },
  cheeky:    { th: 'กวนๆ', use: 'มั่นใจ/ท้าทาย', eyes: ['pie', { w: 96, h: 104, lid: 0.3, dx: 0.6 }], mouth: ['smile', 140] },
  lovely:    { th: 'น่ารัก', use: 'อ่อนโยน/ดีใจเล็กๆ', eyes: ['pie', { w: 80, h: 104, lash: 3 }], mouth: ['smile', 150] },
  smirk:     { th: 'ยิ้มเยาะ', use: 'รู้ทัน/สะใจ', eyes: ['pie', { w: 70, h: 70, lid: 0.45, dx: 0.7 }], mouth: ['smirk', 130] },
  silly:     { th: 'ทะเล้น', use: 'ตลก/กวนประสาท', eyes: ['pie', { w: 84, h: 92, dx: 0.7, dy: -0.5 }, { dx: -0.7, dy: 0.5 }], mouth: ['tongue', 130] },
  zany:      { th: 'บ้าๆ บอๆ', use: 'ตื่นตระหนกแบบตลก', eyes: ['pie', { w: 90, h: 96, dx: 0.9, dy: -0.8 }, { dx: -0.9, dy: -0.8 }], mouth: ['laugh', 100] },
  sad:       { th: 'เศร้า', use: 'หมดหวัง/ผิดหวัง', eyes: ['dot', { w: 26, h: 40 }], mouth: ['frown', 80], brow: 0.35, sadBrow: 1 },
  sweet:     { th: 'อ่อนหวาน', use: 'ผ่อนคลาย/ซึ้ง', eyes: ['pie', { w: 66, h: 82, dy: -0.2 }], mouth: ['smile', 90] },
  stunned:   { th: 'ตกตะลึง', use: 'เจอหมี/ช็อก', eyes: ['pie', { w: 62, h: 140, pw: 0.8, ph: 0.9, dx: 0.3 }], mouth: ['oh', 80] },
  wink:      { th: 'ขยิบตา', use: 'ซื้อใจ/มีแผน', eyes: ['pie+arc', { w: 90, h: 104 }], mouth: ['grin', 110] },
  nervous:   { th: 'ประหม่า', use: 'กลัวๆ กล้าๆ', eyes: ['pie', { w: 88, h: 100, pw: 0.35, ph: 0.4, wedge: false }], mouth: ['grit', 120], sweat: 1 },
  cackle:    { th: 'ขำก๊าก', use: 'ขำจนตัวโยน', eyes: ['arc', { w: 70 }], mouth: ['laugh', 120] },
  gentleman: { th: 'สุภาพบุรุษ', use: 'ผู้ใหญ่ใจดี/นายสถานี', eyes: ['pie', { w: 80, h: 100 }], mouth: ['mustache', 170] },
  scared:    { th: 'กลัวลนลาน', use: 'หมีพุ่งมา', eyes: ['pie', { w: 94, h: 120, pw: 0.28, ph: 0.34, wedge: false }], mouth: ['grit', 130], sweat: 1 },
};
export const RETRO_NAMES = Object.keys(RETRO);
export function drawRetro(x, name, cx, cy, { skin = '#fffaf0', k = 1 } = {}) {
  const f = RETRO[name]; if (!f) return false; x.save(); x.translate(cx, cy); x.scale(k, k);
  const [kind, p, p2] = f.eyes, ex = 92, ey = -30;
  const eye = (side, o) => { if (kind === 'pie') pie(x, side * ex, ey, o.w, o.h, { ...o, side, skin, dx: (o.dx || 0) * (o.mirror === false ? 1 : 1) }); else if (kind === 'dot') dot(x, side * ex * 0.85, ey + 10, o.w, o.h); else if (kind === 'arc') arcEye(x, side * ex, ey, o.w, true); };
  if (kind === 'pie+arc') { pie(x, -ex, ey, p.w, p.h, { skin, dx: 0.3 }); arcEye(x, ex, ey, 80, true); }
  else { eye(-1, { ...p }); eye(1, { ...p, ...(p2 || {}) }); }
  if (f.brow !== undefined) { brow(x, -ex, ey - 78, 70, f.sadBrow ? -f.brow : f.brow, 12); brow(x, ex, ey - 78, 70, f.sadBrow ? f.brow : -f.brow, 12); }
  if (f.freckles) freckles(x, 0, 60, 1);
  x.beginPath(); x.arc(0, 40, 5, 0, 7); strk(x, 5);                       // tiny nose dot
  mouth(x, f.mouth[0], 0, 100, f.mouth[1]);
  if (f.sweat) { x.fillStyle = '#9fd8ff'; x.beginPath(); x.moveTo(190, -80); x.quadraticCurveTo(225, -30, 190, 6); x.quadraticCurveTo(155, -30, 190, -80); x.fill(); strk(x, 5); }
  x.restore(); return true;
}
