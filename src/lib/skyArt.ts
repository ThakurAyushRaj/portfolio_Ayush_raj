// The sky, the sea and the hills of the theme change (lib/themeTransition.ts),
// made of fine dots, as the portrait and the figures of the page are.
//
// Every picture is worked out dot by dot, as plain pixels. That is a few
// hundred milliseconds of work for all of them, so it is done ahead and off the
// page's own thread (skyArt.worker.ts, asked for by lib/skyPlates.ts). Nothing
// is loaded for it.

export type Time = 'day' | 'night';
type Rgb = readonly [number, number, number];
/** A finished picture: its size on the page, and its pixels. */
export interface Plate { name: string; w: number; h: number; W: number; H: number; px: Uint8ClampedArray<ArrayBuffer> }

/** How large things are in a window of w x h. The hills and the sea are a little wider than it, as they shift. */
export const measures = (w: number, h: number) => {
  const orb = Math.round(Math.max(120, Math.min(300, Math.min(w, h) * 0.42)));
  return { orb, sea: Math.round(h * 0.31), hills: Math.round(h * 0.24), sky: Math.round(h * 0.72), clouds: Math.round(h * 0.5), wide: Math.round(w * 1.1), way: Math.round(orb * 1.9) };
};
/** The same dots every time. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const smooth = (from: number, to: number, v: number) => { const t = clamp((v - from) / (to - from)); return t * t * (3 - 2 * t); };

// Smooth noise from 0 to 1, and several of it one over the other.
const GRID = (() => { const roll = dice(11); return Float32Array.from({ length: 4096 }, roll); })();
const noise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const up = (yi & 63) << 6, down = ((yi + 1) & 63) << 6, left = xi & 63, right = (xi + 1) & 63;
  const a = GRID[up | left], c = GRID[down | left];
  const upper = a + (GRID[up | right] - a) * u;
  return upper + (c + (GRID[down | right] - c) * u - upper) * v;
};
const cloudy = (x: number, y: number, times = 4) => {
  let sum = 0, part = 0.5, all = 0;
  for (let i = 0; i < times; i++) { sum += noise(x, y) * part; all += part; part *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; }
  return sum / all;
};

/** The dots of a picture of w x h on the page, `scale` pixels to each of its. */
const plate = (w: number, h: number, scale: number) => {
  const W = Math.max(1, Math.round(w * scale));
  const H = Math.max(1, Math.round(h * scale));
  const px = new Uint8ClampedArray(W * H * 4);
  /** Over what is there. */
  const lay = (i: number, r: number, g: number, b: number, a: number) => {
    const under = (px[i + 3] / 255) * (1 - a);
    const all = a + under;
    if (all <= 0) return;
    px[i] = (r * a + px[i] * under) / all; px[i + 1] = (g * a + px[i + 1] * under) / all; px[i + 2] = (b * a + px[i + 2] * under) / all; px[i + 3] = all * 255;
  };
  const dot = (x: number, y: number, radius: number, color: Rgb, a: number) => {
    x *= scale; y *= scale;
    const r = radius * scale + 0.5;
    const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r));
    const y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.ceil(y + r));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const dx = i + 0.5 - x, dy = j + 0.5 - y;
      const cover = r - Math.sqrt(dx * dx + dy * dy);
      if (cover > 0) lay((j * W + i) * 4, color[0], color[1], color[2], (cover < 1 ? cover : 1) * a);
    }
  };
  return { W, H, lay, dot, done: (name: string): Plate => ({ name, w, h, W, H, px }) };
};

/** How high the water stands at a place of its surface: long waves, closer together towards the horizon. */
const swell = (x: number, z: number, choppy = 1) => {
  const far = Math.log(z) * 23 * choppy;
  return Math.sin(far + x * 0.5 + noise(x * 0.5 + 9, far * 0.16) * 7) * 0.64 + Math.sin(far * 2.3 - x * 1.1 + noise(x * 0.9 + 40, far * 0.3) * 8) * 0.36;
};
const depthOf = (t: number) => 1 / (t + 0.055);

/** The light on the waves and the dark between them, from the horizon (the upper edge) down. */
export const waves = (w: number, h: number, scale: number, seed: number) => {
  const p = plate(w, h, scale);
  const roll = dice(seed);
  const lit: Rgb = [246, 246, 254], deep: Rgb = [6, 26, 44];
  for (let n = Math.round((w * h) / 9); n > 0; n--) {
    const t = Math.pow(roll(), 1.35), x = roll() * w;
    const X = ((x - w / 2) / h) * depthOf(t) * 1.4;
    const s = swell(X + seed, depthOf(t) * 1.6);
    const crest = s * 0.5 + 0.5;
    const y = t * h - s * h * 0.012 * (0.25 + t);
    const luck = roll();
    if (crest > 0.4 && luck < Math.pow(crest, 5) * (0.3 + 0.7 * noise(X * 0.8 + 3, t * 6 + 20))) p.dot(x, y, 0.3 + t * 0.55 + roll() * 0.25, lit, 0.9 * (0.4 + 0.6 * roll()));
    else if (crest < 0.36 && luck < 0.45) p.dot(x, y, 0.35 + t * 0.6, deep, 0.25 + 0.35 * roll());
  }
  return p.done(`waves-${seed}`);
};

