import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { cancelFrame, frame } from 'framer-motion';
import { appSignals } from '@/lib/appSignals';
import { createFrameDivider } from '@/lib/frameDivider';
import { frameTime } from '@/lib/frameTime';
import { viewport } from '@/lib/viewport';
import { PORTRAIT_POINTS } from '@/components/ui/portraitPoints';

/*
 * Brass sculpture: a cloud of brass particles that stands beside the page and
 * takes a new shape in every section.
 *
 *   hero        Ayush's portrait  (dust from his photo, portraitPoints.ts)
 *   experience  bar climb         (stepping up growth bars toward a flag)
 *   projects    lattice cube      (things built from parts)
 *   skills      stacked layers    (the stack in tech stack)
 *   education   mortarboard
 *   contact     paper plane       (send a message)
 *
 * The morph is scrubbed by the scroll position: it moves exactly as far as the
 * page does and plays backwards when you scroll back. It stands on the right,
 * clear of the section headings on the left, and between two figures it
 * swoops in an arc toward the middle of the screen and back. Fast scrolling
 * streaks the particles, the cursor pushes them aside, and a click on the
 * sculpture sends a shockwave through it.
 */

type ShapeName = 'hero' | 'experience' | 'projects' | 'skills' | 'education' | 'contact';

const SECTIONS: ShapeName[] = ['hero', 'experience', 'projects', 'skills', 'education', 'contact'];
// Flat figures that only read from the front: while one is formed the turn
// gives way to a gentle sway around the front, and a click twirls it once.
const FRONT_FACING = new Set<ShapeName>(['hero', 'experience']);
const SWAY = 0.42;
// Figures drawn level that read best seen a little from above.
const VIEW_TILT: Partial<Record<ShapeName, number>> = { skills: 0.36 };
// How far toward the middle the sculpture swoops between figures, as a share
// of the screen width, and how much it lifts on the way.
const SWOOP_X = 0.2;
const SWOOP_Y = 0.06;

const COUNT_DESKTOP = 6500;
const COUNT_COMPACT = 3200;
const MAX_PIXEL_RATIO = 1.5;
const CAMERA_FOV = 35;
const CAMERA_DISTANCE = 4.3;
// The sculpture is born on the splash screen: it starts at once, sits above
// the splash's ink centred on its stage (.splash__stage), and its dust gathers
// in step with the load progress. When the splash opens it glides into its
// place beside the hero. If it starts after the splash is gone (a remount),
// it gathers on its own over REVEAL_TIME instead.
const INIT_DELAY_MS = 0;
const REVEAL_DELAY = 0.25;
const REVEAL_TIME = 2.2;
const GLIDE_TIME = 1.15;
// Outer radius of the hero figure, which lines up with the splash stage's edge.
const INTRO_RING_RADIUS = 1.1;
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
  dark: { a: 0x7a7a7a, b: 0xc4210d, opacity: 1, hard: 0, size: 1, blending: THREE.AdditiveBlending },
  light: { a: 0x0b1d26, b: 0xbf2e1b, opacity: 0.8, hard: 1, size: 1.1, blending: THREE.NormalBlending },
};

// Pointing at or clicking one of these never counts as touching the
// sculpture: they sit in front of it or have their own click behaviour.
const BLOCKING_SELECTOR = [
  'a', 'button', 'input', 'textarea', 'select', 'label', 'summary', 'img', 'video',
  'p', 'h1', 'h2', 'h3', 'h4', 'li', 'header', 'footer',
  '[role="button"]', '[contenteditable="true"]', '[class*="rounded"]',
  '.glass-panel', '.browser', '.glitch-card', '.glass-card', '.flip-card', '.resume-3d-card',
].join(',');

const isBlocked = (target: EventTarget | null) =>
  target instanceof Element && target.closest(BLOCKING_SELECTOR) !== null;

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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

