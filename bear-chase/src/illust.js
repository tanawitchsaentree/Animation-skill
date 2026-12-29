// Graphic-novel painters: pink/blue/peach palette, ink contour, hatching, stipple, paper grain.
import { PAL as P, rngf, cvs, path, blob, ink, inkPoly, hatch, stipple, grain } from './brush.js';

export function paintPortrait(seed = 1) {
  const W = 1000, H = 1300, c = cvs(W, H), x = c.getContext('2d'), r = rngf(seed * 77 + 3);
  const face = () => { x.beginPath(); x.moveTo(500, 250); x.bezierCurveTo(780, 250, 800, 560, 760, 760); x.bezierCurveTo(730, 930, 640, 1020, 500, 1034); x.bezierCurveTo(360, 1020, 270, 930, 240, 760); x.bezierCurveTo(200, 560, 220, 250, 500, 250); x.closePath(); };
  // jacket + collar
  path(x, [[60, 1300], [120, 1120], [330, 1040], [670, 1040], [880, 1120], [940, 1300]]); x.fillStyle = P.yellow; x.fill();
  hatch(x, () => path(x, [[60, 1300], [120, 1120], [330, 1040], [670, 1040], [880, 1120], [940, 1300]]), { ang: 0.9, gap: 14, lw: 3.4, col: P.yellowD, a: 0.7, box: [0, 1000, 1000, 1300], r });
  inkPoly(x, [[60, 1300], [120, 1120], [330, 1040], [670, 1040], [880, 1120], [940, 1300]], 9, r);
  // neck
  path(x, [[400, 960], [600, 960], [630, 1090], [370, 1090]]); x.fillStyle = P.pinkD; x.fill();
  // ears
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(500 + s * 282, 700, 52, 78, 0, 0, 7); x.fillStyle = P.pink; x.fill(); ink(x, blob(500 + s * 282, 700, 52, 78, 24, r, 0.02).concat([[500 + s * 282 + 52, 700]]), 8, r, P.ink, false); }
  // face
  face(); const g = x.createLinearGradient(240, 300, 780, 900); g.addColorStop(0, '#f6bcb4'); g.addColorStop(0.6, P.pink); g.addColorStop(1, '#e58690'); x.fillStyle = g; x.fill();
  hatch(x, face, { ang: 0.7, gap: 15, lw: 2.8, col: P.pinkD, a: 0.4, box: [560, 300, 800, 1040], r });
  stipple(x, face, { n: 500, col: P.pinkD, box: [250, 560, 760, 900], r, p: (px, py) => (py > 760 ? 0.9 : 0.3) });
  // cheeks blush
  for (const s of [-1, 1]) { x.fillStyle = 'rgba(224,80,110,.28)'; x.beginPath(); x.ellipse(500 + s * 175, 830, 70, 44, 0, 0, 7); x.fill(); }
  // hair + beanie
  const tuft = (px, py, dx, dy) => { x.beginPath(); x.moveTo(px - 26, py); x.quadraticCurveTo(px + dx * 0.5, py + dy * 0.2, px + dx, py + dy); x.quadraticCurveTo(px + dx * 0.4, py + dy * 0.6, px + 30, py); x.closePath(); x.fillStyle = P.yellow; x.fill(); ink(x, [[px - 26, py], [px + dx, py + dy]], 6, r); };
  for (let i = 0; i < 9; i++) tuft(260 + i * 60, 520, (r() - 0.5) * 50, 70 + r() * 50);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tuft(500 + s * (270 - i * 10), 560 + i * 45, s * (28 + r() * 20), 50 + r() * 30);
  const cap = () => { x.beginPath(); x.moveTo(170, 540); x.bezierCurveTo(130, 260, 330, 120, 500, 118); x.bezierCurveTo(670, 120, 870, 260, 830, 540); x.bezierCurveTo(700, 500, 300, 500, 170, 540); x.closePath(); };
  cap(); x.fillStyle = P.coral; x.fill(); hatch(x, cap, { ang: 1.45, gap: 11, lw: 3.2, col: P.coralD, a: 0.65, box: [120, 100, 880, 560], r }); hatch(x, cap, { ang: 0.3, gap: 16, lw: 2.5, col: P.coralD, a: 0.4, box: [600, 100, 880, 560], r });
  x.save(); cap(); x.clip(); x.strokeStyle = P.coralD; x.lineWidth = 4; x.globalAlpha = 0.7; for (let i = 0; i < 17; i++) { x.beginPath(); x.moveTo(190 + i * 38, 140); x.lineTo(176 + i * 40, 520); x.stroke(); } x.restore();
  inkPoly(x, [[170, 540], [130, 380], [250, 190], [500, 118], [750, 190], [870, 380], [830, 540]], 9, r);
  const band = () => { x.beginPath(); x.moveTo(150, 470); x.bezierCurveTo(330, 436, 670, 436, 850, 470); x.lineTo(842, 560); x.bezierCurveTo(670, 526, 330, 526, 158, 560); x.closePath(); };
  band(); x.fillStyle = P.cream; x.fill(); hatch(x, band, { ang: 1.5, gap: 18, lw: 4, col: P.peach, a: 0.9, box: [100, 420, 900, 600], r }); inkPoly(x, [[150, 470], [330, 446], [670, 446], [850, 470], [842, 560], [670, 530], [330, 530], [158, 560]], 8, r);
  x.beginPath(); x.arc(500, 108, 62, 0, 7); x.fillStyle = P.cream; x.fill(); ink(x, blob(500, 108, 62, 62, 28, r, 0.03).concat([[562, 108]]), 8, r, P.ink, false); hatch(x, () => { x.beginPath(); x.arc(500, 108, 62, 0, 7); }, { ang: 0.8, gap: 9, lw: 2.4, col: P.peach, a: 0.9, box: [430, 40, 570, 180], r });
  // eyes (wide, tearing)
  const eyes = [[372, 720], [628, 720]];
  for (const [ex, ey] of eyes) {
    x.beginPath(); x.ellipse(ex, ey, 88, 98, 0, 0, 7); x.fillStyle = '#f6f2ea'; x.fill();
    hatch(x, () => { x.beginPath(); x.ellipse(ex, ey, 88, 98, 0, 0, 7); }, { ang: 1.2, gap: 10, lw: 2.2, col: P.blueL, a: 0.7, box: [ex - 90, ey - 100, ex + 90, ey - 20], r });
    x.beginPath(); x.arc(ex + (ex < 500 ? 14 : -14), ey + 6, 50, 0, 7); x.fillStyle = P.blue; x.fill(); hatch(x, () => { x.beginPath(); x.arc(ex + (ex < 500 ? 14 : -14), ey + 6, 50, 0, 7); }, { ang: 0.5, gap: 8, lw: 2.4, col: P.blueD, a: 0.8, box: [ex - 60, ey - 50, ex + 60, ey + 60], r });
    x.beginPath(); x.arc(ex + (ex < 500 ? 14 : -14), ey + 6, 20, 0, 7); x.fillStyle = P.ink; x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + (ex < 500 ? 4 : -24), ey - 14, 11, 0, 7); x.fill();
    ink(x, blob(ex, ey, 88, 98, 40, r, 0.015).concat([[ex + 88, ey]]), 9, r, P.ink, false);
    ink(x, [[ex - 96, ey - 40], [ex, ey - 108], [ex + 96, ey - 40]], 11, r);
    // tear
    ink(x, [[ex + (ex < 500 ? -50 : 50), ey + 88], [ex + (ex < 500 ? -64 : 64), ey + 150], [ex + (ex < 500 ? -60 : 60), ey + 200]], 11, r, '#a9cdf5', false);
    x.fillStyle = '#a9cdf5'; x.beginPath(); x.ellipse(ex + (ex < 500 ? -60 : 60), ey + 218, 11, 17, 0, 0, 7); x.fill(); x.strokeStyle = P.ink; x.lineWidth = 3; x.stroke();
    // glasses rim
    ink(x, blob(ex, ey, 126, 128, 48, r, 0.01).concat([[ex + 126, ey]]), 7, r, '#3a2a40', false);
  }
  ink(x, [[498, 720], [502, 720]], 9, r, '#3a2a40', false);
  // brows: raised, inner ends high (fear)
  ink(x, [[268, 590], [350, 548], [446, 520]], 16, r); ink(x, [[732, 590], [650, 548], [554, 520]], 16, r);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ink(x, [[500 + s * (120 + i * 8), 400 + i * 28], [500 + s * 4, 392 + i * 28 + 8], [500 - s * 90, 400 + i * 28]].slice(0, 2), 5, r);
  // nose
  ink(x, [[500, 770], [478, 860], [452, 892], [500, 906], [548, 892]], 8, r); hatch(x, () => path(x, [[500, 780], [560, 880], [500, 910], [480, 860]]), { ang: 0.6, gap: 9, lw: 2.6, col: P.pinkD, a: 0.8, box: [450, 770, 570, 920], r });
  // mouth: screaming
  const mouth = () => { x.beginPath(); x.moveTo(380, 944); x.bezierCurveTo(400, 1000, 600, 1000, 620, 944); x.bezierCurveTo(600, 920, 400, 920, 380, 944); x.closePath(); };
  x.beginPath(); x.moveTo(372, 946); x.bezierCurveTo(380, 1066, 620, 1066, 628, 946); x.bezierCurveTo(580, 918, 420, 918, 372, 946); x.closePath(); x.fillStyle = '#3a1830'; x.fill();
  x.save(); x.clip(); x.fillStyle = '#e8608a'; x.beginPath(); x.ellipse(500, 1060, 80, 46, 0, 0, 7); x.fill(); x.fillStyle = P.cream; x.fillRect(400, 930, 200, 36); x.strokeStyle = P.ink; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(400 + i * 40, 930); x.lineTo(400 + i * 40, 966); x.stroke(); } x.restore();
  ink(x, [[372, 946], [380, 1040], [440, 1070], [560, 1070], [620, 1040], [628, 946], [500, 920], [372, 946]], 9, r, P.ink, false);
  for (const s of [-1, 1]) { ink(x, [[500 + s * 160, 900], [500 + s * 186, 960], [500 + s * 168, 1010]], 6, r); }
  // freckles
  stipple(x, face, { n: 70, col: '#a24b5c', rmin: 2, rmax: 3.4, a: 0.7, box: [300, 770, 700, 880], r });
  grain(x, W, H, r);
  return c;
}