/** The way of light on the water below the sun or the moon. */
export const way = (w: number, h: number, scale: number, time: Time, seed: number) => {
  const p = plate(w, h, scale);
  const roll = dice(seed);
  const [core, rim]: [Rgb, Rgb] = time === 'day' ? [[255, 246, 244], [214, 52, 44]] : [[255, 250, 238], [214, 190, 244]];
  for (let n = Math.round((w * h) / 7); n > 0; n--) {
    const t = Math.pow(roll(), 1.2);
    const off = (roll() + roll() + roll() - 1.5) / 1.5;
    const x = w / 2 + off * (0.15 + 0.32 * t) * w;
    const s = swell(((x - w / 2) / h) * depthOf(t) * 1.4 + seed, depthOf(t) * 1.6, 1.9);
    if (s < 0.02 + Math.abs(off) * 0.75) continue;
    p.dot(x, t * h - s * h * 0.012 * (0.25 + t), 0.35 + t * 0.7, blend(core, rim, clamp(Math.abs(off) * 1.3 + roll() * 0.25)), (1 - t * t * 0.55) * (0.5 + 0.5 * roll()));
  }
  return p.done(`way-${time}-${seed}`);
};

/** Hills in the haze (`wide`: shaped as for a window of that width): the range behind, and the one before it. Their lower edge is lost in it. By day, by night, and in the light of a low sun. */
const RANGES = {
  far: { high: 0.97, rough: 2.1, seed: 3.1, a: 0.72, day: [[190, 210, 218], [92, 128, 142]], low: [[172, 118, 160], [255, 200, 214]], night: [[78, 56, 106], [186, 164, 220]] },
  near: { high: 0.64, rough: 3.4, seed: 8.4, a: 0.92, day: [[136, 173, 182], [24, 72, 88]], low: [[88, 50, 102], [250, 156, 184]], night: [[42, 27, 60], [158, 132, 198]] },
} as const;
export const hills = (w: number, h: number, scale: number, time: Time | 'low', range: keyof typeof RANGES, wide = w) => {
  const p = plate(w, h, scale);
  const roll = dice(23);
  const { rough, seed, a } = RANGES[range];
  const [body, ink] = RANGES[range][time];
  // Low in the middle, where the light comes through. A narrow window shows fewer hills, not steeper ones, and lower, as the sun goes down close to them.
  const high = RANGES[range].high * Math.min(1, 0.52 + wide / 2400);
  const span = rough * 2.2 * Math.min(1, wide / 1000);
  const edge = Float32Array.from({ length: p.W + 8 }, (_, i) => {
    const u = i / p.W;
    const side = 0.2 + 0.8 * smooth(0.12, 0.5, Math.abs(u - 0.5));
    const ridge = 1 - Math.abs(cloudy(u * span + seed, seed, 5) * 2 - 1);
    return h * (1 - high * side * (0.18 + 0.82 * ridge * ridge));
  });
  for (let i = 0; i < p.W; i++) {
    const top = edge[i] * scale;
    for (let j = Math.max(0, Math.floor(top)); j < p.H; j++) p.lay((j * p.W + i) * 4, body[0], body[1], body[2], Math.min(1, j - top + 1) * a * (1 - (0.4 * (j - top)) / (p.H - top + 1)));
  }
  for (let n = Math.round((w * h) / 12); n > 0; n--) {
    const x = roll() * w;
    const at = Math.floor(x * scale);
    const down = Math.pow(roll(), 2.2);
    const y = edge[at] + down * (h - edge[at]);
    const slope = ((edge[at + 6] - edge[at]) * scale) / 6;
    if (roll() < (1 - down) * clamp(0.5 + slope * 0.7 + (cloudy(x * 0.045, y * 0.05, 3) - 0.5) * 1.6)) p.dot(x, y, 0.4 + roll() * 0.45, ink, (0.35 + 0.6 * roll()) * (1 - down * 0.7));
  }
  return p.done(`hills-${time}-${range}`);
};

