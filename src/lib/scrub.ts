// Moves something along a path by hand, frame by frame, at the lowest price.
//
// Setting style.transform in every frame makes Chrome put all the layers of the
// page together again each time (about 4 ms a frame here, more than everything
// else a scroll costs), will-change or not. The same movement as a paused
// animation whose time is set by hand moves one layer and leaves the rest
// alone. That holds for sliding only: something that turns or leans this way
// costs as much as before.

declare global {
  // Not in TypeScript's own list yet.
  const ScrollTimeline: (new (options: { source: Element }) => AnimationTimeline) | undefined;
  interface KeyframeAnimationOptions { rangeStart?: string; rangeEnd?: string }
}

/** The page's own scroll as a clock: what is tied to it is moved by the browser,
    together with the page and on the same thread. Not in every browser yet
    (Firefox, older Safari): there things follow by hand. */
export const pageScroll = typeof ScrollTimeline === 'function' ? new ScrollTimeline({ source: document.documentElement }) : undefined;

export interface Scrub {
  /** Where on the path it is, in the path's own units (0 to `length`). */
  to: (at: number) => void;
  stop: () => void;
}

export function scrub(el: Element, path: string[], length = 1000): Scrub {
  const animation = el.animate(path.map((transform) => ({ transform })), { duration: Math.max(1, length), fill: 'both' });
  animation.pause();
  return {
    to: (at) => {
      animation.currentTime = at;
    },
    stop: () => animation.cancel(),
  };
}
