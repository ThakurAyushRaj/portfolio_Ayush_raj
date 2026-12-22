/*
 * Theme switch: a small sky. Day (light theme) is a red sun with turning rays
 * in a warm dawn sky with two drifting clouds; night (dark theme) slides the
 * sun across while a shadow passes over it and leaves a red crescent in a
 * graphite sky where four-point stars come out and twinkle. The sun, rays,
 * crescent, stars and clouds are the same shapes the theme-change waves use
 * (lib/themeTransition.ts), so the switch and the page change read as one.
 * Layout after 21st's "Sky Toggle" (ravikatiyar162). Styles: index.css,
 * "Theme switch (sky)". The whole switch is drawn in em, so `size` scales it.
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { PRESS_CLEAR_EVENT } from '@/lib/themeTransition';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: (isDark: boolean) => void;
  /** Base font size; the switch is 10.4em by 5.4em. */
  size?: string;
  className?: string;
}

const STAR = 'M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z';
const CLOUD = 'M18 38h32a12 12 0 0 0 1-24A17 17 0 0 0 19 12 13 13 0 0 0 18 38z';

// Stars sit left of where the moon lands. x, y and size in em; the delay
// staggers their arrival, the period and offset keep their twinkles apart.
const STARS = [
  { x: 1.3, y: 1.0, s: 1.1, d: 0.12, t: 2.6, o: 0 },
  { x: 3.1, y: 2.8, s: 0.75, d: 0.22, t: 3.4, o: 0.7 },
  { x: 4.3, y: 0.95, s: 0.6, d: 0.3, t: 2.2, o: 1.3 },
  { x: 1.9, y: 3.6, s: 0.55, d: 0.36, t: 3.0, o: 0.4, red: true },
  { x: 4.5, y: 3.4, s: 0.7, d: 0.42, t: 2.8, o: 1.8 },
];

const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return { x1: c * 7.6, y1: s * 7.6, x2: c * 10.4, y2: s * 10.4 };
});

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ isDark, onToggle, size = '6px', className = '' }) => {
  const uid = useId().replace(/:/g, '');
  // What the sky shows. The switch itself follows the theme at once, but the
  // theme waves draw a big sun or moon right over the switch, so the sky waits
  // until that has faded (or the waves are over) and then plays in view.
  const [night, setNight] = useState(isDark);
  useEffect(() => {
    if (night === isDark) return;
    const root = document.documentElement;
    if (!root.classList.contains('theme-switching')) {
      setNight(isDark);
      return;
    }
    const show = () => setNight(isDark);
    const watch = new MutationObserver(() => {
      if (!root.classList.contains('theme-switching')) show();
    });
    watch.observe(root, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener(PRESS_CLEAR_EVENT, show);
    return () => {
      watch.disconnect();
      document.removeEventListener(PRESS_CLEAR_EVENT, show);
    };
  }, [isDark, night]);

  // Counts the sky's flips, so the knob's stretch replays on each one but not
  // on load. Two animation names take turns, which restarts it without
  // remounting the SVG (that would cut the sun-to-moon transitions short).
  const [moves, setMoves] = useState(0);
  const shown = useRef(night);
  useEffect(() => {
    if (shown.current === night) return;
    shown.current = night;
    setMoves((n) => n + 1);
  }, [night]);

  return (
    <label
      className={`tt ${className}`}
      style={{ '--toggle-size': size } as React.CSSProperties}
      data-tip={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <input
        className="tt__input"
        type="checkbox"
        role="switch"
        aria-label="Dark mode"
        checked={isDark}
        onChange={(e) => onToggle(e.target.checked)}
      />
      <span className={`tt__track${night ? ' is-night' : ''}`} aria-hidden="true">
        <span className="tt__night" />
        {STARS.map((st, i) => (
          <span
            key={i}
            className={`tt__star${st.red ? ' tt__star--red' : ''}`}
            style={
              {
                left: `${st.x}em`,
                top: `${st.y}em`,
                width: `${st.s}em`,
                height: `${st.s}em`,
                '--d': `${st.d}s`,
                '--t': `${st.t}s`,
                '--o': `${st.o}s`,
              } as React.CSSProperties
            }
          >
            <svg viewBox="0 0 24 24">
              <path d={STAR} />
            </svg>
          </span>
        ))}
        <span className="tt__cloud tt__cloud--a">
          <svg viewBox="0 0 64 40">
            <path d={CLOUD} />
          </svg>
        </span>
        <span className="tt__cloud tt__cloud--b">
          <svg viewBox="0 0 64 40">
            <path d={CLOUD} />
          </svg>
        </span>
        <span className="tt__knob">
          <span className={`tt__body${moves ? (moves % 2 ? ' is-moving-a' : ' is-moving-b') : ''}`}>
            <svg className="tt__orb" viewBox="-12 -12 24 24">
              <defs>
                <radialGradient id={`${uid}-g`} cx="36%" cy="32%" r="72%">
                  <stop offset="0" stopColor="#e4573f" />
                  <stop offset="0.58" stopColor="#bf2e1b" />
                  <stop offset="1" stopColor="#8c1f11" />
                </radialGradient>
                <mask id={`${uid}-m`} maskUnits="userSpaceOnUse" x="-12" y="-12" width="24" height="24">
                  <rect x="-12" y="-12" width="24" height="24" fill="#fff" />
                  <circle className="tt__shade" r="6.9" fill="#000" />
                </mask>
              </defs>
              <g className="tt__rays">
                <g className="tt__spin">
                  {RAYS.map((r, i) => (
                    <line key={i} {...r} />
                  ))}
                </g>
              </g>
              <g mask={`url(#${uid}-m)`}>
                <circle className="tt__disc" r="8.4" fill={`url(#${uid}-g)`} />
              </g>
            </svg>
          </span>
        </span>
      </span>
    </label>
  );
};

export default ThemeToggle;