/** Stars, and the band of the Milky Way across them. */
export const stars = (w: number, h: number, scale: number) => {
  const p = plate(w, h, scale);
  const roll = dice(41);
  const tints: Rgb[] = [[255, 250, 240], [226, 212, 255], [255, 214, 224], [214, 226, 255]];
  for (let n = Math.round((w * h) / 9); n > 0; n--) {
    const u = roll(), v = roll(), luck = roll();
    const away = (v - 0.62 + u * 0.62) / 0.24;
    const band = Math.exp(-away * away) * 0.6;
    if (luck < band && luck < band * smooth(0.36, 0.68, cloudy(u * 5 + 2, v * 4 + 7))) p.dot(u * w, v * h, 0.3 + roll() * 0.4, tints[1 + ((roll() * 3) | 0)], 0.16 + roll() * 0.4);
  }
  for (let n = Math.round((w * h) / 2100); n > 0; n--) {
    const big = Math.pow(roll(), 7);
    const x = roll() * w, y = roll() * h;
    const color = tints[(roll() * tints.length) | 0];
    p.dot(x, y, 0.45 + big * 1.3, color, 0.45 + roll() * 0.55);
    if (big > 0.45) for (let k = -14; k <= 14; k++) { const a = Math.pow(1 - Math.abs(k) / 15, 3) * 0.75; p.dot(x + k * 0.8, y, 0.35, color, a); p.dot(x, y + k * 0.8, 0.35, color, a); }
  }
  return p.done('stars');
};

/** Long thin clouds. */
export const clouds = (w: number, h: number, scale: number, wide = w) => {
  const p = plate(w, h, scale);
  const roll = dice(67);
  const long = 3.2 * Math.min(1, wide / 1000);
  for (let n = Math.round((w * h) / 5); n > 0; n--) {
    const u = roll(), v = roll(), luck = roll();
    const room = smooth(0, 0.2, v) * smooth(1, 0.75, v);
    if (luck < room && luck < room * smooth(0.52, 0.78, cloudy(u * long + 5, v * 13 + u * 1.5, 5))) p.dot(u * w, v * h, 0.4 + roll() * 0.55, [253, 253, 254], 0.25 + roll() * 0.6);
  }
  return p.done('clouds');
};

/** The sun in the haze: whole above, and less and less dots below. */
export const sun = (size: number, scale: number) => {
  const p = plate(size, size, scale);
  const roll = dice(3);
  const R = size / 2 - 1;
  const high: Rgb = [226, 58, 46], low: Rgb = [176, 24, 34], spark: Rgb = [240, 96, 84];
  for (let j = 0; j < p.H; j++) for (let i = 0; i < p.W; i++) {
    const x = (i + 0.5) / scale - size / 2, y = (j + 0.5) / scale - size / 2;
    const cover = clamp((R - Math.sqrt(x * x + y * y)) * scale + 0.5);
    if (cover) p.lay((j * p.W + i) * 4, ...blend(high, low, (y / R) * 0.5 + 0.5), cover * mix(1, 0.3, smooth(-0.25, 1, y / R)));
  }
  for (let n = Math.round(size * size * 0.42); n > 0; n--) {
    const a = roll() * Math.PI * 2, r = Math.sqrt(roll()) * (R - 0.8);
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (roll() > 0.25 + cloudy(x * 0.03 + 9, y * 0.05 + 4, 3) * 0.9) continue;
    p.dot(x + size / 2, y + size / 2, 0.4 + roll() * 0.6, roll() < 0.3 ? spark : blend(high, low, clamp((y / R) * 0.5 + 0.5 + (roll() - 0.5) * 0.5)), 0.5 + roll() * 0.5);
  }
  return p.done('sun');
};

