import { appSignals } from '@/lib/appSignals';
import { addressedProject } from '@/lib/projectLink';

// The browser scrolls the page by itself, at the display's full rate, whatever
// the page is busy with. So everything down the page has to stand there before
// anyone gets to it: a section that is worked out as it comes near is an empty
// gap on a slow computer. All of them are laid out behind the loading screen,
// the first ones are made ready there too and the rest as soon as it is gone,
// and they stay ready from then on.
//
// One at a time (holdSections, buildSections): the whole page in one go, and
// once more for every font that arrived, froze the loading screen for a second
// or two, and for far longer on a slow phone.
//
// What restyles the whole page later, a new theme or another width, works the
// same way. Sections away from the screen stand back (content-visibility: auto)
// so that what is on it comes first, and are made ready again one after another,
// the nearest first. Under the sky of a theme change what is on the screen comes
// part by part as well (restyle).

// Sections wrapped by the scroll connector sit one level deeper.
const SELECTOR = 'main > section, main > [data-connector] > section, body footer';
/** A section that stands back: skipped until it is made ready, or comes near. */
const CLASS = 'cv-auto';
// On <html> while sections wait for their turn (index.css).
const BUILDING = 'is-building';
// On <html> while those near the screen are skipped too (index.css).
const HIDDEN = 'is-restyling';
/** A part of what is on the screen that is not drawn yet. */
const WAITS = 'is-waiting';
/** So many elements of it are drawn between two pictures. */
const PART = 48;
/** So many are ready when the page is first seen: the one on the screen and the next one or two. */
const FIRST = 2;
// Where the page was left, for a reload (sessionStorage).
const PLACE = 'portfolio-place';

const supported = () =>
  typeof CSS !== 'undefined' && CSS.supports('content-visibility', 'auto');

// The placeholder stands in for the content box only: the browser adds the
// section's padding and border on top of it. Measured with them included, each
// section came out ~130px too tall until it was first rendered, so the page
// got shorter while it was being scrolled, most of all near its end.
function contentHeight(el: HTMLElement): number {
  const style = getComputedStyle(el);
  const edges = [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth];
  return edges.reduce((height, edge) => height - (parseFloat(edge) || 0), el.getBoundingClientRect().height);
}

/** Before the first render: with a loading screen up, the sections wait behind it. */
export function holdSections() {
  if (!supported() || !document.getElementById('boot')) return;
  document.documentElement.classList.add(BUILDING);
  // The browser cannot return to a place that is not laid out yet: findPlace does.
  window.history.scrollRestoration = 'manual';
  window.addEventListener('pagehide', () => {
    try { sessionStorage.setItem(PLACE, String(Math.round(window.scrollY))); } catch { /* private mode */ }
  });
}

/** Room for the header above a card that the page goes to. */
const HEADER = 112;

/** Back to where a reload left off, or on to what a link names: a project (/projects/hrms) or a section (/#projects). */
function findPlace() {
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (visit?.type === 'navigate') {
    const project = addressedProject();
    const card = project && document.querySelector(`[data-project="${CSS.escape(project)}"]`);
    if (card) {
      window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - HEADER, behavior: 'instant' });
      return;
    }
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    return;
  }
  let top = 0;
  try { top = Number(sessionStorage.getItem(PLACE)) || 0; } catch { /* private mode */ }
  if (top) window.scrollTo({ top, behavior: 'instant' });
}

/** Every section has its size: the page may go to its place. */
function settle() {
  const root = document.documentElement;
  if (!root.classList.contains(BUILDING)) return;
  root.classList.remove(BUILDING);
  findPlace();
}

/** The page is complete, or about to be seen: whatever still waits is laid out now. */
export function releaseSections() {
  settle();
  appSignals.emit('page-built');
}

/** Another turn ends the one before it. */
let turn = 0;

// Lets a frame be drawn. A tab in the background draws none.
export const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (document.hidden) window.setTimeout(resolve);
    else requestAnimationFrame(() => window.setTimeout(resolve));
  });

/** Until a picture comes in time again: what the graphics card was given is done then. Or for so long at the most. */
const calm = async (most = 150) => {
  await nextFrame();
  const start = performance.now();
  for (let last = start, late = true; late && last - start < most;) {
    await nextFrame();
    const now = performance.now();
    late = now - last > 24;
    last = now;
  }
};

const allSections = () => [...document.querySelectorAll<HTMLElement>(SELECTOR)];

/**
 * Lays the sections out one at a time, a frame apart. Each is skipped again
 * while the next ones get their turn, at its measured height: `auto` has the
 * browser keep that current from then on, so the page's length and the places
 * links lead to are exact. Then the first ones are made ready: the rest would
 * only keep the loading screen up, and follow once that is gone (Page.tsx).
 */
export async function buildSections(stopped: () => boolean) {
  const root = document.documentElement;
  for (const section of allSections()) {
    if (!root.classList.contains(BUILDING)) break;
    if (section.classList.contains(CLASS)) continue;
    section.style.contentVisibility = 'visible';
    section.style.containIntrinsicSize = `auto ${Math.max(1, contentHeight(section)).toFixed(2)}px`;
    section.classList.add(CLASS);
    section.style.contentVisibility = '';
    await nextFrame();
    if (stopped()) return;
  }
  settle();
  await makeSectionsReady(stopped, FIRST);
  releaseSections();
}

