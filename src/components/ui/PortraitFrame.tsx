import React, { useEffect, useRef } from 'react';
import { frame } from 'framer-motion';
import { appSignals } from '@/lib/appSignals';
import { onViewportScroll, viewport } from '@/lib/viewport';

/**
 * The viewfinder round the portrait in the About section: the logo's four
 * brackets, large, closing in on Ayush. index.css (.vf) places it at every
 * screen size, and the sculpture fits the portrait into .vf__sitter, so the
 * two can never drift apart. Like the portrait it is fixed on the screen: it
 * lets go once the page scrolls, and takes hold again back at the top.
 *
 * It stands in the page's backdrop, not in the section: a section that may
 * skip its rendering (offscreenSections) would carry it along as it scrolls.
 */

const CORNERS = ['tl', 'tr', 'br', 'bl'] as const;
// How far the page may scroll, in screens, before the frame lets go.
const HOLD = 0.1;

export const PortraitFrame: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let formed = false;
    let on = false;
    const update = () => {
      const next = formed && viewport.scrollY < viewport.height * HOLD;
      if (next === on) return;
      on = next;
      frame.render(() => ref.current?.toggleAttribute('data-on', on));
    };
    const offScroll = onViewportScroll(update);
    // Without WebGL there is no portrait, and no frame round nothing.
    const offFormed = appSignals.on('portrait-formed', () => {
      formed = true;
      update();
    });
    return () => {
      offScroll();
      offFormed();
    };
  }, []);

  return (
    <div ref={ref} className="vf" aria-hidden="true">
      <span className="vf__sitter" data-portrait-box />
      {CORNERS.map((at) => (
        <svg key={at} className={`vf__corner vf__corner--${at}`} viewBox="0 0 36 36">
          <path d="M2 34V16A14 14 0 0 1 16 2h18" />
        </svg>
      ))}
      <span className="vf__face"><i /><i /><i /><i /></span>
      <p className="vf__note vf__note--place">Greater Noida, India</p>
      <p className="vf__note vf__note--open">Open to remote work</p>
    </div>
  );
};
