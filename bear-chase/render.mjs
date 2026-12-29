import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, extname } from 'node:path';
import { homedir } from 'node:os';

// node render.mjs --frame 3.2          single still
// node render.mjs --fps 60 --samples 8 full clip (--from/--to in seconds for a segment)
const args = process.argv.slice(2);
const arg = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const FPS = parseInt(arg('--fps', '60'));
const SAMPLES = parseInt(arg('--samples', '8'));
const still = args.includes('--frame') ? parseFloat(arg('--frame')) : null;
const root = resolve('.');
const out = resolve('out');
const frames = resolve(out, 'frames');
mkdirSync(out, { recursive: true });

const mime = { ".json": "application/json", '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = createServer(async (req, res) => {
  try {
    const p = resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(root)) { res.writeHead(403).end(); return; }
    const data = await readFile(p);
    res.writeHead(200, { 'content-type': mime[extname(p)] ?? 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: parseInt(arg('--w', '1080')), height: parseInt(arg('--h', '1920')) } });
page.on('pageerror', e => console.error('PAGE ERROR', e.message));
page.on('console', m => { if (['error', 'warning'].includes(m.type())) console.error('CONSOLE', m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:${port}/${arg('--page', 'index.html')}`);
await page.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
const duration = await page.evaluate(() => window.DURATION);

const shot = async (t, path) => {
  await page.evaluate(([t, s]) => window.renderFrame(t, { samples: s }), [t, SAMPLES]);
  await page.locator('#c').screenshot({ path, type: 'jpeg', quality: 95 });
};

if (still !== null) {
  await shot(still, `${out}/still.jpg`);
  console.log(`still -> ${out}/still.jpg`);
} else {
  rmSync(frames, { recursive: true, force: true }); mkdirSync(frames, { recursive: true });
  const t0 = parseFloat(arg('--from', '0')), t1 = Math.min(duration, parseFloat(arg('--to', String(duration))));
  const n0 = Math.round(t0 * FPS), n1 = Math.round(t1 * FPS);
  const started = Date.now();
  for (let i = n0; i < n1; i++) await shot(i / FPS, `${frames}/f_${String(i - n0).padStart(5, '0')}.jpg`);
  console.log(`rendered ${n1 - n0} frames in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  execFileSync(resolve(homedir(), '.local/bin/ffmpeg'), ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${frames}/f_%05d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '15', `${out}/${arg("--name", "bear")}_${FPS}fps.mp4`]);
  console.log(`-> ${out}/${arg("--name", "bear")}_${FPS}fps.mp4`);
}
await browser.close();
server.close();