export function paintBearHead(seed = 1, mood = 'roar') {
  const W = 1100, H = 1000, c = cvs(W, H), x = c.getContext('2d'), r = rngf(seed * 91 + 5);
  const fur = (cx, cy, rx, ry, n) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * 6.2832, k = 1 + (i % 2 ? 0.06 + r() * 0.04 : 0); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
  for (const s of [-1, 1]) { const ex = 550 + s * 320, ey = 190; x.beginPath(); x.arc(ex, ey, 110, 0, 7); x.fillStyle = P.navy; x.fill(); inkPoly(x, blob(ex, ey, 110, 110, 30, r, 0.03), 9, r); x.beginPath(); x.arc(ex, ey + 6, 58, 0, 7); x.fillStyle = P.pinkD; x.fill(); hatch(x, () => { x.beginPath(); x.arc(ex, ey + 6, 58, 0, 7); }, { ang: 0.8, gap: 8, lw: 2.4, col: P.coralD, a: 0.8, box: [ex - 60, ey - 50, ex + 60, ey + 70], r }); }
  const head = () => path(x, fur(550, 530, 410, 370, 38));
  head(); x.fillStyle = P.navy; x.fill();
  hatch(x, head, { ang: 1.1, gap: 14, lw: 3.4, col: P.blue, a: 0.55, box: [140, 160, 960, 900], r, cross: true });
  hatch(x, head, { ang: 0.4, gap: 20, lw: 3, col: '#0e0f2c', a: 0.5, box: [600, 160, 960, 900], r });
  stipple(x, head, { n: 700, col: P.blueL, a: 0.5, box: [140, 160, 960, 400], r, p: (px, py) => 1 - (py - 160) / 240 });
  inkPoly(x, fur(550, 530, 410, 370, 38), 10, r);
  // muzzle
  const muz = () => { x.beginPath(); x.ellipse(550, 700, 250, 190, 0, 0, 7); };
  muz(); x.fillStyle = '#efc9a4'; x.fill(); hatch(x, muz, { ang: 0.7, gap: 10, lw: 2.6, col: P.pink, a: 0.7, box: [300, 520, 800, 900], r }); ink(x, blob(550, 700, 250, 190, 50, r, 0.015).concat([[800, 700]]), 8, r, P.ink, false);
  // mouth open
  x.beginPath(); x.moveTo(380, 760); x.bezierCurveTo(420, 960, 680, 960, 720, 760); x.bezierCurveTo(660, 720, 440, 720, 380, 760); x.closePath(); x.fillStyle = '#34122e'; x.fill();
  x.save(); x.clip(); x.fillStyle = '#e8608a'; x.beginPath(); x.ellipse(550, 940, 120, 70, 0, 0, 7); x.fill(); x.restore();
  ink(x, [[380, 760], [420, 900], [550, 960], [680, 900], [720, 760], [550, 722], [380, 760]], 10, r, P.ink, false);
  const fang = (px, py, d) => { x.beginPath(); x.moveTo(px - 24, py); x.lineTo(px + 24, py); x.lineTo(px, py + d); x.closePath(); x.fillStyle = P.cream; x.fill(); ink(x, [[px - 24, py], [px, py + d], [px + 24, py]], 6, r, P.ink, false); };
  fang(450, 752, 80); fang(650, 752, 80); fang(520, 740, 40); fang(580, 740, 40);
  // nose
  x.beginPath(); x.ellipse(550, 620, 96, 62, 0, 0, 7); x.fillStyle = '#10112b'; x.fill(); x.fillStyle = 'rgba(160,180,255,.5)'; x.beginPath(); x.ellipse(520, 600, 30, 14, -0.2, 0, 7); x.fill(); ink(x, blob(550, 620, 96, 62, 36, r, 0.02).concat([[646, 620]]), 8, r, P.ink, false);
  // eyes + brows
  for (const s of [-1, 1]) { const ex = 550 + s * 190, ey = 440; x.beginPath(); x.ellipse(ex, ey, 62, 46, s * 0.2, 0, 7); x.fillStyle = P.yellow; x.fill(); hatch(x, () => { x.beginPath(); x.ellipse(ex, ey, 62, 46, s * 0.2, 0, 7); }, { ang: 1.3, gap: 8, lw: 2.2, col: P.yellowD, a: 0.8, box: [ex - 70, ey - 50, ex + 70, ey + 50], r });
    x.fillStyle = P.ink; x.beginPath(); x.ellipse(ex - s * 6, ey + 2, 14, 30, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - s * 12, ey - 10, 6, 0, 7); x.fill();
    ink(x, blob(ex, ey, 62, 46, 30, r, 0.015).concat([[ex + 62, ey]]), 8, r, P.ink, false);
    x.beginPath(); x.moveTo(ex - s * 90, ey - 78); x.lineTo(ex + s * 80, ey - 20); x.lineTo(ex + s * 70, ey - 62); x.closePath(); x.fillStyle = P.ink; x.fill(); }
  grain(x, W, H, r);
  return c;
}

