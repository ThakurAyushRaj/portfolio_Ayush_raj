import { appSignals } from '@/lib/appSignals';
import { addressedProject } from '@/lib/projectLink';
import { whenAtRest } from '@/lib/viewport';

// Page sections far from the viewport skip style, layout and paint
// (content-visibility: auto). Without this, Chrome re-composites the whole
// ~8000px page on every scroll frame; with it, each frame only handles what
// is near the screen, which is what keeps wheel scrolling at the display's
// full frame rate on integrated graphics.
//
// A skipped section is laid out at a placeholder height. Each section's real
// height is measured first and used as that placeholder, and `auto` lets the
// browser keep it current from then on, so the page length, nav targets and
// the scroll gauge stay exact.
//
// Behind the loading screen the sections are not laid out at all until it is
// their turn (holdSections, buildSections). The whole page in one go, and once
// more for every font that arrived, froze the loading screen for a second or
// two, and for far longer on a slow phone.

// Sections wrapped by the scroll connector sit one level deeper.
const SELECTOR = 'main > section, main > [data-connector] > section, body footer';
const CLASS = 'cv-auto';
// On <html> while sections wait for their turn (index.css).
const BUILDING = 'is-building';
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

function measureAndSkip(sections: HTMLElement[]) {
  // All reads first, then all writes: one layout, no thrashing.
  const heights = sections.map(contentHeight);
  sections.forEach((el, i) => {
    el.style.containIntrinsicSize = `auto ${Math.max(1, heights[i]).toFixed(2)}px`;
    el.classList.add(CLASS);
  });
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

/** The page is complete, or about to be seen: whatever still waits is laid out now. */
export function releaseSections() {
  const root = document.documentElement;
  if (root.classList.contains(BUILDING)) {
    root.classList.remove(BUILDING);
    findPlace();
  }
  appSignals.emit('page-built');
}

// Lets a frame be drawn. A tab in the background draws none.
export const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (document.hidden) window.setTimeout(resolve);
    else requestAnimationFrame(() => window.setTimeout(resolve));
  });

/** Lays the waiting sections out one at a time, a frame apart. Once each has been measured it may be skipped again. */
export async function buildSections(stopped: () => boolean) {
  const root = document.documentElement;
  for (const section of document.querySelectorAll<HTMLElement>(SELECTOR)) {
    if (!root.classList.contains(BUILDING)) break;
    if (section.classList.contains(CLASS)) continue;
    section.style.contentVisibility = 'visible';
    measureAndSkip([section]);
    section.style.contentVisibility = '';
    await nextFrame();
    if (stopped()) return;
  }
  releaseSections();
}

// What the opening and the theme set on <html> makes the styles of a skipped
// section stale, and the browser works them all out again in the frame the
// section comes near: a thousand elements, a visible hitch. So once the page
// is open and nobody is scrolling, that is done ahead, a section at a time.
const idle = (fn: () => void) =>
  typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 4000 }) : window.setTimeout(fn, 300);

export function startWarmingSections(): () => void {
  if (!supported()) return () => {};
  let stopped = false;
  let cancel: (() => void) | undefined;
  const waiting = [...document.querySelectorAll<HTMLElement>(SELECTOR)];
  const next = () => {
    if (stopped) return;
    cancel = whenAtRest(() => {
      const section = waiting.shift();
      if (!section || stopped) return;
      if (section.classList.contains(CLASS)) {
        section.style.contentVisibility = 'visible';
        section.getBoundingClientRect();
        section.style.contentVisibility = '';
      }
      idle(next);
    });
  };
  const timer = window.setTimeout(() => idle(next), 900);
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    cancel?.();
  };
}

export function startOffscreenSections(): () => void {
  if (!supported()) return () => {};
  const sections = [...document.querySelectorAll<HTMLElement>(SELECTOR)];
  if (sections.length === 0) return () => {};

  measureAndSkip(sections.filter((el) => !el.classList.contains(CLASS)));

  // A width change reflows every section, and the heights the browser
  // remembered for the skipped ones go stale. Render everything for one frame
  // so it records fresh sizes, then skip again. Height-only resizes (a mobile
  // URL bar sliding away) don't change section heights, so they are ignored.
  let width = window.innerWidth;
  let timer = 0;
  let frame = 0;
  const onResize = () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      sections.forEach((el) => el.classList.remove(CLASS));
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          frame = 0;
          measureAndSkip(sections);
        });
      });
    }, 250);
  };
  window.addEventListener('resize', onResize);

  return () => {
    window.removeEventListener('resize', onResize);
    window.clearTimeout(timer);
    if (frame) cancelAnimationFrame(frame);
    sections.forEach((el) => {
      el.classList.remove(CLASS);
      el.style.containIntrinsicSize = '';
    });
  };
}
