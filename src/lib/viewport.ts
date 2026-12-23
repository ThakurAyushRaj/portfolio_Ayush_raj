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

export function setScrollY(y: number) {
  if (y === viewport.scrollY) return;
  viewport.scrollY = y;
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
