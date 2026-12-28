import React, { useEffect, useRef } from 'react';
import { cancelFrame, frame } from 'framer-motion';
import { appSignals } from '@/lib/appSignals';
import { clamp, damp, lerp } from '@/lib/ease';
import { frameTime } from '@/lib/frameTime';
import { scrub, type Scrub } from '@/lib/scrub';
import { easeTo, onPace, pace } from '@/lib/pace';
import { isPageHeld, onPageHeld, onViewportScroll, viewport } from '@/lib/viewport';
import type { Note, Sculpture, SculptureOptions } from './sculpture/scene';
import type { FromWorker, ToWorker } from './sculpture/worker';

/*
 * Brass sculpture: a cloud of brass particles that stands beside the page and
 * takes a new shape in every section.
 *
 *   (loading)   Ayush's photo     (printed in dots, lib/photoPrint.ts)
 *   hero        his portrait      (dust from the photo, portraitPoints.ts),
 *                                 in the viewfinder of ui/PortraitFrame.tsx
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
 *
 * It is drawn in a worker (sculpture/scene.ts), 60 times a second, whatever the
 * page is doing. The page only works out where it stands: while it scrolls,
 * and while the figure glides out of the loading screen. At rest nothing here
 * runs, so the page's own thread sleeps.
 */

const SECTIONS = ['hero', 'experience', 'projects', 'skills', 'education', 'contact'];
// How far toward the middle the sculpture swoops between figures, as a share
// of the screen width, and how much it lifts on the way.
const SWOOP_X = 0.2;
const SWOOP_Y = 0.06;

const COUNT_DESKTOP = 6500;
const COUNT_COMPACT = 3200;
const MAX_PIXEL_RATIO = 1.5;
// The portrait's height as a share of the canvas, and its width as a share of
// its height, both measured from the drawing.
const PORTRAIT_TALL = 0.93;
const PORTRAIT_ASPECT = 0.667;
// The sculpture is born on the loading screen: it starts at once, between the
// brackets there ([data-boot-slot] in index.html), as his photo, whose dots
// gather in step with the load. When the screen opens it glides into its place
// in the first section, and the dots turn into the dust of the portrait. If it starts after that (a remount), it gathers on its own instead.
const GLIDE_TIME = 1.15;
// How much of the height between the loading screen's brackets it takes.
const INTRO_FILL = 0.92;
// And never more than this, or the edge of the canvas cuts his hair: on tablets the brackets are taller than that.
const INTRO_MOST = 1.04;

// Pointing at or clicking one of these never counts as touching the
// sculpture: they sit in front of it or have their own click behaviour.
const BLOCKING_SELECTOR = [
  'a', 'button', 'input', 'textarea', 'select', 'label', 'summary', 'img', 'video',
  'p', 'h1', 'h2', 'h3', 'h4', 'li', 'header', 'footer',
  '[role="button"]', '[contenteditable="true"]', '[class*="rounded"]',
  '.spot-card', '.x-sheet', '.xf', '.vc', '.kb', '.ed-degree', '.ed-card',
].join(',');

/** How far off the screen's corner the canvas can be, in pixels. */
const REACH = 10000;

const isBlocked = (target: EventTarget | null) =>
  target instanceof Element && target.closest(BLOCKING_SELECTOR) !== null;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const isLight = () => document.documentElement.classList.contains('light');

/** Whoever draws the figure: a worker, or the page itself. */
interface Drawer {
  tell: (note: Note) => void;
  stop: () => void;
}

