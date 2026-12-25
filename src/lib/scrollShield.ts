import { frame } from 'framer-motion';
import { onViewportScroll, viewport, whenAtRest } from '@/lib/viewport';

// While the page flies past, everything it carries under a still pointer would
// be pointed at in turn: cards light up, keys press down, icons change colour,
// a few dozen little animations a second that nobody can see, in the very
// frames a scroll needs for itself. So for as long as the page is that fast a
// clear sheet lies over it and takes the pointer. It is gone as soon as the
// page slows down, or a button is pressed, and what is under the pointer then
// lights up as ever.
//
// Only where there is a mouse. A finger points at nothing.

/** In pixels a second: from here on it is there, and below this it is gone. */
const FAST = 700;
const SLOW = 260;

export function startScrollShield(): () => void {
  if (!window.matchMedia('(hover: hover) and (any-pointer: fine)').matches) return () => {};
  const sheet = document.createElement('div');
  sheet.className = 'scroll-shield';
  sheet.setAttribute('aria-hidden', 'true');
  document.body.append(sheet);

  let up = false;
  let lastY = viewport.scrollY;
  let last = 0;
  let speed = 0;
  let cancel: (() => void) | undefined;
  const show = () => sheet.toggleAttribute('data-up', up);
  const set = (next: boolean) => {
    if (up === next) return;
    up = next;
    frame.render(show);
    cancel?.();
    cancel = up ? whenAtRest(() => set(false)) : undefined;
  };
  const off = onViewportScroll(() => {
    const now = performance.now();
    const gap = Math.max(8, now - last);
    const step = Math.abs(viewport.scrollY - lastY) / (gap / 1000);
    // The first step after a rest says nothing about speed.
    speed = gap > 200 ? 0 : speed + (step - speed) * 0.35;
    last = now;
    lastY = viewport.scrollY;
    if (speed > FAST) set(true);
    else if (speed < SLOW) set(false);
  });
  const lift = () => {
    set(false);
    show();
  };
  sheet.addEventListener('pointerdown', lift);
  return () => {
    off();
    cancel?.();
    sheet.remove();
  };
}
