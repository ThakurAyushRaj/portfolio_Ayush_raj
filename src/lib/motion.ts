// Page-wide motion that is not tied to one component:
//
// 1. Scroll reveals: elements marked data-reveal get .is-in the first time
//    they come into view; index.css animates them in from there. The hidden
//    starting state only applies once html has .reveal-ready, so nothing is
//    left invisible if this script never runs.
// 2. Cursor spotlight: glass cards get --mx / --my (pointer position inside
//    the card) for a soft brass light that follows the cursor.
//
// Only transform and opacity animate, and pointer work is batched to one
// update per frame, so scrolling stays at the display's frame rate.

import { cancelFrame, frame } from 'framer-motion';

const REVEAL_SELECTOR = '[data-reveal]';
const SPOTLIGHT_SELECTOR = '.glass-panel, .edu-card';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function startReveals(): () => void {
  const root = document.documentElement;
  const targets = [...document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)];
  if (reducedMotion() || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-in'));
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.15 },
  );

  // Anything already on screen shows at once instead of animating late.
  const viewH = window.innerHeight;
  targets.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < viewH * 0.88 && r.bottom > 0) el.classList.add('is-in');
    else observer.observe(el);
  });
  root.classList.add('reveal-ready');

  return () => {
    observer.disconnect();
    root.classList.remove('reveal-ready');
  };
}

function startSpotlight(): () => void {
  if (reducedMotion() || !window.matchMedia('(any-pointer: fine)').matches) return () => {};

  let lastX = 0;
  let lastY = 0;
  let mx = '';
  let my = '';
  let card: HTMLElement | null = null;

  // The card's box is read in framer-motion's read step and the light is
  // written in its render step, so the pair never forces a layout mid-frame.
  const write = () => {
    card?.style.setProperty('--mx', mx);
    card?.style.setProperty('--my', my);
  };
  const measure = () => {
    if (!card) return;
    const r = card.getBoundingClientRect();
    mx = `${Math.round(lastX - r.left)}px`;
    my = `${Math.round(lastY - r.top)}px`;
    frame.render(write);
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const hit = (event.target as Element | null)?.closest?.<HTMLElement>(SPOTLIGHT_SELECTOR) ?? null;
    if (hit !== card) {
      card?.classList.remove('is-lit');
      card = hit;
      card?.classList.add('is-lit');
    }
    if (!card) return;
    lastX = event.clientX;
    lastY = event.clientY;
    frame.read(measure);
  };

  const onLeave = () => {
    card?.classList.remove('is-lit');
    card = null;
  };

  document.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  return () => {
    cancelFrame(measure);
    cancelFrame(write);
    document.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
  };
}

export function startMotion(): () => void {
  const stopReveals = startReveals();
  const stopSpotlight = startSpotlight();
  return () => {
    stopReveals();
    stopSpotlight();
  };
}