// The splash figure: Ayush's portrait in dust (portraitPoints.ts). Takes the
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
    const extra = i >= pool ? 0.012 : 0;
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = byte(j + k) * 1.2 + (Math.random() - 0.5) * (0.006 + extra);
    tone[i] = byte(j + 3);
  }
  return { pos, tone };
};

// The hero's figure is the portrait, made per theme in startSculpture.
const SHAPES: Record<Exclude<ShapeName, 'hero'>, (n: number) => Float32Array> = {
  experience: barClimb,
  projects: lattice,
  skills: stackLayers,
  education: mortarboard,
  contact: paperPlane,
};

// ----------------------------------------------------------------- shaders

const vertexShader = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec3 aScatter;
  attribute vec4 aSeed; // x: delay, y: size, z: twinkle speed, w: colour
  attribute float aTone; // the portrait grain's brightness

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
  uniform float uPortraitScale; // the portrait is drawn larger in the hero

  varying float vAlpha;
  varying float vMix;
  varying float vFocus;

  vec3 flow(vec3 p, float t) {
    return vec3(
      sin(p.y * 3.1 + t),
      sin(p.z * 2.7 + t * 1.3),
      sin(p.x * 3.3 + t * 0.7)
    );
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
    vFocus = focus;
    p *= mix(1.0, uPortraitScale, focus);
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
    float band = exp(-pow((dist - uPulseRadius) * 4.5, 2.0)) * uPulse;
    p += normalize(p + 1e-4) * band * 0.22;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);

    // Fast scrolling leaves the particles trailing behind the page.
    mv.y -= uVel * (0.12 + d * 0.5);

    // The cursor pushes particles aside, in screen space.
    vec2 pointer = uMouse.xy * uTanHalf * -mv.z;
    vec2 away = mv.xy - pointer;
    float near = exp(-dot(away, away) / 0.085) * uMouse.z;
    mv.xy += normalize(away + 1e-4) * near * 0.34;

    gl_Position = projectionMatrix * mv;

    float twinkle = mix(0.6 + 0.4 * sin(uTime * aSeed.z + d * 40.0), 0.92, focus);
    gl_PointSize = uSize * mix(aSeed.y, uFocusSize, focus) * uPixel * (1.0 + near * 1.3 + band * 1.6 + travel * 0.35) / -mv.z;
    // Portrait grains: small and bright; midtones fall away so the face reads airy, not dense.
    vAlpha = twinkle * r * (0.85 + 0.3 * near + band) * mix(1.0, min(1.0, 1.55 * pow(aTone, 1.1)), focus);
    // Particles in flight between figures burn brighter.
    vMix = aSeed.w + near * 0.8 + band + travel * 0.6;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uHard;

  varying float vAlpha;
  varying float vMix;
  varying float vFocus;

  void main() {
    float r = length(gl_PointCoord - 0.5);
    float soft = pow(smoothstep(0.5, 0.0, r), 1.5);
    float hard = smoothstep(0.5, 0.32, r);
    float a = mix(soft, hard, max(uHard, vFocus * 0.8));
    vec3 color = mix(uColorA, uColorB, clamp(vMix, 0.0, 1.0));
    gl_FragColor = vec4(color, a * vAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

// ------------------------------------------------------------------ scene

// The canvas is created here and removed on teardown, together with its
// WebGL context. Every remount (hot reload in development) gets a fresh
// canvas, so old contexts are released instead of piling up until the
// browser runs out of GPU memory and the tab crashes.
const startSculpture = (host: HTMLElement) => {
  const canvas = document.createElement('canvas');
  canvas.className = 'brass-sculpture';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  } catch {
    canvas.remove();
    appSignals.emit('scene-settled');
    return () => {};
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compactQuery = window.matchMedia('(max-width: 767px)');
  const count = compactQuery.matches ? COUNT_COMPACT : COUNT_DESKTOP;

  // The portrait (the splash figure and the hero's) is made for the current
  // theme and remade in place when the theme changes.
  const isLight = () => document.documentElement.classList.contains('light');
  let portraitInk = isLight();
  const { pos: portrait, tone: portraitTone } = portraitShape(count, portraitInk);
  const shapes = SECTIONS.map((name) => (name === 'hero' ? portrait : SHAPES[name](count)));
  const scatter = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const d = randomUnit();
    const r = SCATTER_MIN + Math.random() * SCATTER_SPREAD;
    scatter.set([d[0] * r, d[1] * r, d[2] * r], i * 3);
    const sparkle = Math.random() < 0.03;
    seeds.set(
      [Math.random(), sparkle ? 1.8 + Math.random() * 0.6 : 0.55 + Math.random() * 1.0, 1 + Math.random() * 3, sparkle ? 1 : Math.random() * 0.45],
      i * 4,
    );
  }

  const geometry = new THREE.BufferGeometry();
  const fromAttr = new THREE.BufferAttribute(shapes[0].slice(), 3);
  const toAttr = new THREE.BufferAttribute(shapes[0].slice(), 3);
  fromAttr.setUsage(THREE.DynamicDrawUsage);
  toAttr.setUsage(THREE.DynamicDrawUsage);
  // three needs a position attribute to know the draw count and bounds.
  geometry.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
  geometry.setAttribute('aFrom', fromAttr);
  geometry.setAttribute('aTo', toAttr);
  geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const toneAttr = new THREE.BufferAttribute(portraitTone, 1);
  geometry.setAttribute('aTone', toneAttr);

  const uniforms = {
    uMorph: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: 13 },
    uPixel: { value: renderer.getPixelRatio() },
    uReveal: { value: 0 },
    uScatter: { value: 1 },
    uSwirl: { value: reduceMotion ? 0.25 : 1 },
    uVel: { value: 0 },
    uPulse: { value: 0 },
    uPulseRadius: { value: 0 },
    uMouse: { value: new THREE.Vector3(0, 0, 0) },
    uTanHalf: { value: Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2)) },
    uColorA: { value: new THREE.Color() },
    uColorB: { value: new THREE.Color() },
    uOpacity: { value: 1 },
    uHard: { value: 0 },
    uFocus: { value: 0 },
    uFocusSize: { value: compactQuery.matches ? 1.2 : 0.75 }, // set per frame: larger in the hero
    uPortraitScale: { value: 1 },
  };
  let sizeScale = 1;

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  const group = new THREE.Group();
  group.add(points);

  const scene = new THREE.Scene();
  scene.add(group);
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 50);
  camera.position.set(0, 0, CAMERA_DISTANCE);

  // Canvas placement on screen, set by layout().
  let vw = 0;
  let vh = 0;
  let size = 0;
  let compact = false;
  let top = 0;
  let left = 0;

  // ----------------------------------------------------------- theme
  // How much of the figure on screen is the portrait (set each frame).
  let portraitWeight = 0;
  let pulseAge = 99;
  let pulseGain = 1;
  const pulse = (gain = 1) => {
    pulseAge = 0;
    pulseGain = gain;
  };
  const applyTheme = () => {
    const theme = document.documentElement.classList.contains('light') ? THEMES.light : THEMES.dark;
    uniforms.uColorA.value.setHex(theme.a);
    uniforms.uColorB.value.setHex(theme.b);
    uniforms.uOpacity.value = theme.opacity;
    uniforms.uHard.value = theme.hard;
    sizeScale = theme.size;
    uniforms.uSize.value = 16 * (size / 700) * sizeScale;
    material.blending = theme.blending;
  };
  applyTheme();
  // Classes on <html> change all the time: Lenis marks every scroll's start
  // and end, and the theme curtain and the reveals add their own. Only a real
  // switch between light and dark recolours the figure and ripples through it;
  // anything else would send a ripple at random, on a still page too.
  let shownLight = isLight();
  const themeObserver = new MutationObserver(() => {
    if (isLight() === shownLight) return;
    shownLight = isLight();
    applyTheme();
    if (isLight() !== portraitInk) {
      portraitInk = isLight();
      const next = portraitShape(count, portraitInk);
      portrait.set(next.pos);
      portraitTone.set(next.tone);
      toneAttr.needsUpdate = true;
      shownFrom = -1; // copy the figures again on the next frame
      shownTo = -1;
    }
    pulse();
    // A flat portrait would show its edge mid-turn, so it only ripples.
    spin += 2.2 * (1 - portraitWeight);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ---------------------------------------------------------- layout
  let rootRem = 16;
  const layout = () => {
    vw = document.documentElement.clientWidth;
    rootRem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    vh = window.innerHeight;
    compact = compactQuery.matches;
    size = Math.round(compact ? Math.min(vw * 0.95, vh * 0.55) : Math.min(vh * 0.84, vw * 0.46));
    top = compact ? vh * 0.26 : (vh - size) / 2 + 28;
    renderer.setSize(size, size, false);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    uniforms.uSize.value = 16 * (size / 700) * sizeScale;
    measureAnchors();
    if (introMix > 0) measureIntro();
  };
  // On wide screens the page content is capped (max-w-7xl), so the figure
  // rests by the content's right edge instead of the far edge of the screen.
  const restX = () => {
    if (compact) return (vw - size) / 2;
    const contentRight = vw / 2 + Math.min(vw, 80 * rootRem) / 2;
    return Math.min(vw - size - vw * 0.015, contentRight - size * 0.82);
  };

  // Where the splash stage is, and the scale that fits the rings to it.
  const intro = { cx: 0, cy: 0, scale: 0.6 };
  const visibleHalf = CAMERA_DISTANCE * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  function measureIntro() {
    const box = document.querySelector('.splash__stage')?.getBoundingClientRect();
    if (!box || !box.width || !size) return false;
    intro.cx = box.left + box.width / 2;
    intro.cy = box.top + box.height / 2;
    intro.scale = box.width / 2 / ((INTRO_RING_RADIUS / visibleHalf) * (size / 2));
    return true;
  }
  // 1 while on the splash, easing to 0 as the sculpture glides into place.
  let introMix = appSignals.has('splash-reveal') ? 0 : 1;
  let glideStart = -1;

  // Scroll positions where each section takes over the screen.
  let anchors: { name: ShapeName; y: number }[] = [];
  function measureAnchors() {
    const scrollY = window.scrollY;
    anchors = SECTIONS.flatMap((name) => {
      const el = document.getElementById(name);
      if (!el) return [];
      return [{ name, y: el.getBoundingClientRect().top + scrollY - vh * 0.45 }];
    });
    if (anchors.length) anchors[0].y = Math.min(anchors[0].y, 0);
  }

  // A continuous stage: 2.0 is the third section's figure, 2.5 is halfway to
  // the fourth. The morph happens over the screen or so before a section.
  const stageAt = (y: number) => {
    if (anchors.length < 2) return 0;
    let i = 0;
    while (i < anchors.length - 1 && y >= anchors[i + 1].y) i++;
    if (i === anchors.length - 1) return i;
    const next = anchors[i + 1].y;
    const span = Math.max(1, Math.min(vh * 0.9, (next - anchors[i].y) * 0.75));
    return i + clamp((y - (next - span)) / span, 0, 1);
  };

  let resizeFrame = 0;
  // Phones resize the window while scrolling, as the address bar slides away
  // and back. Laying out again then would change the figure's size mid-scroll
  // and reallocate its canvas, a visible hitch; only a width change (rotation)
  // or a big height change (keyboard, split view) lays it out again there.
  const touchOnly = !window.matchMedia('(any-pointer: fine)').matches;
  let laidOutW = window.innerWidth;
  let laidOutH = window.innerHeight;
  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (touchOnly && w === laidOutW && Math.abs(h - laidOutH) < 160) return;
    laidOutW = w;
    laidOutH = h;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(layout);
  };
  window.addEventListener('resize', onResize);
  // Sections change height as images, fonts and lazy content arrive.
  let measureTimer = 0;
  const pageObserver = new ResizeObserver(() => {
    window.clearTimeout(measureTimer);
    measureTimer = window.setTimeout(measureAnchors, 200);
  });
  pageObserver.observe(document.body);
  layout();
  // The splash is up and its stage measured: start in intro mode.
  if (introMix > 0 && measureIntro()) canvas.classList.add('is-intro');
  else introMix = 0;

  // --------------------------------------------------------- pointer
  const pointer = { x: -1e4, y: -1e4, inside: false, blocked: false };
  let hovering = false;
  // The figure as drawn this frame: canvas position and scale.
  let canvasY = top;
  let figureScale = 1;
  const isOverFigure = (x: number, y: number) => {
    const cx = left + size / 2;
    const cy = canvasY + size / 2;
    return Math.hypot(x - cx, y - cy) < size * 0.36 * Math.max(figureScale, 0.12);
  };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.inside = true;
    pointer.blocked = isBlocked(event.target);
  };
  const onMouseOut = (event: MouseEvent) => {
    if (!event.relatedTarget) pointer.inside = false;
  };
  const onClick = (event: MouseEvent) => {
    if (isBlocked(event.target) || !isOverFigure(event.clientX, event.clientY)) return;
    pulse();
    spin += 3.5 * (1 - portraitWeight);
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('mouseout', onMouseOut);
  window.addEventListener('click', onClick);

  // ------------------------------------------------------------ loop
  // Seconds since start, advanced by the (clamped) frame time: the frame's
  // own time (see frameTime), so the figure turns in even steps.
  let time = 0;
  let lastFrame = 0;
  // Without the splash, the dust gathers on a timer.
  const revealStart = introMix > 0 ? -1 : REVEAL_DELAY;
  const offReveal = appSignals.on('splash-reveal', () => {
    if (introMix > 0) glideStart = time;
  });

  // The figure moves every frame, but its particles are drawn about 60 times
  // a second at most (see frameDivider): on a 120 Hz screen drawing every
  // frame cost twice the GPU work for no visible gain.
  const drawThisFrame = createFrameDivider();
  let lastTransform = '';
  let shownFrom = -1;
  let shownTo = -1;
  let stage = stageAt(window.scrollY);
  let lastScrollY = window.scrollY;
  let velocity = 0;
  let spin = 0;
  let rotY = 0.6;
  let rotX = 0;
  let bank = 0;
  let twirl = 0;
  let lastX = restX();
  let mouseStrength = 0;
  let lastSettled = -1;
  // Whether the first figure has formed (and rippled) since the page loaded.
  let formed = false;

  const showPair = (from: number, to: number) => {
    if (from === shownFrom && to === shownTo) return;
    shownFrom = from;
    shownTo = to;
    fromAttr.copyArray(shapes[SECTIONS.indexOf(anchors[from].name)]);
    toAttr.copyArray(shapes[SECTIONS.indexOf(anchors[to].name)]);
    fromAttr.needsUpdate = true;
    toAttr.needsUpdate = true;
  };

  // The splash pair: portrait into the first section's figure.
  const showIntro = () => {
    if (shownFrom === -2) return;
    shownFrom = -2;
    shownTo = -2;
    fromAttr.copyArray(portrait);
    toAttr.copyArray(shapes[Math.max(0, SECTIONS.indexOf(anchors[0]?.name ?? 'hero'))]);
    fromAttr.needsUpdate = true;
    toAttr.needsUpdate = true;
  };

  const tick = ({ timestamp }: { timestamp: number }) => {
    const now = frameTime(timestamp);
    const gap = lastFrame ? Math.max(0, now - lastFrame) : 0;
    lastFrame = now;
    const draw = drawThisFrame(gap);
    const dt = gap ? Math.min(gap / 1000, 0.05) : 1 / 60;
    time += dt;
    if (document.hidden || anchors.length === 0) return;

    const scrollY = viewport.scrollY;
    const scrollDelta = scrollY - lastScrollY;
    lastScrollY = scrollY;

    // From the splash stage into place (introMix 1 -> 0).
    if (glideStart >= 0 && introMix > 0) {
      introMix = 1 - easeInOutCubic(clamp((time - glideStart) / GLIDE_TIME, 0, 1));
      if (introMix === 0) canvas.classList.remove('is-intro');
    }

    // Stage and morph, scrubbed by scroll. On the splash the figure is the
    // portrait, which turns into the hero figure as it glides into place.
    stage = damp(stage, stageAt(scrollY), 9, dt);
    const from = Math.min(Math.floor(stage), anchors.length - 1);
    const to = Math.min(from + 1, anchors.length - 1);
    const morph = to === from ? 0 : stage - from;
    // The portrait is drawn crisp on the splash and in the hero (aFrom: the
    // hero is the first figure, so it is always the one being left).
    const heroWeight = anchors[from].name === 'hero' ? 1 : 0;
    uniforms.uFocus.value = Math.max(introMix, heroWeight);
    // On the splash the figure is drawn small and dense; in the hero it is
    // larger, so its grains grow to keep the face as solid.
    uniforms.uFocusSize.value = (compact ? 1.0 : 0.62) * (1 + 0.4 * (1 - introMix));
    // The splash ring holds it at its own size; in the hero it is a size larger.
    uniforms.uPortraitScale.value = 1 + 0.18 * (1 - introMix);
    portraitWeight = Math.max(introMix, heroWeight * (1 - morph));
    if (introMix > 0) {
      showIntro();
      uniforms.uMorph.value = 1 - introMix;
    } else {
      showPair(from, to);
      uniforms.uMorph.value = morph;
    }

    // Swoop toward the middle and back while the figure changes.
    const swoop = Math.sin(Math.PI * easeInOutCubic(morph));
    left = restX() - (compact ? 0 : swoop * vw * SWOOP_X);
    let y = top - swoop * vh * SWOOP_Y;

    // A new figure has just formed: a soft pulse runs through it.
    const settledIndex = Math.round(stage);
    if (settledIndex !== lastSettled && Math.abs(stage - settledIndex) < 0.02) {
      if (lastSettled >= 0) pulse(0.55);
      lastSettled = settledIndex;
    }


    if (introMix > 0) {
      left = lerp(left, intro.cx - size / 2, introMix);
      y = lerp(y, intro.cy - size / 2, introMix);
    }
    figureScale = lerp(1, intro.scale, introMix);
    canvasY = y;
    const transform = `translate3d(${left.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    if (transform !== lastTransform) {
      lastTransform = transform;
      canvas.style.transform = transform;
    }

    // Scroll speed streaks the particles; sliding sideways banks the figure.
    velocity = damp(velocity, clamp(scrollDelta / Math.max(dt, 1e-3) / 2600, -1, 1), 6, dt);
    uniforms.uVel.value = reduceMotion ? 0 : velocity;
    const slide = (left - lastX) / Math.max(dt, 1e-3) / Math.max(vw, 1);
    lastX = left;
    bank = damp(bank, clamp(-slide * 0.5, -0.5, 0.5), 5, dt);

    // Pointer: tilt toward it from anywhere, push particles when close.
    const localX = ((pointer.x - left) / size) * 2 - 1;
    const localY = -(((pointer.y - canvasY) / size) * 2 - 1);
    const near = pointer.inside && !pointer.blocked && Math.abs(localX) < 1.2 && Math.abs(localY) < 1.2;
    mouseStrength = damp(mouseStrength, near ? 1 : 0, 6, dt);
    uniforms.uMouse.value.set(localX, localY, mouseStrength);
    const over = pointer.inside && !pointer.blocked && isOverFigure(pointer.x, pointer.y);
    if (over !== hovering) {
      hovering = over;
      document.body.classList.toggle('sculpture-hover', over);
    }
    const tiltTarget = pointer.inside ? clamp((pointer.y / Math.max(vh, 1)) * 2 - 1, -1, 1) * 0.22 : 0;
    rotX = damp(rotX, tiltTarget, 3, dt);

    // Rotation: a slow turn, the scroll winds it on, clicks spin it.
    spin = damp(spin, 0, 1.6, dt);
    if (!reduceMotion) rotY += dt * (0.16 + spin + introMix * 0.45) + scrollDelta * 0.0011;
    // Flat figures face front and sway; blend by how much of the mix they are.
    const facing = Math.max(
      introMix,
      (FRONT_FACING.has(anchors[from].name) ? 1 - morph : 0) + (FRONT_FACING.has(anchors[to].name) ? morph : 0),
    );
    if (!reduceMotion) twirl += dt * spin * 1.6;
    twirl = damp(twirl, Math.round(twirl / TAU) * TAU, spin > 0.4 ? 0 : 1.4, dt);
    // The portrait only breathes a little from side to side.
    const sway = (reduceMotion ? 0 : Math.sin(time * 0.45) * SWAY * (1 - Math.max(introMix, heroWeight * (1 - morph)) * 0.7)) + twirl;
    const off = ((((rotY - sway) % TAU) + TAU * 1.5) % TAU) - Math.PI;
    const yaw = sway + off * (1 - facing);
    // On the splash the portrait stands upright and faces front.
    const viewTilt = (VIEW_TILT[anchors[from].name] ?? 0) * (1 - morph) + (VIEW_TILT[anchors[to].name] ?? 0) * morph;
    group.rotation.set(rotX * (1 - introMix * 0.6) + introMix * 0.04 + viewTilt * (1 - introMix), yaw, bank);
    group.scale.setScalar(figureScale * (1 + Math.sin(time * 1.1) * 0.015));
    // Keep the outermost dust inside the canvas at the current scale.
    uniforms.uScatter.value = Math.min(1, (visibleHalf * 0.94) / ((SCATTER_MIN + SCATTER_SPREAD) * figureScale));

    // Entrance and shockwave.
    if (revealStart >= 0) {
      uniforms.uReveal.value = clamp((time - revealStart) / REVEAL_TIME, 0, 1);
    } else {
      // In step with the splash's load progress; complete once it opens.
      const goal = glideStart >= 0 ? 1 : appSignals.loadProgress;
      uniforms.uReveal.value = damp(uniforms.uReveal.value, goal, glideStart >= 0 ? 5 : 3.5, dt);
    }
    // The first figure ripples once as it forms: the dust has all arrived and,
    // after the splash, the portrait has glided into place.
    if (!formed && introMix === 0 && uniforms.uReveal.value > 0.98) {
      formed = true;
      if (!reduceMotion) pulse(0.8);
    }
    pulseAge += dt;
    uniforms.uPulse.value = pulseGain * Math.exp(-pulseAge * 1.4) * (pulseAge < 4 ? 1 : 0);
    uniforms.uPulseRadius.value = pulseAge * 2.2;
    uniforms.uTime.value = time;

    if (draw) renderer.render(scene, camera);
  };

  if (introMix > 0) showIntro();
  else showPair(0, 0);
  // In framer-motion's render step: after Lenis has moved the page and every
  // read of the frame is done, so this write never forces a layout.
  frame.render(tick, true);
  appSignals.emit('scene-settled');

  return () => {
    cancelFrame(tick);
    cancelAnimationFrame(resizeFrame);
    window.clearTimeout(measureTimer);
    offReveal();
    themeObserver.disconnect();
    pageObserver.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('mouseout', onMouseOut);
    window.removeEventListener('click', onClick);
    document.body.classList.remove('sculpture-hover');
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
};

export const BrassSculpture: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      if (hostRef.current) stop = startSculpture(hostRef.current);
      else appSignals.emit('scene-settled');
    }, INIT_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      stop?.();
    };
  }, []);

  return <div ref={hostRef} className="contents" aria-hidden="true" />;
};