const drawInWorker = (canvas: HTMLCanvasElement, start: SculptureOptions, hear: (message: FromWorker | 'broken') => void): Drawer => {
  const worker = new Worker(new URL('./sculpture/worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => hear(data);
  worker.onerror = () => hear('broken');
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage({ start, canvas: offscreen } satisfies ToWorker, [offscreen]);
  return { tell: (note) => worker.postMessage(note), stop: () => worker.terminate() };
};

/** For browsers without a canvas for workers (Safari before 17). */
const drawOnPage = (canvas: HTMLCanvasElement, start: SculptureOptions, hear: (message: FromWorker) => void): Drawer => {
  const waiting: Note[] = [];
  let sculpture: Sculpture | null = null;
  let stopped = false;
  const tick = ({ timestamp }: { timestamp: number }) => {
    if (!document.hidden) sculpture?.frame(frameTime(timestamp));
  };
  void import('./sculpture/scene').then(({ createSculpture }) => {
    if (stopped) return;
    sculpture = createSculpture(canvas, start, hear);
    if (!sculpture) return hear('no-webgl');
    waiting.forEach(sculpture.note);
    frame.render(tick, true);
    hear('ready');
  }).catch(() => hear('no-webgl'));
  return {
    tell: (note) => (sculpture ? sculpture.note(note) : waiting.push(note)),
    stop: () => {
      stopped = true;
      cancelFrame(tick);
      sculpture?.stop();
    },
  };
};

const canUseWorker = () =>
  typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype;

// The canvas is created here and removed on teardown, together with its
// WebGL context. Every remount (hot reload in development) gets a fresh
// canvas, so old contexts are released instead of piling up until the
// browser runs out of GPU memory and the tab crashes.
const startSculpture = (host: HTMLElement) => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compactQuery = window.matchMedia('(max-width: 767px)');
  let canvas: HTMLCanvasElement;
  let drawer: Drawer | null = null;
  // The canvas slides across by its rail and up and down by itself: each a
  // paused animation set by hand, so that moving it costs next to nothing
  // (lib/scrub.ts). Their paths run from REACH before the screen's corner to
  // REACH after it.
  const rail = document.createElement('div');
  rail.className = 'brass-rail';
  host.appendChild(rail);
  const across = scrub(rail, [`translateX(${-REACH}px)`, `translateX(${REACH}px)`], 2 * REACH);
  let along: Scrub | null = null;
  // The last note of each kind, for a drawer that takes over.
  const notes = new Map<Note['is'], Note>();
  const tell = (note: Note) => {
    if (note.is !== 'poke') notes.set(note.is, note);
    drawer?.tell(note);
  };

  // Canvas placement on screen, set by layout().
  let vw = 0;
  let vh = 0;
  let size = 0;
  let compact = false;
  let top = 0;
  let left = 0;
  // 1 while on the loading screen, easing to 0 as the sculpture glides into place.
  let intro = appSignals.has('splash-reveal') ? 0 : 1;
  /** Behind the page from now on. */
  const land = () => {
    rail.classList.remove('is-intro');
    appSignals.emit('figure-landed');
  };
  if (!intro) land();

  const begin = (inWorker: boolean) => {
    canvas = document.createElement('canvas');
    canvas.className = 'brass-sculpture';
    canvas.setAttribute('aria-hidden', 'true');
    rail.classList.toggle('is-intro', intro > 0);
    rail.appendChild(canvas);
    along = scrub(canvas, [`translateY(${-REACH}px)`, `translateY(${REACH}px)`], 2 * REACH);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    const options: SculptureOptions = {
      count: compactQuery.matches ? COUNT_COMPACT : COUNT_DESKTOP,
      light: isLight(),
      reduceMotion,
      loading: !appSignals.has('splash-reveal'),
    };
    const giveUp = () => {
      drawer?.stop();
      drawer = null;
      canvas.remove();
    };
    drawer = (inWorker ? drawInWorker : drawOnPage)(canvas, options, (message: FromWorker | 'broken') => {
      if (message === 'ready') appSignals.emit('scene-settled');
      else if (message === 'formed') appSignals.emit('portrait-formed');
      // No graphics card: whatever is drawn takes the processor from the scroll.
      else if (message === 'software') easeTo(2);
      else if (inWorker) {
        giveUp();
        begin(false);
        place();
      } else {
        giveUp();
        appSignals.emit('scene-settled');
      }
    });
    notes.forEach((note) => drawer?.tell(note));
  };

  // The portrait is made again for the other theme. Classes on <html> change
  // all the time (Lenis marks every scroll's start and end, the reveals add
  // their own), but the scene only answers to a real switch.
  let shownLight = isLight();
  const themeObserver = new MutationObserver(() => {
    if (isLight() === shownLight) return;
    shownLight = isLight();
    tell({ is: 'theme', light: shownLight });
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ---------------------------------------------------------- layout
  let rootRem = 16;
  // Where the hero holds the portrait: the viewfinder's box, which CSS places
  // at every screen size. It is fixed on screen, so it can be measured at any
  // scroll position.
  const held = { cx: 0, cy: 0, tall: 0, scale: 1 };
  const layout = () => {
    vw = document.documentElement.clientWidth;
    rootRem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    vh = window.innerHeight;
    compact = compactQuery.matches;
    const box = document.querySelector('[data-portrait-box]')?.getBoundingClientRect();
    if (box?.width) {
      held.cx = box.left + box.width / 2;
      held.cy = box.top + box.height / 2;
      held.tall = Math.min(box.height, box.width / PORTRAIT_ASPECT);
    }
    size = compact ? Math.min(vw * 0.95, vh * 0.55) : Math.min(vh * 0.84, vw * 0.46);
    // Never smaller than the portrait needs, or the canvas would cut it.
    size = Math.round(Math.max(size, held.tall));
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    held.scale = held.tall ? held.tall / (PORTRAIT_TALL * size) : 1;
    top = compact ? vh * 0.26 : (vh - size) / 2 + 28;
    tell({ is: 'layout', size, ratio: Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO), compact, vw, vh });
    measureAnchors();
    if (intro > 0) measureIntro();
    place();
    move();
  };
  // On wide screens the page content is capped (max-w-7xl), so the figure
  // rests by the content's right edge instead of the far edge of the screen.
  const restX = () => {
    if (compact) return (vw - size) / 2;
    const contentRight = vw / 2 + Math.min(vw, 80 * rootRem) / 2;
    return Math.min(vw - size - vw * 0.015, contentRight - size * 0.82);
  };

  // Where the loading screen's brackets are (#boot in index.html), and the
  // scale that fits the portrait between them.
  const start = { cx: 0, cy: 0, scale: 0.6 };
  function measureIntro() {
    const box = document.querySelector('[data-boot-slot]')?.getBoundingClientRect();
    if (!box?.width || !size) return false;
    start.cx = box.left + box.width / 2;
    start.cy = box.top + box.height / 2;
    start.scale = Math.min(INTRO_MOST, (box.height * INTRO_FILL) / (PORTRAIT_TALL * size));
    return true;
  }

  // Scroll positions where each section takes over the screen.
  let anchors: number[] = [];
  function measureAnchors() {
    const scrollY = window.scrollY;
    anchors = SECTIONS.flatMap((name) => {
      const el = document.getElementById(name);
      return el ? [el.getBoundingClientRect().top + scrollY - vh * 0.45] : [];
    });
    if (anchors.length) anchors[0] = Math.min(anchors[0], 0);
  }

  // A continuous stage: 2.0 is the third section's figure, 2.5 is halfway to
  // the fourth. The morph happens over the screen or so before a section.
  const stageAt = (y: number) => {
    if (anchors.length < 2) return 0;
    let i = 0;
    while (i < anchors.length - 1 && y >= anchors[i + 1]) i++;
    if (i === anchors.length - 1) return i;
    const next = anchors[i + 1];
    const span = Math.max(1, Math.min(vh * 0.9, (next - anchors[i]) * 0.75));
    return i + clamp((y - (next - span)) / span, 0, 1);
  };

  // ------------------------------------------------------------ where it is
  let stage = 0;
  let glide = -1; // seconds since the loading screen opened
  let lastFrame = 0;
  let moving = false;
  let figureScale = 1;
  let canvasY = 0;

  const place = () => {
    const from = Math.min(Math.floor(stage), anchors.length - 1);
    const morph = from >= anchors.length - 1 ? 0 : stage - from;
    // 1 while the viewfinder holds the portrait, easing out as it changes.
    const hold = held.tall && from === 0 ? 1 - easeInOutCubic(morph) : 0;
    // The brackets it stands in give it its size, here and on the loading screen.
    figureScale = lerp(lerp(1, held.scale, hold), start.scale, intro);
    // Swoop toward the middle and back while the figure changes.
    const swoop = Math.sin(Math.PI * easeInOutCubic(morph));
    left = restX() - (compact ? 0 : swoop * vw * SWOOP_X);
    canvasY = top - swoop * vh * SWOOP_Y;
    left = lerp(left, held.cx - size / 2, hold);
    canvasY = lerp(canvasY, held.cy - size / 2, hold);
    if (intro > 0) {
      left = lerp(left, start.cx - size / 2, intro);
      canvasY = lerp(canvasY, start.cy - size / 2, intro);
    }
    across.to(REACH + left);
    along?.to(REACH + canvasY);
    tell({ is: 'pose', stage, intro, left, top: canvasY, scale: figureScale, scroll: viewport.scrollY });
  };

  const tick = ({ timestamp }: { timestamp: number }) => {
    const now = frameTime(timestamp);
    const dt = lastFrame ? Math.min(Math.max(0, now - lastFrame) / 1000, 0.05) : 1 / 60;
    lastFrame = now;
    // From the loading screen into place.
    if (glide >= 0 && intro > 0) {
      glide += dt;
      intro = 1 - easeInOutCubic(clamp(glide / GLIDE_TIME, 0, 1));
      if (intro === 0) land();
    }
    const goal = stageAt(viewport.scrollY);
    stage = damp(stage, goal, 9, dt);
    if (Math.abs(goal - stage) < 0.0004) stage = goal;
    place();
    checkOver();
    if (stage === goal && (intro === 0 || glide < 0)) {
      moving = false;
      cancelFrame(tick);
    }
  };
  /** Follow the page again, until the figure has caught up with it. In
      framer-motion's render step: after Lenis has moved the page and every read
      of the frame is done, so its writes never force a layout. */
  const move = () => {
    if (moving) return;
    moving = true;
    lastFrame = 0;
    frame.render(tick, true);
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
    measureTimer = window.setTimeout(() => {
      measureAnchors();
      move();
    }, 200);
  });
  pageObserver.observe(document.body);

  // --------------------------------------------------------- pointer
  const pointer = { x: -1e4, y: -1e4, inside: false, blocked: false };
  let hovering = false;
  const handAt = { x: 0, y: 0 };
  const isOverFigure = (x: number, y: number) => {
    const cx = left + size / 2;
    const cy = canvasY + size / 2;
    return Math.hypot(x - cx, y - cy) < size * 0.36 * Math.max(figureScale, 0.12);
  };
  // Over the figure the pointer is a hand. Set as the cursor of the whole page,
  // it made the browser work out the style of everything on the page again (40 ms
  // on a good laptop) each time the pointer came onto the figure or left it.
  // So it is the cursor of a small clear patch that goes along with the pointer.
  const hand = document.createElement('div');
  hand.className = 'brass-hand';
  host.appendChild(hand);
  /** What is under the pointer, below the patch. */
  const under = (event: MouseEvent) =>
    event.target === hand ? document.elementsFromPoint(event.clientX, event.clientY).find((el) => el !== hand) ?? null : event.target;
  const holdHand = () => {
    hand.toggleAttribute('data-on', hovering);
    // The viewfinder's corners close in on the portrait.
    document.querySelector('.vf')?.toggleAttribute('data-near', hovering);
    if (!hovering) return;
    [handAt.x, handAt.y] = [pointer.x, pointer.y];
    hand.style.translate = `${pointer.x}px ${pointer.y}px`;
  };
  const checkOver = () => {
    const over = pointer.inside && !pointer.blocked && isOverFigure(pointer.x, pointer.y);
    if (over === hovering) return;
    hovering = over;
    holdHand();
  };
  const tellPointer = () => {
    checkOver();
    // The patch is wide: it only follows when the pointer nears its edge.
    if (hovering && Math.hypot(pointer.x - handAt.x, pointer.y - handAt.y) > 40) holdHand();
    tell({ is: 'pointer', ...pointer });
  };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.inside = true;
    pointer.blocked = isBlocked(under(event));
    frame.render(tellPointer);
  };
  const onMouseOut = (event: MouseEvent) => {
    if (event.relatedTarget) return;
    pointer.inside = false;
    frame.render(tellPointer);
  };
  const onClick = (event: MouseEvent) => {
    if (isBlocked(under(event)) || !isOverFigure(event.clientX, event.clientY)) return;
    tell({ is: 'poke' });
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('mouseout', onMouseOut);
  window.addEventListener('click', onClick);

  begin(canUseWorker());
  layout();
  stage = stageAt(window.scrollY);
  // The loading screen is up and its stage measured: start there.
  if (intro > 0 && !measureIntro()) {
    intro = 0;
    land();
  }
  place();

  const offScroll = onViewportScroll(() => {
    move();
    // Something else may slide under the pointer now: the patch must not be in its way.
    if (!hovering) return;
    pointer.inside = false;
    frame.render(tellPointer);
  });
  const offLoad = appSignals.onLoad((load) => tell({ is: 'load', ...load }));
  const offShutter = appSignals.on('shutter', () => tell({ is: 'click' }));
  const offReveal = appSignals.on('splash-reveal', () => {
    tell({ is: 'open' });
    glide = 0;
    move();
  });
  // Under an open dialog it is not drawn at all.
  const tellPace = () => {
    const { figureEvery, figureGrains } = pace();
    tell({ is: 'pace', every: isPageHeld() ? Infinity : figureEvery, grains: figureGrains });
  };
  const offPace = onPace(tellPace);
  const offHeld = onPageHeld(tellPace);

  return () => {
    cancelFrame(tick);
    cancelFrame(tellPointer);
    cancelAnimationFrame(resizeFrame);
    window.clearTimeout(measureTimer);
    offScroll();
    offLoad();
    offShutter();
    offReveal();
    offPace();
    offHeld();
    themeObserver.disconnect();
    pageObserver.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('mouseout', onMouseOut);
    window.removeEventListener('click', onClick);
    hand.remove();
    drawer?.stop();
    across.stop();
    rail.remove();
  };
};

export const BrassSculpture: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => (hostRef.current ? startSculpture(hostRef.current) : undefined), []);
  return <div ref={hostRef} className="contents" aria-hidden="true" />;
};
