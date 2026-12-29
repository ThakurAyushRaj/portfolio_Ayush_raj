import { setPageHeld } from '@/lib/viewport';

// How the page scrolls: the browser's own way, wheel, trackpad, keys and finger
// alike, and nothing here gets in between.
//
// The browser moves the page on a thread of its own. However busy the page is,
// with a section that comes in for the first time, a card that lights up, or a
// slow processor, the scroll goes on at the full rate of the screen. For a
// while a library moved it from the page's own thread, for a longer glide:
// every bit of work there then held up the scroll, by a tenth of a second on a
// good laptop and by more than half a second on a slow one. That is the jitter
// that must not come back, so never listen for the wheel to move the page, and
// never listen for it without { passive: true }.
//
// What has to stay in step with the page is tied to its scroll by the browser
// as well (ui/ScrollConnector.tsx).

const NAV_OFFSET = 75;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scroll to a page offset, or to an element's top minus the navbar height. */
export function smoothScrollTo(target: number | HTMLElement, offset = target instanceof HTMLElement ? -NAV_OFFSET : 0) {
  const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: Math.max(0, top + offset), behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
}

/** Plain links within the page (the footer) stop below the header, as the navbar's do. */
export function startPageLinks(): () => void {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
    const id = (event.target as Element | null)?.closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    event.preventDefault();
    smoothScrollTo(target);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}

/**
 * Holds the page still under a dialog, until the returned function is called.
 * Not with overflow: hidden, which takes the scrollbar away: the page then lays
 * itself out again from top to bottom, a visible hitch as the dialog opens and
 * once more as it closes.
 *
 * "still" are the parts of the dialog that do not scroll: they swallow the wheel
 * (and have touch-action: none for fingers). What is drawn behind the dialog
 * rests meanwhile (onPageHeld): all the time there is goes to the dialog.
 */
export function holdPage(still: (HTMLElement | null)[]) {
  const block = (e: WheelEvent) => {
    if (!e.ctrlKey && e.cancelable) e.preventDefault(); // Ctrl zooms
  };
  still.forEach((el) => el?.addEventListener('wheel', block, { passive: false }));
  setPageHeld(true);
  return () => {
    still.forEach((el) => el?.removeEventListener('wheel', block));
    setPageHeld(false);
  };
}
