// The picture that the theme switch is made of (src/components/ui/ThemeToggle.tsx):
// the sun, the moon, the hills and the water of the theme change, by the same
// code (src/lib/skyArt.ts), only small and with coarser dots, all on one sheet.
// Run it again after a change to either:
//
//   node tools/switch-art.mjs
//
// It needs Node 22.18 or newer, and Chrome (or say where: CHROME_PATH=...).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { clouds, hills, moon, stars, sun, waves, way } from '../src/lib/skyArt.ts';
import { openChrome } from './chrome.mjs';

/** Pixels to a unit of the switch's window, which is 84 units wide (VIEW in lib/sky.ts). The sheet is 96 wide. */
const FINE = 3;
const [WIDE, HIGH] = [96, 157];
/** A dot is as large as on the page if a unit is one pixel there; with more of them to a unit it is smaller. */
const at = (x, y, w, h, dots, draw) => ({ x: x * FINE, y: y * FINE, ...draw(w * dots, h * dots, FINE / dots) });

// Where each is on the sheet is also said in index.css, "Theme switch".
const parts = [
  ...['day', 'low', 'night'].flatMap((time, i) => ['far', 'near'].map((range) => at(0, i * 15, 96, 15, 2.1, (w, h, scale) => hills(w, h, scale, time, range, 1250)))),
  at(0, 45, 96, 14, 2.5, (w, h, scale) => waves(w, h, scale, 5)),
  at(0, 59, 96, 22, 2.2, (w, h, scale) => clouds(w, h, scale, 900)),
  at(0, 81, 96, 30, 2.6, (w, h, scale) => stars(w, h, scale)),
  at(0, 111, 26, 14, 2.3, (w, h, scale) => way(w, h, scale, 'day', 2)),
  at(26, 111, 26, 14, 2.3, (w, h, scale) => way(w, h, scale, 'night', 7)),
  at(0, 125, 32, 32, 1.1, (w, h, scale) => sun(w, scale)),
  at(32, 125, 32, 32, 1.5, (w, h, scale) => moon(w, scale)),
];

const chrome = await openChrome();
const { run } = await chrome.openTab('about:blank', { width: 400, height: 600 });
const sheet = await run(`(async () => {
  const sheet = new OffscreenCanvas(${WIDE * FINE}, ${HIGH * FINE}), pen = sheet.getContext('2d');
  for (const { x, y, W, H, px } of ${JSON.stringify(parts.map(({ x, y, W, H, px }) => ({ x, y, W, H, px: Buffer.from(px.buffer).toString('base64') })))}) {
    const own = new OffscreenCanvas(W, H);
    own.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(Uint8Array.from(atob(px), (c) => c.charCodeAt(0)).buffer), W, H), 0, 0);
    pen.drawImage(own, x, y);
  }
  const file = new Uint8Array(await (await sheet.convertToBlob({ type: 'image/webp', quality: 0.86 })).arrayBuffer());
  return btoa(Array.from(file, (c) => String.fromCharCode(c)).join(''));
})()`);
await chrome.close();
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/assets/switch.webp');
writeFileSync(file, Buffer.from(sheet, 'base64'));
console.log('switch.webp', `${Math.round(Buffer.from(sheet, 'base64').length / 1024)} KB`);
