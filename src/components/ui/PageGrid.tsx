import React, { useEffect, useRef } from 'react';
import { cancelFrame, frame } from 'framer-motion';
import { onViewportResize, onViewportScroll, viewport } from '@/lib/viewport';

// The splash screen's instrument grid, drawn again behind the page at exactly
// the same place. When the splash opens, its own grid gives way to this one,
// so the dots never move: the loader and the hero read as one surface. The
// grid fades out over the first screen of scrolling.
export const PageGrid: React.FC = () => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    // The browser fades it by itself (index.css).
    if (!el || CSS.supports('animation-timeline: scroll()')) return;
    let shown = -1;

    // Written in framer-motion's render step, from the shared scroll position.
    const update = () => {
      const opacity = Math.max(0, 1 - viewport.scrollY / (viewport.height * 0.75));
      const rounded = Math.round(opacity * 100) / 100;
      if (rounded === shown) return;
      shown = rounded;
      el.style.opacity = String(rounded);
      el.style.visibility = rounded === 0 ? 'hidden' : '';
    };
    const schedule = () => frame.render(update);

    update();
    const offScroll = onViewportScroll(schedule);
    const offResize = onViewportResize(schedule);
    return () => {
      cancelFrame(update);
      offScroll();
      offResize();
    };
  }, []);

  return <div ref={ref} className="page-grid" aria-hidden="true" />;
};
