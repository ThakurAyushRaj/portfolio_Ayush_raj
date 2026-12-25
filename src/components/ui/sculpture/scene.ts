// The dust figure itself: its shapes, its shaders and its movement. Nothing here
// knows about the page, so it runs in a worker (worker.ts), where a busy page
// cannot hold it up and it cannot hold up the page; where a browser has no
// canvas for workers, the page runs it (BrassSculpture.tsx). It hears from the
// page through notes: where it stands, what the pointer does, which theme.

import { clamp, damp, lerp, onCurve, type Curve } from '@/lib/ease';
import { createFrameDivider } from '@/lib/frameDivider';
import { dotColour, dotRadius, PITCH, printDots } from '@/lib/photoPrint';
import { PORTRAIT_POINTS } from '@/components/ui/portraitPoints';

/** The figures, one per section and in the page's order; the first is the portrait. */
type ShapeName = 'experience' | 'projects' | 'skills' | 'education' | 'contact';
const FIGURES: ShapeName[] = ['experience', 'projects', 'skills', 'education', 'contact'];
export const FIGURE_COUNT = FIGURES.length + 1;
// Flat figures that only read from the front (the portrait, the bar climb):
// while one is formed the turn gives way to a gentle sway around the front, and
// a click twirls it once.
const FRONT_FACING = [1, 1, 0, 0, 0, 0];
const SWAY = 0.42;
// Figures drawn level that read best seen a little from above (the layers).
const VIEW_TILT = [0, 0, 0, 0.36, 0, 0];

const CAMERA_FOV = 35;
const CAMERA_DISTANCE = 4.3;
// On phones the figures lie behind the text, so they are drawn faintly there.
const COMPACT_OPACITY = 0.45;
// Without the loading screen the dust gathers on its own.
const REVEAL_DELAY = 0.25;
const REVEAL_TIME = 2.2;
// Dust starts this far out (object units) and must stay inside the canvas.
const SCATTER_MIN = 1.3;
const SCATTER_SPREAD = 0.9;

// Each grain mixes `a` with up to 45% of `b`; sparkles, grains near the
// pointer, a click's ripple and grains in flight turn fully `b`, the red, in
// both themes. Dark: soft glowing grey dust, added onto the page; its red has
// little green or blue in it, so where grains pile up the glow stays red
// instead of running to orange. Light: firmer ink dots laid over the paper,
// since light added to paper vanishes.
const THEMES = {
  dark: { a: 0x7a7a7a, b: 0xc4210d, opacity: 1, hard: 0, size: 1 },
  light: { a: 0x0b1d26, b: 0xbf2e1b, opacity: 0.8, hard: 1, size: 1.1 },
};
// On the loading screen the portrait is the photo itself, printed in dots: more
// of them than the hero has grains, in even rows, and in the colours of
// lib/photoPrint.ts. While they are loose, they are in the site's red.
const LOOSE = { dark: 0xee5b44, light: 0xbf2e1b };
/** The photo in the figure's space: how large its pixel is, and which one lies in the middle (tools/portrait-points.py). */
const PHOTO = { unit: (1.06 * 1.18) / 292, x: 205, y: 300 };
/** The lens of the loading screen lies this far above the middle (index.html), and the face there. */
const LENS_UP = 0.25;
const FACE = { x: 0.1, y: 0.8 };
/** What the edge of a dot takes off its size. */
const EDGE = 0.82;

/** A colour as light, the way the shader mixes it. */
const asLight = (hex: number) =>
  [16, 8, 0].map((at) => {
    const c = ((hex >> at) & 255) / 255;
    return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);
  }) as [number, number, number];

// ------------------------------------------------------------------ shapes
// Each shape fills n points inside a radius of about 1.15 around the origin.

const TAU = Math.PI * 2;
const rand = (a = 1) => (Math.random() * 2 - 1) * a;
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

type Point = [number, number, number];

const rotate = ([x, y, z]: Point, ax: number, ay: number, az: number): Point => {
  let c = Math.cos(ax);
  let s = Math.sin(ax);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(ay);
  s = Math.sin(ay);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(az);
  s = Math.sin(az);
  [x, y] = [x * c - y * s, x * s + y * c];
  return [x, y, z];
};

const jitter = ([x, y, z]: Point, a: number): Point => [x + rand(a), y + rand(a), z + rand(a)];

const randomUnit = (): Point => {
  const u = rand();
  const a = Math.random() * TAU;
  const r = Math.sqrt(1 - u * u);
  return [r * Math.cos(a), u, r * Math.sin(a)];
};

const onSegment = (a: Point, b: Point, t = Math.random()): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const onTriangle = (a: Point, b: Point, c: Point): Point => {
  let u = Math.random();
  let v = Math.random();
  if (u + v > 1) {
    u = 1 - u;
    v = 1 - v;
  }
  return [
    a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v,
    a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v,
    a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v,
  ];
};

const build = (n: number, sample: () => Point) => {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) out.set(sample(), i * 3);
  return out;
};

const lattice = (n: number) => {
  const h = 0.62;
  const grid = [-h, -h / 3, h / 3, h];
  return build(n, () => {
    let p: Point;
    if (Math.random() < 0.82) {
      const axis = Math.floor(Math.random() * 3);
      const t = rand(h);
      const a = pick(grid);
      const b = pick(grid);
      p = axis === 0 ? [t, a, b] : axis === 1 ? [a, t, b] : [a, b, t];
      p = jitter(p, 0.008);
    } else {
      p = jitter([pick(grid), pick(grid), pick(grid)], 0.03);
    }
    return rotate(p, 0.6, 0.78, 0);
  });
};

