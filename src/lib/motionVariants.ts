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

// Cards move to their new place when a filter changes the grid.
export const reflow: Transition = { layout: { duration: 0.45, ease: EASE_OUT } };