/** Before something restyles the whole page: only what is near the screen is worked out with it, or, `hidden`, only what is on it. */
function standBack(hidden = false) {
  if (!supported()) return;
  document.documentElement.classList.toggle(HIDDEN, hidden);
  allSections().forEach((section) => {
    if (hidden && onScreen(section)) return;
    if (!section.style.containIntrinsicSize) section.style.containIntrinsicSize = `auto ${Math.max(1, contentHeight(section)).toFixed(2)}px`;
    section.classList.add(CLASS);
  });
}

/** On the screen, or at most so many screens away from it. */
const inSight = ({ top, bottom, width }: DOMRect, more = 0) => {
  const edge = window.innerHeight * more;
  return width > 0 && bottom > -edge && top < window.innerHeight + edge;
};
const onScreen = (el: Element) => inSight(el.getBoundingClientRect());

/** A part of the page, how much there is to draw in it (PART is as much as fits between two pictures), and whether it is on the screen. */
interface Part { el: HTMLElement; size: number; seen: boolean }
/** What is on the screen and just beside it, which the browser draws ahead, in small parts. Never the switch, nor what has the focus. */
const partsNear = (within: Element): Part[] =>
  [...within.children].flatMap((el) => {
    if (!(el instanceof HTMLElement) || el.classList.contains(CLASS)) return [];
    const box = el.getBoundingClientRect();
    if (!inSight(box, 1)) return [];
    const inside = el.querySelectorAll('*').length;
    if ((inside && inside >= PART) || el.closest('.tt') || el.contains(document.activeElement)) return partsNear(el);
    const covers = (box.width * Math.min(box.height, window.innerHeight)) / (window.innerWidth * window.innerHeight);
    return [{ el, size: 1 + inside + PART * covers * 1.5, seen: inSight(box) }];
  });

/** New colours are there at once. Tweened, each step of them was another half a second of styling and drawing, most of it out of sight. Not those of the switch, which is in sight. */
const endTweens = (part?: Element) => {
  if (typeof CSSTransition === 'undefined') return;
  const all = part ? part.getAnimations({ subtree: true }) : document.getAnimations();
  for (const tween of all) {
    if (tween instanceof CSSTransition && !(tween.effect as KeyframeEffect | null)?.target?.closest('.tt')) tween.finish();
  }
};

/**
 * Restyles the page: `change` gives it another theme. `seen` is there when
 * something lies over the page until then (the sky of lib/themeTransition.ts).
 * What is on the screen is then drawn part by part, and one section after another
 * takes its colours, each once the graphics card is done with the one before.
 * Given all of it at once, it drew nothing else for up to a fifth of a second, and
 * the sky stood still. Resolves when all on the screen is drawn.
 */
export async function restyle(change: () => void, seen?: Promise<unknown>) {
  const mine = ++turn;
  const stopped = () => turn !== mine;
  standBack(Boolean(seen));
  const page = document.getElementById('root');
  const parts = seen && page ? partsNear(page).sort((a, b) => Number(b.seen) - Number(a.seen)) : [];
  parts.forEach(({ el }) => el.classList.add(WAITS));
  change();
  endTweens();
  void seen?.then(() => { if (!stopped()) document.documentElement.classList.remove(HIDDEN); });
  await calm();
  while (parts.length) {
    for (let size = 0; parts.length && (!size || size + parts[0].size <= PART);) {
      const [part] = parts.splice(0, 1);
      part.el.classList.remove(WAITS);
      endTweens(part.el);
      size += part.size;
    }
    await calm();
  }
  if (!stopped()) void makeSectionsReady(stopped, Infinity, calm);
}

/** Makes what stands back ready again, the nearest section first, a frame apart; or only that many of them. */
export async function makeSectionsReady(stopped: () => boolean, most = Infinity, pause = nextFrame) {
  const middle = window.innerHeight / 2;
  const away = (el: HTMLElement) => {
    const { top, bottom } = el.getBoundingClientRect();
    return Math.max(top - middle, middle - bottom, 0);
  };
  const waiting = allSections().filter((el) => el.classList.contains(CLASS)).map((el) => ({ el, far: away(el) }));
  for (const { el } of waiting.sort((a, b) => a.far - b.far).slice(0, most)) {
    el.classList.remove(CLASS);
    endTweens(el);
    await pause();
    if (stopped()) return;
  }
}

/** Has them stand back while the window's width changes. A height that changes, as when a phone's address bar slides away, reflows nothing. */
export function watchWidth(): () => void {
  if (!supported()) return () => {};
  let width = window.innerWidth;
  let timer = 0;
  const onResize = () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    const mine = ++turn;
    standBack();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void makeSectionsReady(() => turn !== mine), 250);
  };
  window.addEventListener('resize', onResize);
  return () => {
    turn++;
    window.clearTimeout(timer);
    window.removeEventListener('resize', onResize);
  };
}