const mortarboard = (n: number) => {
  const h = 0.74;
  const top = 0.24;
  const bottom = -0.36;
  const corner: Point = [h, top + 0.02, h];
  const tasselEnd: Point = [h, top - 0.48, h];
  const edges: [Point, Point][] = [
    [[-h, top, -h], [h, top, -h]],
    [[h, top, -h], [h, top, h]],
    [[h, top, h], [-h, top, h]],
    [[-h, top, h], [-h, top, -h]],
  ];
  return build(n, () => {
    const u = Math.random();
    let p: Point;
    if (u < 0.42) {
      p = [rand(h), top + rand(0.014), rand(h)];
    } else if (u < 0.56) {
      const [a, b] = pick(edges);
      p = jitter(onSegment(a, b), 0.01);
    } else if (u < 0.84) {
      const y = bottom + Math.random() * (top - bottom);
      const a = Math.random() * TAU;
      const r = 0.44 + ((y - bottom) / (top - bottom)) * 0.06;
      p = jitter([r * Math.cos(a), y, r * Math.sin(a)], 0.01);
    } else if (u < 0.88) {
      const a = Math.random() * TAU;
      p = jitter([0.44 * Math.cos(a), bottom, 0.44 * Math.sin(a)], 0.012);
    } else if (u < 0.93) {
      p = jitter(onSegment([0, top + 0.03, 0], corner), 0.008);
    } else if (u < 0.96) {
      p = jitter(onSegment(corner, tasselEnd), 0.008);
    } else {
      const t = Math.random();
      const a = Math.random() * TAU;
      const r = (0.03 + t * 0.07) * Math.sqrt(Math.random());
      p = [tasselEnd[0] + r * Math.cos(a), tasselEnd[1] - t * 0.22, tasselEnd[2] + r * Math.sin(a)];
    }
    return rotate(p, 0.42, Math.PI / 4, 0);
  });
};

const paperPlane = (n: number) => {
  const nose: Point = [1.15, 0.05, 0];
  const tail: Point = [-0.9, 0.1, 0];
  const wingL: Point = [-1.0, 0.16, 0.78];
  const wingR: Point = [-1.0, 0.16, -0.78];
  const keel: Point = [-0.85, -0.34, 0];
  const faces: [Point, Point, Point][] = [
    [nose, tail, wingL],
    [nose, tail, wingR],
    [nose, tail, keel],
  ];
  const edges: [Point, Point][] = [
    [nose, wingL], [nose, wingR], [nose, keel], [wingL, tail], [wingR, tail], [keel, tail], [nose, tail],
  ];
  const trails: Point[] = [[-1.0, 0.14, 0.5], [-1.0, 0.02, 0], [-1.0, 0.14, -0.5]];
  return build(n, () => {
    const u = Math.random();
    let p: Point;
    if (u < 0.55) {
      const [a, b, c] = pick(faces);
      p = onTriangle(a, b, c);
    } else if (u < 0.88) {
      const [a, b] = pick(edges);
      p = jitter(onSegment(a, b), 0.008);
    } else {
      // Dashed motion lines behind the tail.
      const start = pick(trails);
      const t = (Math.floor(Math.random() * 3) + Math.random() * 0.55) / 3;
      p = jitter([start[0] - t * 0.45, start[1] - t * 0.06, start[2]], 0.006);
    }
    // Centred on the plane's middle and scaled so it never leaves the canvas
    // as the figure turns.
    const [x, y, z] = rotate([p[0] + 0.12, p[1], p[2]], 0.15, -0.5, 0.3);
    return [x * 0.8, y * 0.8, z * 0.8];
  });
};

