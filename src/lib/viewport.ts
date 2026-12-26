// The page's scroll position and the window's size, for code that runs
// every frame.
//
// Reading window.scrollY, innerWidth / innerHeight or a layout box inside a
// frame callback, after anything on the page has changed a style, makes the
// browser recalculate style and layout on the spot. With a few loops doing
// that, scrolling cost three style passes and two layouts a frame. Here the
// values are read once, in the scroll and resize events, where layout is
// already clean; while Lenis is moving the page it reports the position it
// set itself (see smoothScroll.ts).
//
// Listeners run inside those events or inside Lenis's frame step, so they
// must not write to the DOM directly: compute there, and schedule the write
// with framer-motion's frame.render.

type Listener = () => void;

export const viewport = { scrollY: 0, width: 0, height: 0 };

const scrollListeners = new Set<Listener>();
const resizeListeners = new Set<Listener>();
// While Lenis runs it owns the position: it reads native scrolls itself.
let external = false;

// Whether the page is moving: from the first step of a scroll until this long
// after the last one, so the notches of one turn of the wheel count as one.
const REST_MS = 140;
let moving = false;
let lastMove = 0;
const waiting = new Set<Listener>();

function checkRest() {
  const left = lastMove + REST_MS - performance.now();
  if (left > 1) {
    window.setTimeout(checkRest, left);
    return;
  }
  moving = false;
  const ready = [...waiting];
  waiting.clear();
  ready.forEach((fn) => fn());
}

/** True while the page scrolls. */
export const isPageMoving = () => moving;

/** Runs fn now, or once the page has come to rest if it is scrolling. Returns a cancel. */
export function whenAtRest(fn: Listener): () => void {
  if (!moving) {
    fn();
    return () => {};
  }
  waiting.add(fn);
  return () => waiting.delete(fn);
}

/** Something scrolls: the page, or a dialog over it. Work that can wait, waits. */
export function noteMotion() {
  lastMove = performance.now();
  if (moving) return;
  moving = true;
  window.setTimeout(checkRest, REST_MS);
}

// Whether a dialog lies over the page (holdPage in smoothScroll.ts). What is
// drawn all the time behind it then stops: nobody sees it, and the graphics
// card has the dialog to move.
let held = false;
const heldListeners = new Set<Listener>();
export const isPageHeld = () => held;
export function setPageHeld(on: boolean) {
  held = on;
  heldListeners.forEach((fn) => fn());
}
export function onPageHeld(fn: Listener): () => void {
  heldListeners.add(fn);
  return () => heldListeners.delete(fn);
}

export function setScrollY(y: number) {
  if (y === viewport.scrollY) return;
  viewport.scrollY = y;
  noteMotion();
  scrollListeners.forEach((fn) => fn());
}

/** Lenis takes over (true) or hands back (false) the scroll position. */
export function setExternalScroll(on: boolean) {
  external = on;
  if (!on) setScrollY(window.scrollY);
}

export function onViewportScroll(fn: Listener): () => void {
  scrollListeners.add(fn);
  return () => scrollListeners.delete(fn);
}

export function onViewportResize(fn: Listener): () => void {
  resizeListeners.add(fn);
  return () => resizeListeners.delete(fn);
}

if (typeof window !== 'undefined') {
  viewport.scrollY = window.scrollY;
  viewport.width = window.innerWidth;
  viewport.height = window.innerHeight;
  window.addEventListener(
    'scroll',
    () => {
      if (!external) setScrollY(window.scrollY);
    },
    { passive: true },
  );
  window.addEventListener('resize', () => {
    viewport.width = window.innerWidth;
    viewport.height = window.innerHeight;
    resizeListeners.forEach((fn) => fn());
  });
}
