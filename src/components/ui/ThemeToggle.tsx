/*
 * Theme switch: a small window on to the scene of the theme change, set in the
 * same glass tile as the header's other buttons. The sun, the moon, the hills
 * and the water in it are drawn by the same code as the large ones, of the same
 * fine dots (tools/switch-art.mjs puts them on one sheet).
 *
 * Pointed at, it shows what is to come: by day the sun sinks and the sky turns
 * to evening, by night the moon sets and first light comes up behind the hills.
 * And Chiku comes down a little way on its parachute to have a look. What is
 * near moves more than what is far when the pointer goes over it. Once pressed it
 * rests (data-done) until the pointer comes again.
 *
 * Pressed, the sun leaves this window for the whole page and the moon comes back
 * into it (lib/themeTransition.ts), so meanwhile the window stands without one
 * (html.sky-over). Measures: lib/sky.ts. Styles: index.css, "Theme switch".
 */
import React, { useEffect, useRef, useState } from 'react';
import { DAY, NIGHT, restIn, TO_DAY, TO_NIGHT } from '@/lib/sky';
import { prepareSky } from '@/lib/skyPlates';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: (isDark: boolean) => void;
  className?: string;
}

const deep = (depth: number) => ({ '--deep': depth }) as React.CSSProperties;
/** One of these for the day, one for the low sun and one for the night, over each other. */
const HOURS = ['day', 'low', 'night'];

/** Chiku at the size of a finger nail: only what can still be seen of it. */
const LittleChiku = () => (
  <svg viewBox="0 0 24 32">
    <path fill="none" stroke="#fffdf8" strokeWidth="0.7" d="M2.5 10L9 19M8.5 9.5L9.5 18M15.5 9.5L14.5 18M21.5 10L15 19" />
    <path fill="#d3291f" d="M1.5 10.5C1.5 4.5 6 0.8 12 0.8S22.5 4.5 22.5 10.5Q20 8.7 17.3 10.5Q14.7 8.7 12 10.5Q9.3 8.7 6.7 10.5Q4 8.7 1.5 10.5Z" />
    <path fill="#fffdf8" d="M6.7 10.5C6.7 5.5 8.5 1.8 12 0.8C15.5 1.8 17.3 5.5 17.3 10.5Q14.7 8.7 12 10.5Q9.3 8.7 6.7 10.5Z" />
    <path fill="#d3291f" d="M10.3 9.5C10.3 5 11 1.9 12 0.8C13 1.9 13.7 5 13.7 9.5L12 10.5Z" />
    <path fill="#c23220" d="M9.3 25.5H14.7V29A1.4 1.4 0 0 1 12 29.5A1.4 1.4 0 0 1 9.3 29Z" />
    <g fill="#d3291f"><circle cx="8.3" cy="18.3" r="1.7" /><circle cx="15.7" cy="18.3" r="1.7" /><ellipse cx="12" cy="21.8" rx="5.3" ry="4.7" /></g>
    <ellipse cx="12" cy="22.5" rx="4" ry="3.3" fill="#ffefe4" />
    <g fill="#ff9385"><circle cx="9.3" cy="23.8" r="0.7" /><circle cx="14.7" cy="23.8" r="0.7" /></g>
    <g fill="#2a100c"><ellipse cx="10.3" cy="22.2" rx="0.65" ry="0.85" /><ellipse cx="13.7" cy="22.2" rx="0.65" ry="0.85" /></g>
    <path fill="none" stroke="#2a100c" strokeWidth="0.5" strokeLinecap="round" d="M11.2 23.7Q12 24.6 12.8 23.7" />
    <path stroke="#bf2e1b" strokeWidth="0.7" d="M12 17.4V15.8" /><circle cx="12" cy="15.4" r="0.9" fill="#ffb02e" />
  </svg>
);

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ isDark, onToggle, className = '' }) => {
  // The wheel goes on in the same direction with every change.
  const [turn, setTurn] = useState(isDark ? NIGHT : DAY);
  const shown = useRef(isDark);
  useEffect(() => {
    if (shown.current === isDark) return;
    shown.current = isDark;
    setTurn((now) => now + (isDark ? TO_NIGHT : TO_DAY));
  }, [isDark]);

  // Where the pointer is in the window, from -1 to 1: its layers follow by their depth.
  const view = useRef<HTMLSpanElement>(null);
  const lookFrom = (x: number, y: number) => {
    view.current?.style.setProperty('--px', x.toFixed(2));
    view.current?.style.setProperty('--py', y.toFixed(2));
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const box = view.current?.getBoundingClientRect();
    if (box && e.pointerType === 'mouse') lookFrom(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
  };

  const leave = (e: React.PointerEvent) => {
    lookFrom(0, 0);
    e.currentTarget.removeAttribute('data-done');
  };
  const change = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.target.parentElement?.setAttribute('data-done', '');
    onToggle(e.target.checked);
  };

  return (
    <label className={`Btn tt ${className}`} data-tip={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onPointerEnter={() => void prepareSky()} onPointerMove={onPointerMove} onPointerLeave={leave}>
      <input className="tt__input" type="checkbox" role="switch" aria-label="Dark mode" checked={isDark} onChange={change} />
      <span className="BG" aria-hidden="true" />
      <span ref={view} className={`tt__window${isDark ? ' is-night' : ''}`} aria-hidden="true">
        <span className="tt__stage">
          {HOURS.map((hour) => <i key={hour} className={`tt__air is-${hour}`} />)}
          <span className="tt__deep" style={deep(-0.9)}><i className="tt__art tt__stars" /><i className="tt__fall" /></span>
          <span className="tt__lean">
            <span className="tt__wheel" style={{ transform: `rotate(${turn}deg)` }}>
              {['sun', 'moon'].map((orb) => <i key={orb} className={`tt__orb is-${orb}`}><i className={`orb-art is-${orb}`} /></i>)}
            </span>
          </span>
          <span className="tt__deep" style={deep(1.2)}><i className="tt__art tt__clouds" /></span>
          <span className="tt__deep" style={deep(0.8)}>{HOURS.map((hour) => <i key={hour} className={`tt__art tt__hills is-${hour}`} />)}</span>
          <span className="tt__sea">
            {HOURS.map((hour) => <i key={hour} className={`tt__water is-${hour}`} />)}
            {[false, true].map((night) => <i key={String(night)} className={`tt__art tt__way ${night ? 'is-moon' : 'is-sun'}`} style={{ '--x': restIn(night).x } as React.CSSProperties} />)}
          </span>
          <span className="tt__deep" style={deep(2.2)}><i className="tt__art tt__waves" /></span>
          <span className="tt__deep" style={deep(3)}><span className="tt__chiku"><LittleChiku /></span></span>
        </span>
      </span>
    </label>
  );
};