// Experience: growth bars, each taller than the last, with someone stepping
// up from one to the next toward a flag on the tallest (a career, step by
// step). The climber is seen in profile. Front facing, like the portrait.
const barClimb = (n: number) => {
  const base = -0.85;
  const depth = 0.24;
  const cols = [0, 1, 2, 3, 4].map((k) => ({ x: -0.76 + k * 0.38, h: 0.3 + k * 0.3, w: 0.15 }));
  const boxEdges = (x: number, h: number, w: number): [Point, Point][] => {
    const y0 = base;
    const y1 = base + h;
    const c = (sx: number, y: number, sz: number): Point => [x + sx * w, y, sz * depth];
    const e: [Point, Point][] = [];
    for (const sz of [-1, 1]) {
      e.push([c(-1, y0, sz), c(1, y0, sz)], [c(-1, y1, sz), c(1, y1, sz)], [c(-1, y0, sz), c(-1, y1, sz)], [c(1, y0, sz), c(1, y1, sz)]);
    }
    for (const sx of [-1, 1]) for (const y of [y0, y1]) e.push([c(sx, y, -1), c(sx, y, 1)]);
    return e;
  };
  const edges = cols.flatMap((cl) => boxEdges(cl.x, cl.h, cl.w));
  // A point on the surface of a capsule around segment a-b.
  const tube = (a: Point, b: Point, r: number): Point => {
    const c = onSegment(a, b);
    const d = randomUnit();
    return [c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r];
  };
  // The climber, facing right: back foot on the fourth bar, front foot
  // stepping onto the fifth. [from, to, radius, weight]
  const hip: Point = [0.47, 0.63, 0];
  const shoulder: Point = [0.53, 0.9, 0];
  const body: [Point, Point, number, number][] = [
    [hip, shoulder, 0.055, 2.4], // torso, leaning forward
    [[0.465, 0.63, -0.05], [0.4, 0.49, -0.05], 0.034, 1], // back thigh
    [[0.4, 0.49, -0.05], [0.33, 0.37, -0.05], 0.03, 1], // back shin
    [[0.33, 0.37, -0.05], [0.41, 0.37, -0.05], 0.022, 0.5], // back foot
    [[0.475, 0.63, 0.05], [0.6, 0.76, 0.05], 0.034, 1], // front thigh, knee up
    [[0.6, 0.76, 0.05], [0.63, 0.67, 0.05], 0.03, 0.8], // front shin
    [[0.63, 0.67, 0.05], [0.72, 0.67, 0.05], 0.022, 0.5], // front foot on the next bar
    [[0.53, 0.89, 0.05], [0.61, 0.81, 0.05], 0.026, 0.8], // front arm swinging forward
    [[0.61, 0.81, 0.05], [0.69, 0.86, 0.05], 0.024, 0.7],
    [[0.53, 0.89, -0.05], [0.46, 0.79, -0.05], 0.026, 0.8], // back arm swinging back
    [[0.46, 0.79, -0.05], [0.41, 0.72, -0.05], 0.024, 0.7],
  ];
  const bodyTotal = body.reduce((sum, l) => sum + l[3], 0);
  const head: Point = [0.57, 1.0, 0];
  const top = cols[4];
  const poleX = top.x + top.w - 0.03;
  const poleTop = base + top.h + 0.36;
  const flag: [Point, Point, Point] = [[poleX, poleTop, 0], [poleX + 0.22, poleTop - 0.07, 0], [poleX, poleTop - 0.14, 0]];
  return build(n, () => {
    const u = Math.random();
    let p: Point;
    if (u < 0.42) {
      const [a, b] = pick(edges);
      p = jitter(onSegment(a, b), 0.008);
    } else if (u < 0.6) {
      // Faint fill on each bar's front face and top.
      const cl = pick(cols);
      p = Math.random() < 0.6
        ? [cl.x + rand(cl.w), base + Math.random() * cl.h, depth]
        : [cl.x + rand(cl.w), base + cl.h, rand(depth)];
      p = jitter(p, 0.01);
    } else if (u < 0.65) {
      const d = randomUnit();
      const r = 0.068 * (0.85 + Math.random() * 0.15);
      p = [head[0] + d[0] * r, head[1] + d[1] * r, head[2] + d[2] * r];
    } else if (u < 0.88) {
      let k = Math.random() * bodyTotal;
      let limb = body[0];
      for (const l of body) {
        if (k < l[3]) { limb = l; break; }
        k -= l[3];
      }
      p = tube(limb[0], limb[1], limb[2]);
    } else if (u < 0.95) {
      p = Math.random() < 0.35
        ? tube([poleX, base + top.h, 0], [poleX, poleTop, 0], 0.012)
        : onTriangle(...flag);
    } else {
      p = [rand(1.1), rand(1), rand(0.6)];
    }
    const [x, y, z] = rotate([p[0] - 0.05, p[1] - 0.12, p[2]], 0.2, -0.38, 0);
    return [x * 0.8, y * 0.8, z * 0.8];
  });
};

// Skills: a stack of three layers (the "stack" in tech stack), linked by a
// short spine. Drawn level; a view tilt (VIEW_TILT) shows the tops. Layers are
// spaced so that, at that tilt, their projections never overlap.
const stackLayers = (n: number) => {
  const half = 0.56;
  const corner = 0.14;
  const levels = [-0.64, 0, 0.64];
  const straight = half - corner;
  const perimeter = 8 * straight + TAU * corner;
  // A point on the rounded square's outline, by distance along it.
  const outline = (d: number): [number, number] => {
    for (let side = 0; side < 4; side++) {
      const rot = (side * Math.PI) / 2;
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      if (d < 2 * straight) {
        const x = half;
        const z = -straight + d;
        return [x * c - z * s, x * s + z * c];
      }
      d -= 2 * straight;
      const arc = (Math.PI / 2) * corner;
      if (d < arc) {
        const a = d / corner;
        const x = straight + corner * Math.cos(a);
        const z = straight + corner * Math.sin(a);
        return [x * c - z * s, x * s + z * c];
      }
      d -= arc;
    }
    return [half, 0];
  };
  return build(n, () => {
    const u = Math.random();
    const y = pick(levels);
    let p: Point;
    if (u < 0.64) {
      // Each layer is a slab: its top and bottom outlines.
      const [x, z] = outline(Math.random() * perimeter);
      p = jitter([x, y + (Math.random() < 0.6 ? 0.04 : -0.04), z], 0.005);
    } else if (u < 0.84) {
      // A light, even fill on each layer's top.
      const [x, z] = outline(Math.random() * perimeter);
      const k = Math.sqrt(Math.random()) * 0.92;
      p = jitter([x * k, y + 0.04, z * k], 0.006);
    } else if (u < 0.92) {
      // The spine: dashes through the gaps between layers.
      const gap = Math.floor(Math.random() * 2);
      const yy = levels[gap] + 0.12 + Math.random() * 0.4;
      p = jitter([0, Math.floor(yy / 0.08) * 0.08 + Math.random() * 0.04, 0], 0.012);
    } else {
      const d = randomUnit();
      const r = 0.4 + Math.random() * 0.75;
      p = [d[0] * r, d[1] * r, d[2] * r];
    }
    return rotate(p, 0, Math.PI / 4, 0);
  });
};

// Ayush's portrait in dust (portraitPoints.ts). Takes the
// set made for this count and theme (light grains on the dark theme, ink on
// the light one), and fills any shortfall with jittered copies.
const portraitShape = (n: number, ink: boolean) => {
  const P = PORTRAIT_POINTS;
  const raw = atob(n > 4000 ? (ink ? P.bigInk : P.big) : ink ? P.smallInk : P.small);
  const pool = raw.length / 4;
  const pos = new Float32Array(n * 3);
  const tone = new Float32Array(n);
  const byte = (at: number) => {
    const b = raw.charCodeAt(at);
    return (b > 127 ? b - 256 : b) / 127;
  };
  for (let i = 0; i < n; i++) {
    const j = (i % pool) * 4;
    const extra = i >= pool ? 0.014 : 0;
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = byte(j + k) * 1.416 + (Math.random() - 0.5) * (0.007 + extra);
    tone[i] = byte(j + 3);
  }
  return { pos, tone };
};

