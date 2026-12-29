import { RETRO, RETRO_NAMES, drawRetro } from './faces.js';
const c = document.getElementById('c'), x = c.getContext('2d'); x.fillStyle = '#d8e2d0'; x.fillRect(0, 0, 1960, 1100);
RETRO_NAMES.forEach((n, i) => { const col = i % 7, row = Math.floor(i / 7), cx = 140 + col * 280, cy = 190 + row * 350;
  x.beginPath(); x.arc(cx, cy, 128, 0, 7); x.fillStyle = '#fffaf0'; x.fill(); x.lineWidth = 12; x.strokeStyle = '#17100d'; x.stroke();
  drawRetro(x, n, cx, cy + 10, { k: 0.42 }); x.fillStyle = '#17100d'; x.textAlign = 'center'; x.font = '700 24px "Thonburi",sans-serif'; x.fillText(`${i + 1}. ${n}`, cx, cy + 160); x.font = '22px "Thonburi",sans-serif'; x.fillText(RETRO[n].th, cx, cy + 188); });
window.renderFrame = () => {}; window.DURATION = 0.1; window.READY = true;