export function paintFigure(seed = 1) {   // small full-body Ben for wide shots
  const W = 360, H = 640, c = cvs(W, H), x = c.getContext('2d'), r = rngf(seed * 13 + 1);
  for (const s of [-1, 1]) { ink(x, [[180 + s * 26, 380], [180 + s * 44, 500], [180 + s * 40, 600]], 12, r, P.ink, false); x.fillStyle = '#7a3f2e'; x.beginPath(); x.ellipse(180 + s * 52, 612, 38, 16, 0, 0, 7); x.fill(); ink(x, blob(180 + s * 52, 612, 38, 16, 18, r, 0.04).concat([[180 + s * 52 + 38, 612]]), 5, r, P.ink, false); }
  const body = () => { x.beginPath(); x.moveTo(180, 220); x.bezierCurveTo(300, 220, 306, 380, 250, 420); x.bezierCurveTo(210, 440, 150, 440, 110, 420); x.bezierCurveTo(54, 380, 60, 220, 180, 220); x.closePath(); };
  body(); x.fillStyle = P.yellow; x.fill(); hatch(x, body, { ang: 0.9, gap: 10, lw: 2.8, col: P.yellowD, a: 0.7, box: [50, 220, 310, 440], r }); ink(x, blob(180, 330, 124, 108, 40, r, 0.02).concat([[304, 330]]), 7, r, P.ink, false);
  for (const s of [-1, 1]) ink(x, [[180 + s * 112, 260], [180 + s * 150, 340], [180 + s * 138, 420]], 9, r);
  x.beginPath(); x.ellipse(180, 130, 92, 98, 0, 0, 7); x.fillStyle = P.pink; x.fill(); hatch(x, () => { x.beginPath(); x.ellipse(180, 130, 92, 98, 0, 0, 7); }, { ang: 0.7, gap: 9, lw: 2.4, col: P.pinkD, a: 0.6, box: [180, 40, 280, 230], r }); ink(x, blob(180, 130, 92, 98, 44, r, 0.015).concat([[272, 130]]), 7, r, P.ink, false);
  x.beginPath(); x.moveTo(84, 118); x.bezierCurveTo(70, 20, 290, 20, 276, 118); x.bezierCurveTo(220, 100, 140, 100, 84, 118); x.closePath(); x.fillStyle = P.coral; x.fill(); inkPoly(x, [[84, 118], [100, 50], [180, 28], [260, 50], [276, 118]], 6, r);
  for (const s of [-1, 1]) { x.fillStyle = '#f6f2ea'; x.beginPath(); x.ellipse(180 + s * 34, 140, 20, 24, 0, 0, 7); x.fill(); x.fillStyle = P.ink; x.beginPath(); x.arc(180 + s * 34 + 4, 144, 10, 0, 7); x.fill(); ink(x, [[180 + s * 14, 100], [180 + s * 34, 94], [180 + s * 58, 106]], 5, r); }
  ink(x, [[150, 196], [180, 214], [210, 196]], 5, r);
  grain(x, W, H, r);
  return c;
}