/** Repeats the first `count` of a list until it is `total` long. */
const wrap = (data: Float32Array, size: number, count: number, total: number) => {
  const out = new Float32Array(total * size);
  for (let i = 0; i < out.length; i += count * size) out.set(data.subarray(0, Math.min(count * size, out.length - i)), i);
  return out;
};

/**
 * Where each grain is in the print, how large, and in which colour. Every
 * grain of the portrait takes the free dot next to it, so that on the way to the
 * hero it has a step to go and no more; the dots that are left come after them.
 */
const printShape = (portrait: Float32Array, count: number, night: boolean) => {
  const dots = printDots();
  const places = dots.map(({ x, y }) => [(x - PHOTO.x) * PHOTO.unit, (PHOTO.y - y) * PHOTO.unit]);
  const out = new Float32Array(Math.max(count, dots.length) * 4);
  // The free dots, sorted into boxes: 64 by 64 of them, with the middle in the middle.
  const side = PITCH * 3 * PHOTO.unit;
  const free: number[][] = Array.from({ length: 64 * 64 }, () => []);
  const boxOf = (n: number) => Math.floor(n / side) + 32;
  places.forEach(([x, y], i) => free[boxOf(y) * 64 + boxOf(x)].push(i));
  const nearest = (x: number, y: number) => {
    const [left, top] = [boxOf(x), boxOf(y)];
    for (let ring = 0; ring < 64; ring++) {
      let from: number[] | undefined;
      let at = 0;
      let least = Infinity;
      for (let j = Math.max(0, top - ring); j <= Math.min(63, top + ring); j++) {
        const step = Math.abs(j - top) === ring ? 1 : 2 * ring;
        for (let i = left - ring; i <= left + ring; i += step || 1) {
          const box = i < 0 || i > 63 ? [] : free[j * 64 + i];
          for (let k = 0; k < box.length; k++) {
            const [dx, dy] = [places[box[k]][0] - x, places[box[k]][1] - y];
            const far = dx * dx + dy * dy;
            if (far < least) [least, from, at] = [far, box, k];
          }
        }
      }
      if (from) return from.splice(at, 1)[0];
    }
    return undefined;
  };
  const put = (i: number, dot: number) => out.set([...places[dot], dotRadius(dots[dot], night), dotColour(dots[dot], night)], i * 4);
  for (let i = 0; i < Math.min(count, dots.length); i++) {
    const dot = nearest(portrait[i * 3], portrait[i * 3 + 1]);
    if (dot !== undefined) put(i, dot);
  }
  free.flat().forEach((dot, k) => put(count + k, dot));
  return out;
};

const SHAPES: Record<ShapeName, (n: number) => Float32Array> = {
  experience: barClimb,
  projects: lattice,
  skills: stackLayers,
  education: mortarboard,
  contact: paperPlane,
};

// ----------------------------------------------------------------- shaders

