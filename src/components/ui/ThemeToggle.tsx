/*
 * Theme switch: a small window on to a hill by the sea, set in the same glass
 * tile as the header's other buttons. By day a red sun stands over it; pressed,
 * the sun goes down on the right, the sky burns out, and the moon comes up from
 * the left while the stars come out and the lighthouse lights its lamp.
 *
 * The theme change plays the same sky over the whole page
 * (lib/themeTransition.ts): the sun leaves this window for it and the moon
 * comes back into it, so meanwhile the window stands without one
 * (html.sky-over). Shapes: lib/sky.ts. Styles: index.css, "Theme switch".
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { CLOUD, DAY, MOON, NIGHT, RAYS, STAR, SUN_RADIUS, TO_DAY, TO_NIGHT, VIEW } from '@/lib/sky';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: (isDark: boolean) => void;
  className?: string;
}

// Clear of the moon's place. x, y and size in the window's units.
const STARS = [
  { x: 9, y: 7, s: 6 },
  { x: 21, y: 15, s: 4.2 },
  { x: 31, y: 5, s: 3.6 },
  { x: 14, y: 21, s: 3, red: true },
  { x: 69, y: 6, s: 4 },
];

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ isDark, onToggle, className = '' }) => {
  const id = useId().replace(/:/g, '');
  // The wheel goes on in the same direction with every change.
  const [turn, setTurn] = useState(isDark ? NIGHT : DAY);
  const shown = useRef(isDark);
  useEffect(() => {
    if (shown.current === isDark) return;
    shown.current = isDark;
    setTurn((now) => now + (isDark ? TO_NIGHT : TO_DAY));
  }, [isDark]);

  return (
    <label className={`Btn tt ${className}`} data-tip={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
      <input className="tt__input" type="checkbox" role="switch" aria-label="Dark mode" checked={isDark} onChange={(e) => onToggle(e.target.checked)} />
      <span className="BG" aria-hidden="true" />
      <span className={`tt__window${isDark ? ' is-night' : ''}`} aria-hidden="true">
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={`${id}d`} x2="0" y2="1"><stop stopColor="#fdf6f1" /><stop offset="0.8" stopColor="#f3c6b5" /></linearGradient>
            <linearGradient id={`${id}g`} x2="0" y2="1"><stop stopColor="#5a1c14" /><stop offset="0.5" stopColor="#cf452c" /><stop offset="0.85" stopColor="#f6b596" /></linearGradient>
            <linearGradient id={`${id}n`} x2="0" y2="1"><stop stopColor="#090909" /><stop offset="0.55" stopColor="#191919" /><stop offset="0.9" stopColor="#4a1a12" /></linearGradient>
            <linearGradient id={`${id}b`} x1="1" x2="0"><stop stopColor="#ffd9bd" stopOpacity="0.9" /><stop offset="1" stopColor="#ffd9bd" stopOpacity="0" /></linearGradient>
            <radialGradient id={`${id}s`} cx="36%" cy="32%" r="72%"><stop stopColor="#e4573f" /><stop offset="0.58" stopColor="#bf2e1b" /><stop offset="1" stopColor="#8c1f11" /></radialGradient>
          </defs>
          <rect width="76" height="43" fill={`url(#${id}d)`} />
          <rect className="tt__glow" width="76" height="43" fill={`url(#${id}g)`} />
          <rect className="tt__dark" width="76" height="43" fill={`url(#${id}n)`} />
          {STARS.map(({ x, y, s, red }, i) => (
            <svg key={i} x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 24 24" overflow="visible">
              <path className="tt__star" d={STAR} fill={red ? '#e0563f' : '#f1efec'} style={{ '--i': i } as React.CSSProperties} />
            </svg>
          ))}
          <g className="tt__lean">
            <g className="tt__wheel" style={{ transform: `rotate(${turn}deg)` }}>
              <g transform={`translate(${VIEW.x} ${VIEW.y - VIEW.r}) rotate(${-DAY})`}>
                <path className="tt__rays" d={RAYS} />
                <circle r={SUN_RADIUS} fill={`url(#${id}s)`} />
              </g>
              <path transform={`translate(${VIEW.x} ${VIEW.y + VIEW.r}) rotate(${-NIGHT}) scale(0.86)`} d={MOON} fill="#e2452f" />
            </g>
          </g>
          <svg x="35" y="16" width="17" height="10.6" viewBox="0 0 64 40" overflow="visible"><path className="tt__cloud" d={CLOUD} /></svg>
          <svg x="4" y="5" width="11" height="6.9" viewBox="0 0 64 40" overflow="visible"><path className="tt__cloud tt__cloud--b" d={CLOUD} /></svg>
          <path className="tt__far" d="M0 43V33c9-5 16-5 25-1s17 4 26-1 17-5 25-2v14z" />
          <path className="tt__beam" d="M66.5 19.9L14 6V33Z" fill={`url(#${id}b)`} />
          <path className="tt__near" d="M0 43v-4c12-4 22-3 33-.500s21-.5 27-3.500 11-2 16 1v7z" />
          <g className="tt__tower">
            <path d="M63.700 35.500l.9-13.500h3.800l.9 13.500z" /><path className="tt__band" d="M64.300 27.200h4.400l.2 3.200h-4.800z" />
            <path className="tt__lamp" d="M65 18.400h3v3h-3z" /><path className="tt__cap" d="M64 22.200v-.9h5v.9zM64.300 18.500l2.200-2.700 2.200 2.700z" />
          </g>
        </svg>
      </span>
    </label>
  );
};
