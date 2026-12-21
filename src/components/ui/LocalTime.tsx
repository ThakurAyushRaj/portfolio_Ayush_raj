import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

const istTime = () =>
  new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());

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