export function paintSky(seed = 1) {
  const W = 1400, H = 1920, c = cvs(W, H), x = c.getContext('2d'), r = rngf(seed + 40);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a6fc4'); g.addColorStop(0.35, '#a98fd0'); g.addColorStop(0.62, '#f09aa8'); g.addColorStop(0.85, '#f7bc96'); g.addColorStop(1, '#f9d7b0'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const y = 200 + i * 62 + r() * 30; x.strokeStyle = `rgba(255,235,220,${0.12 + r() * 0.12})`; x.lineWidth = 3 + r() * 5; x.beginPath(); x.moveTo(r() * W * 0.6, y); x.bezierCurveTo(W * 0.3, y - 30, W * 0.6, y + 30, W * (0.6 + r() * 0.4), y + (r() - 0.5) * 40); x.stroke(); }
  x.beginPath(); x.arc(980, 1180, 150, 0, 7); x.fillStyle = P.cream; x.fill(); hatch(x, () => { x.beginPath(); x.arc(980, 1180, 150, 0, 7); }, { ang: 0.9, gap: 12, lw: 3, col: P.peach, a: 0.9, box: [820, 1020, 1140, 1340], r }); ink(x, blob(980, 1180, 150, 150, 50, r, 0.01).concat([[1130, 1180]]), 5, r, '#c97a7a', false);
  stipple(x, () => x.rect(0, 0, W, H), { n: 1800, col: '#ffffff', a: 0.35, box: [0, 0, W, 900], r, p: (px, py) => 1 - py / 900 });
  grain(x, W, H, r); return c;
}
export function paintForest(layer, seed = 1) {   // layer 0 far (pale pink-blue), 1 mid (blue), 2 near (navy)
  const W = 1400, H = 1920, c = cvs(W, H), x = c.getContext('2d'), r = rngf(seed * 31 + layer * 7);
  const tones = [['#f2b7b4', '#e69aa8', '#c97b98'], ['#8aa2dc', '#6a86cf', '#4a62b4'], ['#2c3170', '#232859', '#1a1d44']][layer], base = [1220, 1330, 1650][layer], n = [9, 6, 2][layer], size = [320, 480, 520][layer];
  const ground = () => path(x, [[0, base], [W, base - 20], [W, H], [0, H]]);
  if (layer < 2) { ground(); x.fillStyle = tones[0]; x.fill(); hatch(x, ground, { ang: 0.05, gap: 14 - layer * 2, lw: 3, col: tones[2], a: 0.5, box: [0, base - 40, W, H], r }); }
  for (let i = 0; i < n; i++) {
    const cx = layer === 2 ? [0.06, 0.94][i] * W : (i + 0.5) / n * W + (r() - 0.5) * 120, bw = size * (0.65 + r() * 0.5), bh = bw * (2.2 + r() * 0.8), tiers = 5 + layer;
    const tw = bw * 0.1; path(x, [[cx - tw, base + 30], [cx - tw * 0.7, base - bh * 0.4], [cx + tw * 0.7, base - bh * 0.4], [cx + tw, base + 30]]); x.fillStyle = tones[2]; x.fill();
    for (let t = 0; t < tiers; t++) {
      const k = t / (tiers - 1), yb = base - bh * (0.18 + k * 0.7) , w = bw * (1 - k * 0.78), h = bh * 0.2;
      const pts = [[cx, yb - h]]; const m = 7; for (let j = 0; j <= m; j++) pts.push([cx + w * (j / m * 2 - 1) * 0.5, yb + (j % 2 ? 14 : -6) + r() * 8]);
      const tier = () => path(x, pts); tier(); x.fillStyle = tones[t % 2]; x.fill();
      hatch(x, tier, { ang: 1.2, gap: 12 - layer * 2, lw: 2.8, col: tones[2], a: 0.55, box: [cx - w, yb - h, cx + w, yb + 20], r });
      hatch(x, tier, { ang: 0.5, gap: 18, lw: 2.5, col: layer === 2 ? '#0d0f2b' : tones[2], a: 0.5, box: [cx, yb - h, cx + w, yb + 20], r });
      inkPoly(x, pts, 3.5 + layer * 1.6, r, layer === 0 ? '#9a5a86' : P.ink);
    }
  }
  grain(x, W, H, r, 0.05); return c;
}