const vertexShader = /* glsl */ `
  uniform mat4 uView;
  uniform mat4 uLens;
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec3 aScatter;
  attribute vec4 aSeed; // x: delay, y: size, z: twinkle speed, w: colour
  attribute float aTone; // the portrait grain's brightness; below 0 it is only in the print
  attribute vec4 aPrint; // in the print: xy: place, z: radius, w: colour, as 0xrrggbb

  uniform float uMorph;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixel;
  uniform float uReveal;
  uniform float uScatter;
  uniform float uSwirl;
  uniform float uVel;
  uniform float uPulse;
  uniform float uPulseRadius;
  uniform vec3 uMouse; // xy: pointer in canvas NDC, z: strength
  uniform float uTanHalf;
  uniform float uFocus; // 1 while the portrait is up (splash, hero)
  uniform float uFocusSize; // the portrait's grain size
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uHard;
  uniform float uPrint; // 1 on the loading screen, where the portrait is a print
  uniform float uDot; // the size of a dot with a radius of 1, seen from 1 away
  uniform vec2 uRing; // the loose ring: x: where it begins, y: how wide it is
  uniform float uWait; // how strongly the finished print shimmers
  uniform vec3 uRed; // the loose dots
  uniform float uBack; // 1 by night: there is black behind the print's dots

  varying vec4 vColor;
  varying float vHard;
  varying vec2 vBack; // x: how much of the point is the dot, y: how black it is round it

  const float PI = 3.14159265;

  vec3 flow(vec3 p, float t) {
    return vec3(
      sin(p.y * 3.1 + t),
      sin(p.z * 2.7 + t * 1.3),
      sin(p.x * 3.3 + t * 0.7)
    );
  }

  vec3 asLight(float hex) {
    vec3 c = vec3(floor(hex / 65536.0), floor(mod(hex, 65536.0) / 256.0), mod(hex, 256.0)) / 255.0;
    return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045))));
  }

  void main() {
    float d = aSeed.x;

    // Each particle starts its trip a little later than the last, so the
    // morph runs through the figure as a wave instead of all at once.
    float m = clamp(uMorph * 1.6 - d * 0.6, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(aFrom, aTo, m);
    float travel = sin(3.14159265 * m);
    p += flow(p * 1.3, uTime * 0.6 + d * 6.2832) * travel * 0.45 * uSwirl;
    // The portrait (aFrom on the splash) is drawn crisp: even, still grains.
    float focus = uFocus * (1.0 - m);
    p += flow(p * 2.0, uTime * 0.4 + d * 12.0) * 0.012 * uSwirl * (1.0 - focus);

    // Entrance: the dust turns in a flat vortex and rises into the figure.
    float r = smoothstep(d * 0.45, d * 0.45 + 0.55, uReveal);
    float whirl = (1.0 - r) * (3.0 + d * 4.0 + uTime * 0.6);
    float cw = cos(whirl);
    float sw = sin(whirl);
    vec3 dust = aScatter * uScatter;
    dust = vec3(dust.x * cw - dust.z * sw, dust.y * (0.3 + 0.7 * r), dust.x * sw + dust.z * cw);
    p = mix(dust, p, r);

    // Shockwave from a click or a theme change: a shell that runs outwards.
    float dist = length(p);
    float band = exp(-pow((dist - uPulseRadius) * mix(4.5, 6.5, uPrint), 2.0)) * uPulse;
    p += normalize(p + 1e-4) * band * 0.22;

    // The print. Its dots go round the lens in a loose ring; from there they
    // fly in on a spiral, the face first. On the way they turn from red into
    // the colour they have in the photo, and in their places take its size. On
    // the way to the hero each lets go of its place at its own time.
    float printed = smoothstep(d * 0.45, d * 0.45 + 0.55, uPrint);
    float turn = length((aPrint.xy - vec2(${FACE.x}, ${FACE.y})) * vec2(0.7, 0.48));
    float start = min(1.0, turn * 0.84 + d * 0.16) * 0.74;
    float land = smoothstep(start, start + 0.26, uReveal);
    float shown = smoothstep(0.75, 1.0, land);
    vec2 lens = vec2(0.0, ${LENS_UP});
    vec2 loose = normalize(aScatter.xy + 1e-4) * (uRing.x + uRing.y * d * d);
    vec2 way = mix(loose, aPrint.xy - lens, land);
    float round = (1.0 - land) * (uTime * 0.35 + 2.1);
    way = vec2(way.x * cos(round) - way.y * sin(round), way.x * sin(round) + way.y * cos(round)) + lens;
    p = mix(p, vec3(way, aScatter.z * 0.3 * (1.0 - land)), printed);
    p += flow(p * 1.7, uTime + d * 6.2832) * sin(PI * printed) * 0.12;

    vec4 mv = uView * vec4(p, 1.0);

    // Fast scrolling leaves the particles trailing behind the page.
    mv.y -= uVel * (0.12 + d * 0.5);

    // The cursor pushes particles aside, in screen space.
    vec2 pointer = uMouse.xy * uTanHalf * -mv.z;
    vec2 away = mv.xy - pointer;
    float near = exp(-dot(away, away) / 0.085) * uMouse.z;
    mv.xy += normalize(away + 1e-4) * near * 0.34;

    gl_Position = uLens * mv;

    float twinkle = mix(0.6 + 0.4 * sin(uTime * aSeed.z + d * 40.0), 0.92, focus);
    float grain = step(0.0, aTone);
    float size = grain * uSize * mix(aSeed.y, uFocusSize, focus) * uPixel * (1.0 + near * 1.3 + band * 1.6 + travel * 0.35) / -mv.z;
    float wave = sin(uTime * 2.6 - (aPrint.x + aPrint.y * 1.4) * 3.2) * 0.13 * uWait;
    float dot = uDot * mix(0.3, aPrint.z * (1.0 + wave + band * 0.55) + 0.1 * sin(PI * shown), shown) * (1.0 + near * 0.6) / -mv.z;
    // The smallest get fainter instead: a point is never under a pixel.
    float faint = min(1.0, dot / 1.6);
    // By night he is light on nothing, and the red disc behind him would shine
    // through hair and T-shirt: so each dot brings the black round it along.
    float core = max(dot, 1.6);
    float sheet = max(core, uDot * 0.64 * uBack * shown / -mv.z);
    vBack = vec2(core / sheet, uBack * shown * smoothstep(0.02, 0.12, aPrint.z) * printed);
    gl_PointSize = mix(size, sheet, printed);
    vBack.x = mix(1.0, vBack.x, printed);
    // Portrait grains: small and bright; midtones fall away so the face reads airy, not dense.
    float alpha = grain * uOpacity * twinkle * r * (0.85 + 0.3 * near + band) * mix(1.0, min(1.0, 1.55 * pow(max(aTone, 0.0), 1.1)), focus);
    // Particles in flight between figures burn brighter.
    vec3 color = mix(uColorA, uColorB, clamp(aSeed.w + near * 0.8 + band + travel * 0.6, 0.0, 1.0));
    vec3 ink = mix(uRed, asLight(aPrint.w), smoothstep(0.15, 0.6, land));
    // Mixed as light, shown as the screen expects it (sRGB).
    color = mix(color, ink, printed);
    color = mix(pow(color, vec3(0.41666)) * 1.055 - 0.055, color * 12.92, vec3(lessThanEqual(color, vec3(0.0031308))));
    vColor = vec4(color, mix(alpha, faint * faint * smoothstep(0.0, 0.12, uReveal) * mix(0.75, 1.0, land), printed));
    vHard = mix(max(uHard, focus * 0.8), 1.0, printed);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec4 vColor;
  varying float vHard;
  varying vec2 vBack;

  void main() {
    float far = length(gl_PointCoord - 0.5);
    float r = far / vBack.x;
    float soft = pow(smoothstep(0.5, 0.0, r), 1.5);
    float hard = smoothstep(0.5, 0.32, r);
    float dot = mix(soft, hard, vHard) * vColor.a;
    float all = max(dot, smoothstep(0.5, 0.44, far) * vBack.y);
    gl_FragColor = vec4(vColor.rgb * dot / max(all, 1e-4), all);
  }
`;

// ------------------------------------------------------------------- notes

