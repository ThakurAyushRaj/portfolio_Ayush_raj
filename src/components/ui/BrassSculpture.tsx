import React, { useEffect, useRef } from 'react';
import { cancelFrame, frame } from 'framer-motion';
import { appSignals } from '@/lib/appSignals';
import { damp } from '@/lib/ease';
import { frameTime } from '@/lib/frameTime';
import { easeTo, onPace, pace } from '@/lib/pace';
import { pageScroll } from '@/lib/scrub';
import { isPageHeld, onPageHeld, onViewportScroll, viewport } from '@/lib/viewport';
import { changeBefore, GLIDE, GLIDE_MS, stageAt, standAt, startOf, type Room } from './sculpture/stand';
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
 * None of it waits for the page's own thread, which on a busy or slow computer
 * is late for most pictures. It is drawn in a worker (sculpture/scene.ts), 60
 * times a second, whatever the page is doing. Its way over the screen is an
 * animation tied to the scroll (ScrollTimeline), and the glide out of the
 * loading screen another, so the browser moves it together with the page. From
 * here the worker only hears how far the page has scrolled. Browsers that
 * cannot tie it (Firefox, older Safari) have it follow by hand.
 */

const SECTIONS = ['hero', 'experience', 'projects', 'skills', 'education', 'contact'];
/** Each change from one figure to the next is a curve: this many straight bits. */
const BITS = 16;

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