// The seas of the moon as they lie on it: x to the right and y up from its middle, the radius being 1, and how wide and high; and its brightest craters: where, how large, and how far their rays reach.
const SEAS = [[-0.27, 0.5, 0.34, 0.3], [0.27, 0.46, 0.22, 0.2], [0.42, 0.14, 0.28, 0.2], [0.79, 0.3, 0.09, 0.13], [0.7, -0.08, 0.15, 0.22], [0.52, -0.27, 0.11, 0.11], [0.06, 0.22, 0.1, 0.08], [-0.66, 0.24, 0.25, 0.46], [-0.57, -0.4, 0.13, 0.13], [-0.22, -0.36, 0.22, 0.19], [-0.42, -0.12, 0.24, 0.16]];
const CRATERS = [[-0.13, -0.68, 0.05, 0.95], [-0.33, 0.17, 0.045, 0.32], [-0.6, 0.14, 0.03, 0.2], [0.66, 0.28, 0.02, 0.16], [-0.66, 0.4, 0.03, 0.14]];
/** How bright the moon is at a place of its face. */
const moonlight = (x: number, y: number) => {
  const wx = x + (cloudy(x * 3 + 5, y * 3 + 5, 3) - 0.5) * 0.24, wy = y + (cloudy(x * 3 + 25, y * 3 + 15, 3) - 0.5) * 0.24;
  let sea = 0;
  for (const [sx, sy, rx, ry] of SEAS) sea = Math.max(sea, 1 - smooth(0.42, 1.28, Math.hypot((wx - sx) / rx, (wy - sy) / ry)));
  let bright = 0.8 + (cloudy(x * 7 + 3, y * 7 + 8) - 0.5) * 0.4 - sea * (0.3 + 0.2 * cloudy(x * 5, y * 5 + 30, 3));
  for (const [cx, cy, r, reach] of CRATERS) {
    const d = Math.hypot(x - cx, y - cy);
    if (d < r) bright += (0.3 * d) / r;
    else if (d < reach) bright += Math.pow(1 - d / reach, 2) * (0.06 + 0.3 * smooth(0.5, 0.85, noise(Math.atan2(y - cy, x - cx) * 4.2 + 32, r * 90)));
  }
  // Lit from the upper left, so that it is a ball and not a disc.
  const lit = clamp((-0.5 * x + 0.36 * y + 0.79 * Math.sqrt(Math.max(0, 1 - x * x - y * y))) * 1.28 + 0.06);
  return clamp(bright * (0.1 + 0.9 * Math.pow(lit, 0.8)));
};
/** The moon as it is, nearly full. */
export const moon = (size: number, scale: number) => {
  const p = plate(size, size, scale);
  const roll = dice(9);
  const R = size / 2 - 1;
  const dark: Rgb = [74, 52, 100], pale: Rgb = [255, 248, 234];
  // Its light changes slowly from place to place: worked out on a coarse grid and read from there.
  const N = 150;
  const map = new Float32Array((N + 2) * (N + 2));
  for (let j = 0; j < N + 2; j++) for (let i = 0; i < N + 2; i++) map[j * (N + 2) + i] = moonlight((i / N) * 2 - 1, 1 - (j / N) * 2);
  const light = (x: number, y: number) => {
    const u = clamp((x + 1) / 2) * N, v = clamp((1 - y) / 2) * N;
    const i = u | 0, j = v | 0, at = j * (N + 2) + i;
    return mix(mix(map[at], map[at + 1], u - i), mix(map[at + N + 2], map[at + N + 3], u - i), v - j);
  };
  for (let j = 0; j < p.H; j++) for (let i = 0; i < p.W; i++) {
    const x = ((i + 0.5) / scale - size / 2) / R, y = -((j + 0.5) / scale - size / 2) / R;
    const cover = clamp((1 - Math.sqrt(x * x + y * y)) * R * scale + 0.5);
    if (cover) p.lay((j * p.W + i) * 4, ...blend(dark, pale, light(x, y) * 0.92), cover);
  }
  for (let n = Math.round(size * size * 0.4); n > 0; n--) {
    const a = roll() * Math.PI * 2, r = Math.sqrt(roll()) * (1 - 0.8 / R);
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    const l = light(x, y);
    if (roll() < l * l) p.dot(x * R + size / 2, size / 2 - y * R, 0.35 + roll() * 0.5, pale, 0.35 + roll() * 0.6);
    else if (roll() < (1 - l) * 0.5) p.dot(x * R + size / 2, size / 2 - y * R, 0.35 + roll() * 0.5, dark, 0.2 + roll() * 0.4);
  }
  return p.done('moon');
};

/** All the pictures for a window of w x h, one after the other. */
export const paintSky = (w: number, h: number, scale: number, send: (plate: Plate) => void) => {
  // On a large screen the same pictures, drawn larger: as many dots as on a laptop.
  const zoom = Math.min(1.7, Math.max(1, Math.sqrt((w * h) / 820000)));
  const at = measures(w, h);
  const art = (make: (w: number, h: number, scale: number) => Plate, wide: number, high: number) => {
    const plate = make(wide / zoom, high / zoom, scale * zoom);
    send({ ...plate, w: wide, h: high });
  };
  for (const ball of [sun, moon]) art((size, _, fine) => ball(size, fine), at.orb, at.orb);
  for (const seed of [5, 6]) art((...size) => waves(...size, seed), at.wide, at.sea);
  for (const time of ['day', 'low', 'night'] as const) for (const range of ['far', 'near'] as const) art((...size) => hills(...size, time, range), at.wide, at.hills);
  for (const time of ['day', 'night'] as const) {
    for (const seed of [2, 7]) art((...size) => way(...size, time, seed), at.way, at.sea);
  }
  art((...size) => clouds(...size), at.wide, at.clouds);
  art(stars, at.wide, at.sky);
};
