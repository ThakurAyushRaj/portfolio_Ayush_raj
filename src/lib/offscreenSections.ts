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
// the nearest first.

// Sections wrapped by the scroll connector sit one level deeper.
const SELECTOR = 'main > section, main > [data-connector] > section, body footer';
/** A section that stands back: skipped until it is made ready, or comes near. */
const CLASS = 'cv-auto';
// On <html> while sections wait for their turn (index.css).
const BUILDING = 'is-building';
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

// Lets a frame be drawn. A tab in the background draws none.
export const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (document.hidden) window.setTimeout(resolve);
    else requestAnimationFrame(() => window.setTimeout(resolve));
  });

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

/** Before something restyles the whole page: only what is near the screen is worked out with it. */
export function standBack() {
  if (supported()) allSections().forEach((section) => section.classList.add(CLASS));
}

/** Makes what stands back ready again, the nearest section first, a frame apart; or only that many of them. */
export async function makeSectionsReady(stopped: () => boolean, most = Infinity) {
  const middle = window.innerHeight / 2;
  const away = (el: HTMLElement) => {
    const { top, bottom } = el.getBoundingClientRect();
    return Math.max(top - middle, middle - bottom, 0);
  };
  const waiting = allSections().filter((el) => el.classList.contains(CLASS)).map((el) => ({ el, far: away(el) }));
  for (const { el } of waiting.sort((a, b) => a.far - b.far).slice(0, most)) {
    el.classList.remove(CLASS);
    await nextFrame();
    if (stopped()) return;
  }
}

/** Has them stand back while the window's width changes. A height that changes, as when a phone's address bar slides away, reflows nothing. */
export function watchWidth(): () => void {
  if (!supported()) return () => {};
  let width = window.innerWidth;
  let timer = 0;
  let turn = 0;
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
