// The photo for the CV's folder and his outline, step 2 of 2: the hero's own dust
// (portraitPoints.ts, by portrait-points.py), the smaller set of each theme, in
// a form that is quick to load. What lies beside him is left out.
//
// Run it after portrait-print.py, in the same folder, and say where
// portraitPoints.ts is: node portrait-print.mjs ../src/components/ui
// It writes portraitPrint.ts (ink on paper, and his outline) and
// portraitPrintNight.ts (light on black) for the same place; lib/photoPrint.ts
// reads them.
import fs from 'node:fs';

const maps = JSON.parse(fs.readFileSync('portrait-maps.json', 'utf8'));
const { width: W, height: H } = maps;
const cut = Uint8Array.from(Buffer.from(maps.cut, 'base64'));
let seed = 7;
const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- The dots
/** Whether any of him is within two pixels. */
const onHim = (x, y) => {
  for (let j = Math.floor(y) - 2; j <= y + 2; j++) for (let k = Math.floor(x) - 2; k <= x + 2; k++) if (k >= 0 && j >= 0 && k < W && j < H && cut[j * W + k] > 40) return true;
  return false;
};
const source = fs.readFileSync(`${process.argv[2] ?? '.'}/portraitPoints.ts`, 'utf8');
const dotsOf = (night) => {
  const bytes = Buffer.from(source.match(new RegExp(`${night ? 'small' : 'smallInk'}: '([^']+)'`))[1], 'base64');
  // Their places come in steps of 2.6 pixels: as in the hero, they stand a little beside them.
  const place = (byte) => ((byte / 127) * 1.2 * 292) / 1.06 + (random() - 0.5) * 2.4;
  const dots = [];
  for (let at = 0; at < bytes.length; at += 4) {
    const [x, y] = [205 + place(bytes.readInt8(at)), 300 - place(bytes.readInt8(at + 1))];
    if (x >= 1 && y >= 1 && x < W - 1 && y < H - 1 && onHim(x, y)) dots.push({ x, y, tone: Math.min(1, 1.55 * (bytes.readInt8(at + 3) / 127) ** 1.1) });
  }
  return dots;
};

// ---- As text: row by row, two letters a dot
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const ROW = 2.5;
const asText = (dots) => {
  let [steps, tones] = ['', ''];
  for (let row = 0; row < H / ROW; row++) {
    let at = 0;
    dots.filter(({ y }) => Math.floor(y / ROW) === row).sort((a, b) => a.x - b.x).forEach(({ x, y, tone }) => {
      let step = Math.round(x * 2) - at;
      at += step;
      for (; step > 62; step -= 62) steps += LETTERS[63];
      steps += LETTERS[step];
      tones += LETTERS[Math.min(3, Math.floor((y / ROW - row) * 4)) * 16 + Math.round(tone * 15)];
    });
    steps += '.';
  }
  return { steps, tones };
};

// ---- His outline, once round, without the points that lie on a line
const outline = () => {
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && cut[y * W + x] > 127;
  const largest = new Set();
  const seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || cut[i] <= 127) continue;
    const patch = [i]; seen[i] = 1;
    for (let k = 0; k < patch.length; k++) for (const n of [patch[k] - 1, patch[k] + 1, patch[k] - W, patch[k] + W]) if (cut[n] > 127 && !seen[n]) { seen[n] = 1; patch.push(n); }
    if (patch.length > largest.size) { largest.clear(); patch.forEach((n) => largest.add(n)); }
  }
  const on = (x, y) => inside(x, y) && largest.has(y * W + x);
  // Along the pixels' edges, with him on the right hand.
  const [start] = largest;
  let [x, y, dx, dy] = [start % W, Math.floor(start / W), 1, 0];
  const path = [];
  const first = [x, y];
  do {
    path.push([x, y]);
    [x, y] = [x + dx, y + dy];
    const ahead = { '1,0': [[0, -1], [0, 0]], '0,1': [[0, 0], [-1, 0]], '-1,0': [[-1, 0], [-1, -1]], '0,-1': [[-1, -1], [0, -1]] }[`${dx},${dy}`];
    const [left, right] = ahead.map(([a, b]) => on(x + a, y + b));
    if (left) [dx, dy] = [dy, -dx]; else if (!right) [dx, dy] = [-dy, dx];
  } while (x !== first[0] || y !== first[1]);
  const thin = (points, slack) => {
    const [[ax, ay], [bx, by]] = [points[0], points.at(-1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    let [far, at] = [0, 0];
    points.forEach(([px, py], i) => { const off = Math.abs((by - ay) * (px - ax) - (bx - ax) * (py - ay)) / long; if (off > far) [far, at] = [off, i]; });
    return far <= slack ? [points[0], points.at(-1)] : [...thin(points.slice(0, at + 1), slack).slice(0, -1), ...thin(points.slice(at), slack)];
  };
  const half = Math.floor(path.length / 2);
  return [...thin(path.slice(0, half + 1), 0.9).slice(0, -1), ...thin([...path.slice(half), path[0]], 0.9).slice(0, -1)];
};

// ---- The files
const about = (what) => `// The hero's portrait for the CV's folder, ${what} (tools/portrait-print.mjs;
// read by lib/photoPrint.ts). A dot is a letter in \`steps\`, how far it is from
// the one before it in its row, and one in \`tones\`, how deep in the row and how strong.
`;
const write = (file, name, what, night, more = '') => {
  const { steps, tones } = asText(dotsOf(night));
  fs.writeFileSync(file, `${about(what)}export const ${name} = {\n  steps:\n    '${steps}',\n  tones:\n    '${tones}',\n};\n${more}`);
  console.log(file, tones.length, 'dots,', steps.length + tones.length, 'letters');
};
const round = outline().map((point) => point.join(' ')).join(' ');
write('portraitPrint.ts', 'PRINT_DAY', 'ink on paper', false, `
/** His outline, in the photo's pixels. */
export const PRINT_OUTLINE =
  '${round}';
`);
write('portraitPrintNight.ts', 'PRINT_NIGHT', 'light on black', true);
