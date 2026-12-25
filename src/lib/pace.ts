// How much this computer can take. The page is the same for everyone, but a
// slow one gets it with less behind it: whatever only decorates is thinned out
// before it can cost the scroll its rhythm.
//
//   0  everything
//   1  no trail behind the cursor, fewer grains in the figure, and no blurred
//      glass (html[data-pace] in index.css)
//   2  also: the browser scrolls by itself, the figure is drawn every second
//      frame, and small loops stand still (lib/offscreenAnimations.ts)
//
// It is measured, not guessed: the time between frames while the page is being
// scrolled. Two stretches in a row that stutter, or one that is very bad, are
// one step down. It never goes up again during a visit, and a reload starts
// where it was.

import { cancelFrame, frame } from 'framer-motion';
import { frameTime } from '@/lib/frameTime';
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
// A stretch of scrolling: this many frames, or this long where frames are few;
// and the share of late ones that is a stutter.
const STRETCH = 80;
const STRETCH_MS = 1500;
const TOO_MANY = 0.3;
/** With this many late ones a single stretch is enough. */
const FAR_TOO_MANY = 0.65;
/** Frames this long on average are fewer than about 18 a second. */
const CRAWL_MS = 55;
/** Later than this is late: fewer than about 40 frames a second. */
const LATE_MS = 24;
/** Longer than this is not the page's rhythm: a pause, another tab. */
const PAUSE_MS = 1200;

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

/** At least this many steps down: for what is known to be slow (no graphics card). */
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
  let frames = 0;
  let late = 0;
  let time = 0;
  let bad = 0;
  const count = (gap: number) => {
    if (gap > PAUSE_MS) return;
    frames++;
    time += gap;
    if (gap > LATE_MS) late++;
    if (frames < STRETCH && (time < STRETCH_MS || frames < 6)) return;
    // Not even close: straight down to the least.
    if (time / frames > CRAWL_MS) return easeTo(2);
    const share = late / frames;
    bad = share > FAR_TOO_MANY ? 2 : share > TOO_MANY ? bad + 1 : 0;
    frames = 0;
    late = 0;
    time = 0;
    if (bad < 2) return;
    bad = 0;
    easeTo((level + 1) as 1 | 2);
  };
  const tick = ({ timestamp }: { timestamp: number }) => {
    const now = frameTime(timestamp);
    if (last) count(now - last);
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
