import type { Variants, Transition } from 'framer-motion';

// One easing for every entrance: a quick start that settles softly.
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// A grid that reveals its cards one after another when it scrolls into view.
export const gridStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

// One card: rises and settles; leaves quickly when a filter removes it.
export const riseItem: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE_OUT } },
  exit: { opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.2, ease: 'easeIn' } },
};

// The same rise with a transform string, which the browser plays on the GPU
// while the page scrolls on. Not for items with a `layout` animation: that
// needs the transform for itself.
export const riseItemGpu: Variants = {
  hidden: { opacity: 0, transform: 'translateY(28px) scale(0.97)' },
  show: { opacity: 1, transform: 'translateY(0px) scale(1)', transition: { duration: 0.6, ease: EASE_OUT } },
};

/**
 * The variants without their movement, for reduced motion: framer-motion drops
 * x, y and scale there by itself, but not a transform string.
 */
export const calm = (variants: Variants): Variants =>
  Object.fromEntries(
    Object.entries(variants).map(([name, state]) => {
      if (typeof state === 'function') return [name, state];
      const { transform: _moved, ...rest } = state;
      return [name, rest];
    }),
  );

// Cards move to their new place when a filter changes the grid.
export const reflow: Transition = { layout: { duration: 0.45, ease: EASE_OUT } };