// ---- equirect face textures for the 3D heads (front of the sphere is at x = 256)
const eyeInk = (x, cx, cy, kind, s, r) => {
  const E = (rx, ry) => blob(cx, cy, rx, ry, 36, r, 0.012).concat([[cx + rx, cy]]);
  if (kind === 'wide') { x.beginPath(); x.ellipse(cx, cy, 36, 42, 0, 0, 7); x.fillStyle = '#f6f2ea'; x.fill(); x.fillStyle = P.blue; x.beginPath(); x.arc(cx + s * 5, cy + 4, 21, 0, 7); x.fill(); x.fillStyle = P.ink; x.beginPath(); x.arc(cx + s * 5, cy + 4, 9, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + s * 1, cy - 6, 5, 0, 7); x.fill(); ink(x, E(36, 42), 5, r, P.ink, false); ink(x, [[cx - 36, cy - 18], [cx, cy - 46], [cx + 36, cy - 18]], 6, r); }
  else if (kind === 'squeeze') { ink(x, [[cx - s * 26, cy - 20], [cx + s * 24, cy], [cx - s * 26, cy + 20]], 7, r); }
  else if (kind === 'arc') { ink(x, [[cx - 28, cy + 8], [cx, cy - 12], [cx + 28, cy + 8]], 7, r); }
  else if (kind === 'half') { x.beginPath(); x.ellipse(cx, cy + 6, 30, 22, 0, 0, Math.PI); x.fillStyle = '#f6f2ea'; x.fill(); x.fillStyle = P.blue; x.beginPath(); x.arc(cx - s * 4, cy + 12, 12, 0, 7); x.fill(); ink(x, [[cx - 32, cy + 4], [cx + 32, cy + 4]], 7, r); ink(x, [[cx - 30, cy + 8], [cx, cy + 30], [cx + 30, cy + 8]], 4, r); }
  else if (kind === 'spiral') { const pts = []; for (let a = 0; a < 16; a += 0.4) pts.push([cx + Math.cos(a) * a * 2.1, cy + Math.sin(a) * a * 2.1]); ink(x, pts, 4, r, P.ink, false); }
  else { x.beginPath(); x.ellipse(cx, cy, 30, 36, 0, 0, 7); x.fillStyle = '#f6f2ea'; x.fill(); x.fillStyle = P.blue; x.beginPath(); x.arc(cx + s * 8, cy + 2, 16, 0, 7); x.fill(); x.fillStyle = P.ink; x.beginPath(); x.arc(cx + s * 8, cy + 2, 7, 0, 7); x.fill(); ink(x, E(30, 36), 5, r, P.ink, false); }
};
const BEN = { happy: ['arc', -0.15, 'grin'], look: ['open', -0.25, 'wavy'], shock: ['wide', 0.18, 'O'], scream: ['squeeze', 0.45, 'scream'], relief: ['half', 0.3, 'sigh'] };
export function paintBenFace(name) {
  const [k, tilt, mk] = BEN[name] || BEN.happy, c = cvs(1024, 512), x = c.getContext('2d'), r = rngf(name.length * 17 + 3);
  const g = x.createLinearGradient(0, 100, 512, 420); g.addColorStop(0, '#f6bcb4'); g.addColorStop(0.55, P.pink); g.addColorStop(1, '#e58690'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  stipple(x, () => x.rect(0, 0, 1024, 512), { n: 500, col: P.pinkD, a: 0.4, box: [120, 200, 400, 380], r });
  x.fillStyle = 'rgba(224,80,110,.3)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(256 + s * 100, 308, 34, 20, 0, 0, 7); x.fill(); }
  for (const s of [-1, 1]) { const ex = 256 + s * 64, ey = 262; eyeInk(x, ex, ey, k, s, r); ink(x, [[ex - s * 34 - 20, ey - 56 + (s > 0 ? 0 : 0)], [ex, ey - 62 - tilt * 14 * s], [ex + s * 34 + 20, ey - 54 + tilt * 30 * s]], 8, r);
    if (name === 'scream' || name === 'shock') { ink(x, [[ex + s * 8, ey + 44], [ex + s * 12, ey + 80]], 6, r, '#a9cdf5', false); } }
  ink(x, [[256, 280], [250, 318], [238, 330], [262, 336]], 5, r);
  const mx = 256, my = 372;
  if (mk === 'scream') { x.beginPath(); x.ellipse(mx, my + 10, 36, 44, 0, 0, 7); x.fillStyle = '#3a1830'; x.fill(); x.fillStyle = '#e8608a'; x.beginPath(); x.ellipse(mx, my + 36, 20, 12, 0, 0, 7); x.fill(); x.fillStyle = P.cream; x.fillRect(mx - 28, my - 28, 56, 12); ink(x, blob(mx, my + 10, 36, 44, 30, r, 0.01).concat([[mx + 36, my + 10]]), 6, r, P.ink, false); }
  else if (mk === 'O') { x.beginPath(); x.ellipse(mx, my + 6, 16, 22, 0, 0, 7); x.fillStyle = '#3a1830'; x.fill(); ink(x, blob(mx, my + 6, 16, 22, 20, r, 0.01).concat([[mx + 16, my + 6]]), 5, r, P.ink, false); }
  else if (mk === 'grin') { x.beginPath(); x.moveTo(mx - 38, my - 8); x.quadraticCurveTo(mx, my + 52, mx + 38, my - 8); x.closePath(); x.fillStyle = '#3a1830'; x.fill(); x.fillStyle = P.cream; x.fillRect(mx - 28, my - 6, 56, 11); ink(x, [[mx - 38, my - 8], [mx, my + 40], [mx + 38, my - 8], [mx - 38, my - 8]], 5, r, P.ink, false); }
  else if (mk === 'wavy') { ink(x, [[mx - 28, my], [mx - 12, my - 10], [mx + 4, my + 10], [mx + 30, my - 4]], 5, r); }
  else { x.beginPath(); x.ellipse(mx, my + 4, 14, 10, 0, 0, 7); x.fillStyle = '#3a1830'; x.fill(); ink(x, blob(mx, my + 4, 14, 10, 16, r, 0.01).concat([[mx + 14, my + 4]]), 4, r, P.ink, false); }
  return c;
}
const BEARF = { chase: ['open', 0.5], roar: ['squeeze', 0.5], dazed: ['spiral', -0.1], plead: ['wide', -0.5], sneak: ['half', 0.3], grumpy: ['half', 0.35], happy: ['arc', -0.1] };
export function paintBearFace(name, base) {
  const [k, tilt] = BEARF[name] || BEARF.chase, c = cvs(1024, 512), x = c.getContext('2d'), r = rngf(name.length * 29 + 5), polar = base === '#f1efe8';
  x.fillStyle = polar ? '#f6f0e6' : '#2b3070'; x.fillRect(0, 0, 1024, 512);
  const all = () => x.rect(0, 0, 1024, 512);
  hatch(x, all, { ang: 1.1, gap: 12, lw: 2.8, col: polar ? '#c9bfd8' : P.blue, a: 0.5, box: [0, 0, 1024, 512], r });
  for (const s of [-1, 1]) { const ex = 256 + s * 78, ey = 214; if (k === 'open') { x.fillStyle = P.yellow; x.beginPath(); x.ellipse(ex, ey, 30, 24, s * 0.2, 0, 7); x.fill(); x.fillStyle = P.ink; x.beginPath(); x.ellipse(ex - s * 4, ey, 8, 18, 0, 0, 7); x.fill(); ink(x, blob(ex, ey, 30, 24, 24, r, 0.01).concat([[ex + 30, ey]]), 5, r, P.ink, false); } else eyeInk(x, ex, ey, k, s, r);
    ink(x, [[ex - s * 36, ey - 46 - tilt * 20 * s], [ex + s * 30, ey - 26 + tilt * 20 * s]], 11, r); }
  return c;
}

export function paintFloor() {
  const W = 1024, H = 1024, c = cvs(W, H), x = c.getContext('2d'), r = rngf(77);
  x.fillStyle = '#f3bfa6'; x.fillRect(0, 0, W, H);
  const bands = [[0, 330, '#9fb0e6'], [330, 420, '#f6cdb4'], [420, 700, '#f3bfa6'], [700, 1024, '#9fb0e6']];
  for (const [a, b, col] of bands) { x.fillStyle = col; x.fillRect(0, a, W, b - a); }
  x.save(); x.beginPath(); x.rect(0, 420, W, 280); x.clip(); x.strokeStyle = '#d9808f'; x.lineCap = 'round'; for (let i = 0; i < 360; i++) { x.globalAlpha = 0.25 + r() * 0.45; x.lineWidth = 2 + r() * 3; const px = r() * W, py = 420 + r() * 280, l = 20 + r() * 60; x.beginPath(); x.moveTo(px, py); x.lineTo(px + l, py + (r() - 0.5) * 4); x.stroke(); } x.restore();
  for (const [a, b] of [[0, 330], [700, 1024]]) { x.save(); x.beginPath(); x.rect(0, a, W, b - a); x.clip(); x.strokeStyle = '#5f7acb'; x.lineCap = 'round'; for (let i = 0; i < 520; i++) { x.globalAlpha = 0.3 + r() * 0.5; x.lineWidth = 2 + r() * 3; const px = r() * W, py = a + r() * (b - a); x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 8, py - 12 - r() * 18); x.stroke(); } x.restore(); }
  x.globalAlpha = 1; for (let i = 0; i < 40; i++) { x.fillStyle = r() > 0.5 ? '#e0505a' : '#f0d05c'; x.beginPath(); x.ellipse(r() * W, 440 + r() * 240, 7 + r() * 6, 3 + r() * 3, r() * 3, 0, 7); x.fill(); }
  ink(x, [[0, 422], [300, 418], [600, 425], [1024, 420]], 5, r, '#a85a78'); ink(x, [[0, 700], [300, 704], [700, 698], [1024, 702]], 5, r, '#a85a78');
  stipple(x, () => x.rect(0, 0, W, H), { n: 1500, col: '#ffffff', a: 0.25, box: [0, 0, W, H], r });
  grain(x, W, H, r);
  return c;
}
