import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

const istTime = () =>
  new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());

// Seconds into the IST day (IST is UTC+5:30 all year, with no daylight saving).
const istSeconds = () => ((Date.now() / 1000 + 19_800) % 86_400 + 86_400) % 86_400;

// A small clock face set to the time in Greater Noida: hour and minute hands
// refreshed every 30 s while on screen, and a red second hand that sweeps on
// its own (CSS), started from the current second. The second hand is hidden
// when reduced motion is on (see .clock-glyph in index.css).
export const ClockGlyph: React.FC<{ className?: string }> = ({ className }) => {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref);
  const [secs, setSecs] = useState(istSeconds);
  useEffect(() => {
    if (!inView) return;
    setSecs(istSeconds());
    const t = setInterval(() => setSecs(istSeconds()), 30_000);
    return () => clearInterval(t);
  }, [inView]);
  const hour = (secs / 120) % 360;
  const minute = (secs / 10) % 360;
  return (
    <svg
      ref={ref}
      viewBox="0 0 24 24"
      className={className ? `clock-glyph ${className}` : 'clock-glyph'}
      // The second hand keeps real time: never paused off screen (offscreenAnimations).
      data-realtime=""
      style={{ '--sec-delay': `${-(secs % 60).toFixed(2)}s` } as React.CSSProperties}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" className="clock-glyph__face" />
      {/* Short, heavy hour hand and a longer, lighter minute hand, both well clear
          of the rim so the face still reads as a clock when they line up. */}
      <line x1="12" y1="12" x2="12" y2="8" className="clock-glyph__hand clock-glyph__hand--hour" transform={`rotate(${hour.toFixed(1)} 12 12)`} />
      <line x1="12" y1="12" x2="12" y2="5.6" className="clock-glyph__hand" transform={`rotate(${minute.toFixed(1)} 12 12)`} />
      <line x1="12" y1="13.5" x2="12" y2="5" className="clock-glyph__sec" />
      <circle cx="12" cy="12" r="1.1" className="clock-glyph__pin" />
    </svg>
  );
};

// Local time in Greater Noida (IST), refreshed only while it is on screen.
export const LocalTime: React.FC = () => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const [time, setTime] = useState(istTime);
  useEffect(() => {
    if (!inView) return;
    setTime(istTime());
    const t = setInterval(() => setTime(istTime()), 30_000);
    return () => clearInterval(t);
  }, [inView]);
  const [hh, mm] = time.split(':');
  return (
    <span ref={ref} className="tabular-nums text-fam-text">
      {hh}
      <motion.span
        animate={reduce ? undefined : { opacity: [1, 0.2, 1] }}
        transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      >
        :
      </motion.span>
      {mm} <span className="text-fam-muted">IST</span>
    </span>
  );
};
