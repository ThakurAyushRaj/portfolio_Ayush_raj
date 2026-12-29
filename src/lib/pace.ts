// How much this computer can take. The page is the same for everyone, but a
// slow one gets it with less behind it: whatever only decorates is thinned out
// before it can cost the rest its rhythm. (The scroll itself waits for none of
// it: lib/smoothScroll.ts.)
//
//   0  everything
//   1  no trail behind the cursor, fewer grains in the figure, and no blurred
//      glass (html[data-pace] in index.css)
//   2  also: the figure is drawn every second frame, and small loops stand
//      still (lib/offscreenAnimations.ts)
//
// It is measured, not guessed, in two places. The worker that draws the figure
// hears when the screen gets its pictures late: too much for the graphics card,
// one step down. (A browser saving the battery shows half as many pictures, and
// comes out there too.) And the page's own thread is watched while the page
// scrolls: that one may be a few pictures late, as nothing in sight waits for
// it, but not much more. It never goes up again during a visit, and a reload
// starts where it was.

import { cancelFrame, frame } from 'framer-motion';
import { frameTime } from '@/lib/frameTime';
import { createRhythm } from '@/lib/rhythm';
import { isPageMoving, onViewportScroll, whenAtRest } from '@/lib/viewport';

export interface Pace {
  level: 0 | 1 | 2;
  figureEvery: number;
  figureGrains: number;
}

const LEVELS: Pace[] = [
  { level: 0, figureEvery: 1, figureGrains: 1 },
  { level: 1, figureEvery: 1, figureGrains: 0.7 },
  { level: 2, figureEvery: 2, figureGrains: 0.5 },
];
const KEY = 'portfolio-pace';
/** The page's thread: later than this is late, and this long on average is a crawl. */
const LATE_MS = 60;
const CRAWL_MS = 110;

const saved = () => {
  try { return Number(sessionStorage.getItem(KEY)) || 0; } catch { return 0; }
};
/** Two cores or two gigabytes are not enough for all of it. */
const small = () => {
  const { hardwareConcurrency = 8, deviceMemory = 8 } = navigator as Navigator & { deviceMemory?: number };
  return hardwareConcurrency <= 2 || deviceMemory <= 2;
};

type Listener = (pace: Pace) => void;
const listeners = new Set<Listener>();
let level = 0;

const apply = (next: number) => {
  level = Math.min(LEVELS.length - 1, next);
  // The page's styles are worked out again for it: not in the middle of a scroll.
  if (level) whenAtRest(() => { document.documentElement.dataset.pace = String(level); });
  listeners.forEach((fn) => fn(LEVELS[level]));
};
if (typeof window !== 'undefined') apply(Math.max(saved(), small() ? 1 : 0));

export const pace = () => LEVELS[level];

/** Runs fn with the pace now, and whenever it drops. Returns an unsubscribe. */
export function onPace(fn: Listener): () => void {
  fn(LEVELS[level]);
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** At least this many steps down: for what is known to be slow (no graphics card, late pictures). */
export function easeTo(next: 1 | 2) {
  if (next <= level) return;
  try { sessionStorage.setItem(KEY, String(next)); } catch { /* private mode */ }
  apply(next);
}

/** Watches every scroll, however it is done. Returns what stops it. */
export function startPaceWatch(): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let running = false;
  let last = 0;
  const rhythm = createRhythm(LATE_MS, CRAWL_MS);
  const tick = ({ timestamp }: { timestamp: number }) => {
    const now = frameTime(timestamp);
    const down = last ? rhythm(now - last) : 0;
    if (down) easeTo(down === 2 ? 2 : ((level + 1) as 1 | 2));
    last = now;
    if (isPageMoving() && level < LEVELS.length - 1) return;
    running = false;
    cancelFrame(tick);
  };
  const off = onViewportScroll(() => {
    if (running || level === LEVELS.length - 1) return;
    running = true;
    last = 0;
    frame.read(tick, true);
  });
  return () => {
    off();
    cancelFrame(tick);
  };
}
