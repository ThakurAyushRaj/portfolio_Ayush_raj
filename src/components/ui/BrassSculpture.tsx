import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { appSignals } from '@/lib/appSignals';

/*
 * Brass sculpture: a cloud of brass particles that stands beside the page and
 * takes a new shape in every section.
 *
 *   hero        armillary sphere  (the brass instrument the scroll dial is cut from)
 *   experience  double helix      (two strands growing together over time)
 *   projects    lattice cube      (things built from parts)
 *   skills      torus knot        (many tools, one tangle)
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
// Radius of the armillary's outer rings, which line up with the stage's edge.
const INTRO_RING_RADIUS = 1.1;
// Dust starts this far out (object units) and must stay inside the canvas.
const SCATTER_MIN = 1.3;
const SCATTER_SPREAD = 0.9;

// Dark: soft glowing brass dust, added onto the ink. Light: firmer bronze
// dots laid over the paper, like ink, since light added to paper vanishes.
const THEMES = {
  dark: { a: 0xc5a476, b: 0xf4e3c3, opacity: 1, hard: 0, size: 1, blending: THREE.AdditiveBlending },
  light: { a: 0x7d5c2a, b: 0xa8803f, opacity: 0.85, hard: 1, size: 1.1, blending: THREE.NormalBlending },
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

const sphere = (r: number, lat: number, lon: number): Point => [
  r * Math.cos(lat) * Math.cos(lon),
  r * Math.sin(lat),
  r * Math.cos(lat) * Math.sin(lon),
];

const armillary = (n: number) => {
  const rings = [
    { r: 1.02, tilt: [0.42, 0, 0.22] as const },
    { r: 0.9, tilt: [1.3, 0.5, 0] as const },
    { r: 1.1, tilt: [-0.3, 0, 1.15] as const },
  ];
  const latitudes = [-60, -30, 0, 30, 60].map((d) => (d * Math.PI) / 180);
  return build(n, () => {
    const u = Math.random();
    if (u < 0.42) {
      // The globe at the centre, drawn as latitude and meridian lines.
      if (Math.random() < 0.5) return jitter(sphere(0.55, pick(latitudes), Math.random() * TAU), 0.006);
      const lon = Math.floor(Math.random() * 6) * (Math.PI / 6);
      return jitter(sphere(0.55, (Math.random() - 0.5) * Math.PI, lon), 0.006);
    }
    if (u < 0.9) {
      const ring = pick(rings);
      const a = Math.random() * TAU;
      const p = jitter([ring.r * Math.cos(a), 0, ring.r * Math.sin(a)], 0.012);
      return rotate(p, ring.tilt[0], ring.tilt[1], ring.tilt[2]);
    }
    const d = randomUnit();
    const r = 0.25 + Math.random() * 1.0;
    return [d[0] * r, d[1] * r, d[2] * r];
  });
};

const helix = (n: number) => {
  const turns = 1.4;
  const radius = 0.46;
  const rungs = 18;
  return build(n, () => {
    const u = Math.random();
    let p: Point;
    if (u < 0.66) {
      const y = rand(1.05);
      const a = y * turns * TAU + (Math.random() < 0.5 ? 0 : Math.PI);
      p = jitter([radius * Math.cos(a), y, radius * Math.sin(a)], 0.022);
    } else if (u < 0.92) {
      const k = Math.floor(Math.random() * rungs);
      const y = -1.05 + ((k + 0.5) * 2.1) / rungs;
      const a = y * turns * TAU;
      const a1: Point = [radius * Math.cos(a), y, radius * Math.sin(a)];
      const a2: Point = [-a1[0], y, -a1[2]];
      p = jitter(onSegment(a1, a2), 0.01);
    } else {
      const y = rand(1.1);
      const a = Math.random() * TAU;
      const r = 0.75 + Math.random() * 0.25;
      p = [r * Math.cos(a), y, r * Math.sin(a)];
    }
    return rotate(p, 0, 0, 0.32);
  });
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

const torusKnot = (n: number) =>
  build(n, () => {
    const phi = Math.random() * TAU;
    const r = 0.66 + 0.3 * Math.cos(3 * phi);
    const centre: Point = [r * Math.cos(2 * phi), r * Math.sin(2 * phi), 0.3 * Math.sin(3 * phi)];
    const d = randomUnit();
    const t = 0.085 * Math.sqrt(Math.random());
    return rotate([centre[0] + d[0] * t, centre[1] + d[1] * t, centre[2] + d[2] * t], 0.35, 0, 0);
  });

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

const SHAPES: Record<ShapeName, (n: number) => Float32Array> = {
  hero: armillary,
  experience: helix,
  projects: lattice,
  skills: torusKnot,
  education: mortarboard,
  contact: paperPlane,
};

// ----------------------------------------------------------------- shaders

const vertexShader = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec3 aScatter;
  attribute vec4 aSeed; // x: delay, y: size, z: twinkle speed, w: colour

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

  varying float vAlpha;
  varying float vMix;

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
    p += flow(p * 2.0, uTime * 0.4 + d * 12.0) * 0.012 * uSwirl;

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

    float twinkle = 0.6 + 0.4 * sin(uTime * aSeed.z + d * 40.0);
    gl_PointSize = uSize * aSeed.y * uPixel * (1.0 + near * 1.3 + band * 1.6 + travel * 0.35) / -mv.z;
    vAlpha = twinkle * r * (0.85 + 0.3 * near + band);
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

  void main() {
    float r = length(gl_PointCoord - 0.5);
    float soft = pow(smoothstep(0.5, 0.0, r), 1.5);
    float hard = smoothstep(0.5, 0.32, r);
    float a = mix(soft, hard, uHard);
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

  const shapes = SECTIONS.map((name) => SHAPES[name](count));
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
  const themeObserver = new MutationObserver(() => {
    applyTheme();
    pulse();
    spin += 2.2;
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
  const onResize = () => {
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
    spin += 3.5;
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('mouseout', onMouseOut);
  window.addEventListener('click', onClick);

  // ------------------------------------------------------------ loop
  // Seconds since start, advanced by the (clamped) frame time.
  let time = 0;
  let lastFrame = performance.now();
  // Without the splash, the dust gathers on a timer.
  const revealStart = introMix > 0 ? -1 : REVEAL_DELAY;
  const offReveal = appSignals.on('splash-reveal', () => {
    if (introMix > 0) glideStart = time;
  });

  let frame = 0;
  let shownFrom = -1;
  let shownTo = -1;
  let stage = stageAt(window.scrollY);
  let lastScrollY = window.scrollY;
  let velocity = 0;
  let spin = 0;
  let rotY = 0.6;
  let rotX = 0;
  let bank = 0;
  let lastX = restX();
  let mouseStrength = 0;
  let lastSettled = -1;

  const showPair = (from: number, to: number) => {
    if (from === shownFrom && to === shownTo) return;
    shownFrom = from;
    shownTo = to;
    fromAttr.copyArray(shapes[SECTIONS.indexOf(anchors[from].name)]);
    toAttr.copyArray(shapes[SECTIONS.indexOf(anchors[to].name)]);
    fromAttr.needsUpdate = true;
    toAttr.needsUpdate = true;
  };

  const tick = () => {
    frame = requestAnimationFrame(tick);
    const now = performance.now();
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    time += dt;
    if (document.hidden || anchors.length === 0) return;

    const scrollY = window.scrollY;
    const scrollDelta = scrollY - lastScrollY;
    lastScrollY = scrollY;

    // Stage and morph, scrubbed by scroll.
    stage = damp(stage, stageAt(scrollY), 9, dt);
    const from = Math.min(Math.floor(stage), anchors.length - 1);
    const to = Math.min(from + 1, anchors.length - 1);
    const morph = to === from ? 0 : stage - from;
    showPair(from, to);
    uniforms.uMorph.value = morph;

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


    // From the splash stage into place.
    if (glideStart >= 0 && introMix > 0) {
      introMix = 1 - easeInOutCubic(clamp((time - glideStart) / GLIDE_TIME, 0, 1));
      if (introMix === 0) canvas.classList.remove('is-intro');
    }
    if (introMix > 0) {
      left = lerp(left, intro.cx - size / 2, introMix);
      y = lerp(y, intro.cy - size / 2, introMix);
    }
    figureScale = lerp(1, intro.scale, introMix);
    canvasY = y;
    canvas.style.transform = `translate3d(${left.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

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
    // On the splash it leans back a little, so the gathering vortex reads.
    group.rotation.set(rotX + introMix * 0.28, rotY, bank);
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
    pulseAge += dt;
    uniforms.uPulse.value = pulseGain * Math.exp(-pulseAge * 1.4) * (pulseAge < 4 ? 1 : 0);
    uniforms.uPulseRadius.value = pulseAge * 2.2;
    uniforms.uTime.value = time;

    renderer.render(scene, camera);
  };

  showPair(0, 0);
  frame = requestAnimationFrame(tick);
  appSignals.emit('scene-settled');

  return () => {
    cancelAnimationFrame(frame);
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
