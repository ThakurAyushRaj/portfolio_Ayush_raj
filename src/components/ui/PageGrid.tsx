import React, { useEffect, useRef } from 'react';

// The splash screen's instrument grid, drawn again behind the page at exactly
// the same place. When the splash opens, its own grid gives way to this one,
// so the dots never move: the loader and the hero read as one surface. The
// grid fades out over the first screen of scrolling.
export const PageGrid: React.FC = () => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    let shown = -1;

    const update = () => {
      frame = 0;
      const opacity = Math.max(0, 1 - window.scrollY / (window.innerHeight * 0.75));
      const rounded = Math.round(opacity * 100) / 100;
      if (rounded === shown) return;
      shown = rounded;
      el.style.opacity = String(rounded);
      el.style.visibility = rounded === 0 ? 'hidden' : '';
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return <div ref={ref} className="page-grid" aria-hidden="true" />;
};