export type Note =
  /** The canvas's size on screen, and the screen's. */
  | { is: 'layout'; size: number; ratio: number; compact: boolean; vw: number; vh: number }
  /** Where the figure is: `stage` 2.5 is halfway from the third to the fourth,
      `intro` 1 is on the loading screen. */
  | { is: 'pose'; stage: number; intro: number; left: number; top: number; scale: number; scroll: number }
  | { is: 'pointer'; x: number; y: number; inside: boolean; blocked: boolean }
  | { is: 'theme'; light: boolean }
  /** How far the page will have loaded in `ms` from now, and along which curve;
      the print gathers in step with it, by its own clock: the page may be too
      busy to send another. */
  | { is: 'load'; value: number; ms: number; curve: Curve }
  /** All is in, and the shutter clicks: a ring runs through the print. */
  | { is: 'click' }
  /** The loading screen opens. */
  | { is: 'open' }
  /** A click on the figure. */
  | { is: 'poke' }
  /** Draw every frame (1), every second one (2)... and with what share of the grains. */
  | { is: 'pace'; every: number; grains: number };

export interface SculptureOptions {
  count: number;
  light: boolean;
  reduceMotion: boolean;
  /** Whether the loading screen is up: the figure starts as the print, and waits for its progress. */
  loading: boolean;
}

export interface Sculpture {
  note: (note: Note) => void;
  /** Once per frame, with the frame's own time in ms. */
  frame: (now: number) => void;
  stop: () => void;
}

const UNIFORMS = [
  'uView', 'uLens', 'uMorph', 'uTime', 'uSize', 'uPixel', 'uReveal', 'uScatter', 'uSwirl', 'uVel', 'uPulse', 'uPulseRadius',
  'uMouse', 'uTanHalf', 'uFocus', 'uFocusSize', 'uColorA', 'uColorB', 'uOpacity', 'uHard',
  'uPrint', 'uDot', 'uRing', 'uWait', 'uRed', 'uBack',
] as const;
const ATTRIBUTES = [['aFrom', 3], ['aTo', 3], ['aScatter', 3], ['aSeed', 4], ['aTone', 1], ['aPrint', 4]] as const;

const TAN_HALF = Math.tan((CAMERA_FOV * Math.PI) / 360);
const VISIBLE_HALF = CAMERA_DISTANCE * TAN_HALF;
const LENS = (() => {
  const near = 0.1;
  const far = 50;
  const f = 1 / TAN_HALF;
  return new Float32Array([f, 0, 0, 0, 0, f, 0, 0, 0, 0, -(far + near) / (far - near), -1, 0, 0, (-2 * far * near) / (far - near), 0]);
})();