const isBlocked = (target: EventTarget | null) =>
  target instanceof Element && target.closest(BLOCKING_SELECTOR) !== null;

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
  // The rail goes where the page's scroll takes it; the canvas on it only
  // moves on its own when it comes from somewhere else (glideFrom).
  const rail = document.createElement('div');
  rail.className = 'brass-rail';
  host.appendChild(rail);
  // The last note of each kind, for a drawer that takes over.
  const notes = new Map<Note['is'], Note>();
  const tell = (note: Note) => {
    if (note.is !== 'poke') notes.set(note.is, note);
    drawer?.tell(note);
  };

  // Set by layout().
  let room: Room = { size: 0, vw: 0, vh: 0, compact: false, behind: 0, rest: { left: 0, top: 0 }, held: { cx: 0, cy: 0, scale: 1 }, boot: { cx: 0, cy: 0, scale: 0.6 } };
  /** On the loading screen. */
  let waiting = !appSignals.has('splash-reveal');
  /** Behind the page from now on. */
  const land = () => {
    rail.classList.remove('is-intro');
    appSignals.emit('figure-landed');
  };
  if (!waiting) land();

  const begin = (inWorker: boolean) => {
    canvas = document.createElement('canvas');
    canvas.className = 'brass-sculpture';
    canvas.setAttribute('aria-hidden', 'true');
    rail.classList.toggle('is-intro', waiting);
    rail.appendChild(canvas);
    canvas.style.width = canvas.style.height = `${room.size}px`;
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
      else if (message === 'late') easeTo(1);
      else if (inWorker) {
        giveUp();
        begin(false);
        lay();
      } else {
        giveUp();
        appSignals.emit('scene-settled');
      }
    });
    notes.forEach((note) => drawer?.tell(note));
  };

  // The portrait is made again for the other theme. Classes on <html> change
  // all the time (the reveals add their own), but the scene only answers to a real switch.
  let shownLight = isLight();
  const themeObserver = new MutationObserver(() => {
    if (isLight() === shownLight) return;
    shownLight = isLight();
    tell({ is: 'theme', light: shownLight });
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // ---------------------------------------------------------- layout
  const layout = () => {
    // The page's width without its scrollbar. (While the site loads there is no
    // scrollbar yet, only the room kept for it, which clientWidth of <html> leaves out.)
    const vw = document.body.offsetWidth;
    const vh = window.innerHeight;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const compact = compactQuery.matches;
    // Where the hero holds the portrait: the viewfinder's box, which CSS places
    // at every screen size. It is fixed on screen, so it can be measured at any
    // scroll position. And where the loading screen's brackets are (index.html).
    const box = document.querySelector('[data-portrait-box]')?.getBoundingClientRect();
    const slot = waiting ? document.querySelector('[data-boot-slot]')?.getBoundingClientRect() : undefined;
    const tall = box?.width ? Math.min(box.height, box.width / PORTRAIT_ASPECT) : 0;
    // Never smaller than the portrait needs, or the canvas would cut it.
    const size = Math.round(Math.max(compact ? Math.min(vw * 0.95, vh * 0.55) : Math.min(vh * 0.84, vw * 0.46), tall));
    canvas.style.width = canvas.style.height = `${size}px`;
    // On wide screens the page content is capped (max-w-7xl), so the figure
    // rests by the content's right edge instead of the far edge of the screen.
    const contentRight = vw / 2 + Math.min(vw, 80 * rem) / 2;
    const rest = {
      left: compact ? (vw - size) / 2 : Math.min(vw - size - vw * 0.015, contentRight - size * 0.82),
      top: compact ? vh * 0.26 : (vh - size) / 2 + 28,
    };
    const held = box && tall
      ? { cx: box.left + box.width / 2, cy: box.top + box.height / 2, scale: tall / (PORTRAIT_TALL * size) }
      : { cx: rest.left + size / 2, cy: rest.top + size / 2, scale: 1 };
    // The scale that fits the portrait between the brackets.
    const boot = slot?.width
      ? { cx: slot.left + slot.width / 2, cy: slot.top + slot.height / 2, scale: Math.min(INTRO_MOST, (slot.height * INTRO_FILL) / (PORTRAIT_TALL * size)) }
      : waiting ? held : room.boot;
    room = { size, vw, vh, compact, behind: vw < 1024 ? 1 : vw < 1180 ? 0.6 : 0, rest, held, boot };
    tell({ is: 'layout', ratio: Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO), ...room });
    measureAnchors();
    lay();
  };

  // Scroll positions where each section takes over the screen.
  let anchors: number[] = [];
  const measureAnchors = () => {
    anchors = SECTIONS.flatMap((name) => {
      const el = document.getElementById(name);
      return el ? [el.getBoundingClientRect().top + window.scrollY - room.vh * 0.45] : [];
    });
    if (anchors.length) anchors[0] = Math.min(anchors[0], 0);
  };

  // ------------------------------------------------------------ where it is
  const goal = () => stageAt(anchors, room.vh, viewport.scrollY);
  const spot = (stage: number) => {
    const { left, top } = standAt(room, stage);
    return { transform: `translate(${left}px, ${top}px)` };
  };
  /** The rail's way through all its places: along the scroll, or, by hand, along the stages. */
  let way: Animation | undefined;
  let stage = 0;
  const lay = () => {
    way?.cancel();
    stage = goal();
    const last = Math.max(0, anchors.length - 1);
    const end = anchors[last];
    if (waiting || !pageScroll || !(end > 0)) {
      // At least two, though the page may not be there yet: a path of one point starts at the screen's corner.
      way = rail.animate(Array.from({ length: Math.max(2, last * BITS + 1) }, (_, i) => spot(Math.min(last, i / BITS))), { duration: Math.max(1, last * 1000), fill: 'both' });
      way.pause();
      way.currentTime = stage * 1000;
    } else {
      const path = anchors.slice(1).flatMap((_, i) => {
        const { from, to } = changeBefore(anchors, room.vh, i + 1);
        return Array.from({ length: BITS + 1 }, (_, bit) => ({ offset: (from + ((to - from) * bit) / BITS) / end, ...spot(i + bit / BITS) }));
      }).filter(({ offset }) => offset > 0 && offset < 1);
      way = rail.animate([{ offset: 0, ...spot(stageAt(anchors, room.vh, 0)) }, ...path, { offset: 1, ...spot(last) }], { timeline: pageScroll, rangeStart: '0px', rangeEnd: `${end}px`, fill: 'both' });
    }
    tell({ is: 'scroll', y: viewport.scrollY, stage });
    if (!waiting) return;
    // Between the brackets, wherever its place on the page is.
    const [from, to] = [startOf(room), standAt(room, stage)];
    canvas.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
  };
  /** From somewhere else to where the rail is. */
  const glideFrom = (x: number, y: number, duration: number, easing: string) =>
    canvas.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0px, 0px)' }], { duration, easing });

  // By hand, for browsers that cannot tie it to the scroll.
  let following = false;
  let lastFrame = 0;
  const tick = ({ timestamp }: { timestamp: number }) => {
    const now = frameTime(timestamp);
    const dt = lastFrame ? Math.min(Math.max(0, now - lastFrame) / 1000, 0.05) : 1 / 60;
    lastFrame = now;
    const to = goal();
    stage = damp(stage, to, 9, dt);
    if (Math.abs(to - stage) < 0.0004) stage = to;
    if (way) way.currentTime = stage * 1000;
    if (stage !== to) return;
    following = false;
    cancelFrame(tick);
  };
  /** Wherever the page is now. In framer-motion's render step: after every read
      of the frame, so its writes never force a layout. */
  const follow = () => {
    tell({ is: 'scroll', y: viewport.scrollY, stage: goal() });
    if (pageScroll || waiting || following) return;
    following = true;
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
      const was = standAt(room, goal());
      measureAnchors();
      lay();
      const now = standAt(room, goal());
      if (waiting || canvas.getAnimations().length) return;
      if (Math.hypot(was.left - now.left, was.top - now.top) > 2) glideFrom(was.left - now.left, was.top - now.top, 500, 'ease-out');
    }, 200);
  });
  pageObserver.observe(document.body);

  // --------------------------------------------------------- pointer
  const pointer = { x: -1e4, y: -1e4, inside: false, blocked: false };
  let hovering = false;
  const handAt = { x: 0, y: 0 };
  const isOverFigure = (x: number, y: number) => {
    const { left, top, scale } = standAt(room, goal());
    return Math.hypot(x - left - room.size / 2, y - top - room.size / 2) < room.size * 0.36 * scale;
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

  const offScroll = onViewportScroll(() => {
    follow();
    // Something else may slide under the pointer now: the patch must not be in its way.
    if (!hovering) return;
    pointer.inside = false;
    frame.render(tellPointer);
  });
  const offLoad = appSignals.onLoad((load) => tell({ is: 'load', ...load }));
  const offShutter = appSignals.on('shutter', () => tell({ is: 'click' }));
  const offReveal = appSignals.on('splash-reveal', () => {
    if (!waiting) return;
    tell({ is: 'open' });
    waiting = false;
    lay();
    const [from, to] = [startOf(room), standAt(room, stage)];
    canvas.style.transform = '';
    glideFrom(from.left - to.left, from.top - to.top, GLIDE_MS, `cubic-bezier(${GLIDE.join()})`).onfinish = land;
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
    way?.cancel();
    rail.remove();
  };
};

export const BrassSculpture: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => (hostRef.current ? startSculpture(hostRef.current) : undefined), []);
  return <div ref={hostRef} className="contents" aria-hidden="true" />;
};
