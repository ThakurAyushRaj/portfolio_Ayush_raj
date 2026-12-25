// Scroll reveals: elements marked data-reveal get .is-in the first time they
// come into view; index.css animates them in from there. The hidden starting
// state only applies once html has .reveal-ready, so nothing is left invisible
// if this script never runs.

const REVEAL_SELECTOR = '[data-reveal]';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startMotion(): () => void {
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