/** Null where there is no WebGL. */
export function createSculpture(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  { count, light, reduceMotion, loading }: SculptureOptions,
  tell: (event: 'formed' | 'software') => void,
): Sculpture | null {
  const asked: WebGLContextAttributes = { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
  const gl = (canvas.getContext('webgl2', asked) ?? canvas.getContext('webgl', asked)) as WebGLRenderingContext | null;
  if (!gl) return null;
  const card = gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER;
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(String(gl.getParameter(card)))) tell('software');

  // The portrait (the loading screen's figure and the hero's) is made for the
  // current theme, and made again in place when the theme changes.
  const first = portraitShape(count, light);
  const print = loading ? printShape(first.pos, count, !light) : new Float32Array(count * 4);
  // With the print there are more dots than grains.
  const total = print.length / 4;
  const portrait = wrap(first.pos, 3, count, total);
  const tone = new Float32Array(total).fill(-1);
  tone.set(first.tone);
  // The others are made when they are first asked for, or while nothing else goes on.
  const shapes: (Float32Array | undefined)[] = [portrait];
  const shapeOf = (i: number) => (shapes[i] ??= wrap(SHAPES[FIGURES[i - 1]](count), 3, count, total));
  const scatter = new Float32Array(total * 3);
  const seeds = new Float32Array(total * 4);
  for (let i = 0; i < total; i++) {
    const d = randomUnit();
    const r = SCATTER_MIN + Math.random() * SCATTER_SPREAD;
    scatter.set([d[0] * r, d[1] * r, d[2] * r], i * 3);
    const sparkle = Math.random() < 0.03;
    seeds.set(
      [Math.random(), sparkle ? 1.8 + Math.random() * 0.6 : 0.55 + Math.random() * 1.0, 1 + Math.random() * 3, sparkle ? 1 : Math.random() * 0.45],
      i * 4,
    );
  }

  // ------------------------------------------------------------- WebGL
  type Place = Partial<Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>>;
  let at: Place = {};
  let buffers: Partial<Record<(typeof ATTRIBUTES)[number][0], WebGLBuffer | null>> = {};
  let shownFrom = -1;
  let shownTo = -1;
  let lost = false;

  const fill = (name: (typeof ATTRIBUTES)[number][0], data: Float32Array, usage: number = gl.STATIC_DRAW) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name] ?? null);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  };
  const applyTheme = () => {
    const theme = light ? THEMES.light : THEMES.dark;
    gl.uniform3fv(at.uColorA ?? null, asLight(theme.a));
    gl.uniform3fv(at.uColorB ?? null, asLight(theme.b));
    gl.uniform1f(at.uHard ?? null, theme.hard);
    gl.uniform3fv(at.uRed ?? null, asLight(light ? LOOSE.light : LOOSE.dark));
    gl.uniform1f(at.uBack ?? null, light ? 0 : 1);
    if (light) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
  };
  const setUp = () => {
    const program = gl.createProgram();
    if (!program) return false;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    ATTRIBUTES.forEach(([name], i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Place;
    buffers = {};
    ATTRIBUTES.forEach(([name, size], i) => {
      buffers[name] = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name] ?? null);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    });
    fill('aScatter', scatter);
    fill('aSeed', seeds);
    fill('aTone', tone);
    fill('aPrint', print);
    gl.uniformMatrix4fv(at.uLens ?? null, false, LENS);
    gl.uniform1f(at.uTanHalf ?? null, TAN_HALF);
    gl.uniform1f(at.uSwirl ?? null, reduceMotion ? 0.25 : 1);
    gl.enable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    applyTheme();
    shownFrom = -1;
    shownTo = -1;
    return true;
  };
  if (!setUp()) return null;

  // A graphics driver can take the context away (sleep, a driver update) and
  // give it back later: everything on the card is made again then.
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
  };
  const onRestored = () => {
    lost = !setUp();
    resized = true;
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  const showPair = (from: number, to: number) => {
    if (from !== shownFrom) fill('aFrom', shapeOf(from), gl.DYNAMIC_DRAW);
    if (to !== shownTo) fill('aTo', shapeOf(to), gl.DYNAMIC_DRAW);
    shownFrom = from;
    shownTo = to;
  };

  // --------------------------------------------------------- what it hears
  let box = { size: 0, ratio: 1, compact: false, vw: 1, vh: 1 };
  let pose = { stage: 0, intro: loading ? 1 : 0, left: 0, top: 0, scale: 1, scroll: 0 };
  let pointer = { x: -1e4, y: -1e4, inside: false, blocked: false };
  // The run of the load that is on: from where, to where, since when, for how long.
  let load = { from: 0, to: 0, since: 0, ms: 1, curve: [0, 0, 1, 1] as Curve };
  let every = 1;
  let grains = 1;
  // Done just before the next drawing: a new size empties the canvas.
  let resized = true;
  const resize = () => {
    resized = false;
    const pixels = Math.max(1, Math.floor(box.size * box.ratio));
    if (canvas.width !== pixels) canvas.width = pixels;
    if (canvas.height !== pixels) canvas.height = pixels;
    gl.viewport(0, 0, pixels, pixels);
  };

  // ------------------------------------------------------------ movement
  // Seconds since start, advanced by the (clamped) frame time, so the figure
  // turns in even steps.
  let time = 0;
  let last = 0;
  let placed = false;
  let lastScroll = 0;
  let lastLeft = 0;
  let velocity = 0;
  let spin = 0;
  let rotY = 0.6;
  let rotX = 0;
  let bank = 0;
  let twirl = 0;
  let mouse = 0;
  let reveal = 0;
  let pulseAge = 99;
  let pulseGain = 1;
  let portraitWeight = 0;
  let lastSettled = -1;
  // Without the loading screen, the dust gathers on a timer.
  let opened = !loading;
  // Whether the first figure has formed (and rippled) since the page loaded.
  let formed = false;
  let frames = 0;
  const drawThisFrame = createFrameDivider();
  const pulse = (gain = 1) => {
    pulseAge = 0;
    pulseGain = gain;
  };

  const view = new Float32Array(16);
  /** Turned round x, y and z, scaled, and moved away from the camera. */
  const setView = (x: number, y: number, z: number, s: number) => {
    const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    view.set([
      c * e * s, (a * f + b * e * d) * s, (b * f - a * e * d) * s, 0,
      -c * f * s, (a * e - b * f * d) * s, (b * e + a * f * d) * s, 0,
      d * s, -b * c * s, a * c * s, 0,
      0, 0, -CAMERA_DISTANCE, 1,
    ]);
    gl.uniformMatrix4fv(at.uView ?? null, false, view);
  };

  const frame = (now: number) => {
    const gap = last ? Math.max(0, now - last) : 0;
    last = now;
    const draw = drawThisFrame(gap) && ++frames % every === 0;
    const dt = gap ? Math.min(gap / 1000, 0.05) : 1 / 60;
    time += dt;
    if (lost || !placed || !box.size) return;
    const { stage, intro } = pose;
    const scrolled = pose.scroll - lastScroll;
    lastScroll = pose.scroll;

    // The morph, scrubbed by the scroll. On the loading screen the figure is
    // the portrait, which turns into the hero's as it glides into place.
    const from = Math.min(Math.floor(stage), FIGURE_COUNT - 1);
    const to = Math.min(from + 1, FIGURE_COUNT - 1);
    const morph = to === from ? 0 : stage - from;
    // The portrait is drawn crisp (aFrom: the hero is the first figure, so it
    // is always the one being left).
    const heroWeight = from === 0 ? 1 : 0;
    portraitWeight = Math.max(intro, heroWeight * (1 - morph));

    // A new figure has just formed: a soft pulse runs through it.
    const settled = Math.round(stage);
    if (settled !== lastSettled && Math.abs(stage - settled) < 0.02) {
      if (lastSettled >= 0) pulse(0.55);
      lastSettled = settled;
    }

    // Scroll speed streaks the particles; sliding sideways banks the figure.
    velocity = damp(velocity, clamp(scrolled / Math.max(dt, 1e-3) / 2600, -1, 1), 6, dt);
    const slide = (pose.left - lastLeft) / Math.max(dt, 1e-3) / Math.max(box.vw, 1);
    lastLeft = pose.left;
    bank = damp(bank, clamp(-slide * 0.5, -0.5, 0.5), 5, dt);

    // Pointer: tilt toward it from anywhere, push particles when close.
    const localX = ((pointer.x - pose.left) / box.size) * 2 - 1;
    const localY = -(((pointer.y - pose.top) / box.size) * 2 - 1);
    const near = pointer.inside && !pointer.blocked && Math.abs(localX) < 1.2 && Math.abs(localY) < 1.2;
    mouse = damp(mouse, near ? 1 : 0, 6, dt);
    const tilt = pointer.inside ? clamp((pointer.y / Math.max(box.vh, 1)) * 2 - 1, -1, 1) * 0.22 : 0;
    rotX = damp(rotX, tilt, 3, dt);

    // Rotation: a slow turn, the scroll winds it on, clicks spin it.
    spin = damp(spin, 0, 1.6, dt);
    if (!reduceMotion) rotY += dt * (0.16 + spin + intro * 0.45) + scrolled * 0.0011;
    // Flat figures face front and sway; blend by how much of the mix they are.
    const facing = Math.max(intro, FRONT_FACING[from] * (1 - morph) + FRONT_FACING[to] * morph);
    if (!reduceMotion) twirl += dt * spin * 1.6;
    twirl = damp(twirl, Math.round(twirl / TAU) * TAU, spin > 0.4 ? 0 : 1.4, dt);
    // The portrait only breathes a little from side to side.
    const sway = (reduceMotion ? 0 : Math.sin(time * 0.45) * SWAY * (1 - portraitWeight * 0.7)) + twirl;
    const off = ((((rotY - sway) % TAU) + TAU * 1.5) % TAU) - Math.PI;
    const yaw = sway + off * (1 - facing);
    // On the loading screen the portrait stands upright and faces front.
    const tiltOf = VIEW_TILT[from] * (1 - morph) + VIEW_TILT[to] * morph;

    // Entrance and shockwave.
    if (!loading) reveal = clamp((time - REVEAL_DELAY) / REVEAL_TIME, 0, 1);
    // In step with the loading, the way its ink flows (SplashScreen); complete once it opens.
    else if (reduceMotion) reveal = 1;
    else if (opened) reveal = damp(reveal, 1, 5, dt);
    else reveal = lerp(load.from, load.to, onCurve(load.curve, clamp((now - load.since) / load.ms, 0, 1)));
    // The first figure ripples once as it forms: the dust has all arrived and
    // the portrait has glided into place.
    if (!formed && intro === 0 && reveal > 0.98) {
      formed = true;
      if (!reduceMotion) pulse(0.8);
      tell('formed');
    }
    pulseAge += dt;
    if (formed) {
      const missing = FIGURES.findIndex((_, i) => !shapes[i + 1]);
      if (missing >= 0) shapeOf(missing + 1);
    }
    if (!draw && !resized) return;
    if (resized) resize();

    if (intro > 0) {
      // A page that opens further down (a reload keeps its place) has the
      // portrait turn into the figure there on its way.
      const there = Math.round(stage);
      showPair(0, there);
      gl.uniform1f(at.uMorph ?? null, there === 0 ? 0 : 1 - intro);
    } else {
      showPair(from, to);
      gl.uniform1f(at.uMorph ?? null, morph);
    }
    const theme = light ? THEMES.light : THEMES.dark;
    setView(rotX * (1 - intro * 0.6) + intro * 0.04 + tiltOf * (1 - intro), yaw, bank, pose.scale * (1 + Math.sin(time * 1.1) * 0.015));
    gl.uniform1f(at.uFocus ?? null, Math.max(intro, heroWeight));
    // The portrait's grains grow with it to keep the face as solid.
    gl.uniform1f(at.uFocusSize ?? null, (box.compact ? 1.4 : 0.87) * pose.scale);
    // Fewer grains are drawn larger, so the figure stays as full.
    gl.uniform1f(at.uSize ?? null, 16 * (box.size / 700) * theme.size * Math.pow(grains, -0.35));
    gl.uniform1f(at.uPixel ?? null, box.ratio);
    gl.uniform1f(at.uPrint ?? null, loading ? intro : 0);
    gl.uniform1f(at.uDot ?? null, (PITCH * PHOTO.unit * pose.scale * box.size * box.ratio) / (TAN_HALF * EDGE));
    // Round the lens, and inside the canvas.
    const free = (VISIBLE_HALF * 0.97) / pose.scale - LENS_UP;
    const ring = Math.min(0.92, free * 0.86);
    gl.uniform2f(at.uRing ?? null, ring, Math.min(0.95, free - ring));
    gl.uniform1f(at.uWait ?? null, reduceMotion ? 0 : 1);
    gl.uniform1f(at.uOpacity ?? null, theme.opacity * (box.compact ? lerp(COMPACT_OPACITY, 1, portraitWeight) : 1));
    gl.uniform1f(at.uVel ?? null, reduceMotion ? 0 : velocity);
    gl.uniform3f(at.uMouse ?? null, localX, localY, mouse);
    // Keep the outermost dust inside the canvas at the current scale.
    gl.uniform1f(at.uScatter ?? null, Math.min(1, (VISIBLE_HALF * 0.94) / ((SCATTER_MIN + SCATTER_SPREAD) * pose.scale)));
    gl.uniform1f(at.uReveal ?? null, reveal);
    gl.uniform1f(at.uPulse ?? null, pulseGain * Math.exp(-pulseAge * 1.4) * (pulseAge < 4 ? 1 : 0));
    gl.uniform1f(at.uPulseRadius ?? null, pulseAge * 2.2);
    gl.uniform1f(at.uTime ?? null, time);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, intro > 0 ? total : Math.round(count * grains));
  };

  return {
    frame,
    note: (note) => {
      if (note.is === 'pose') {
        pose = note;
        if (!placed) {
          placed = true;
          lastScroll = note.scroll;
          lastLeft = note.left;
        }
      } else if (note.is === 'pointer') pointer = note;
      else if (note.is === 'layout') {
        box = note;
        resized = true;
      } else if (note.is === 'load') load = { from: reveal, to: note.value, since: last || performance.now(), ms: note.ms, curve: note.curve };
      else if (note.is === 'click') pulse(0.9);
      else if (note.is === 'open') opened = true;
      else if (note.is === 'pace') ({ every, grains } = note);
      else if (note.is === 'poke') {
        pulse();
        spin += 3.5 * (1 - portraitWeight);
      } else if (note.light !== light) {
        light = note.light;
        const next = portraitShape(count, light);
        portrait.set(wrap(next.pos, 3, count, total));
        tone.set(next.tone);
        if (!lost) {
          fill('aTone', tone);
          applyTheme();
        }
        shownFrom = -1; // copy the figures again on the next frame
        shownTo = -1;
        pulse();
        // A flat portrait would show its edge mid-turn, so it only ripples.
        spin += 2.2 * (1 - portraitWeight);
      }
    },
    stop: () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
