/*
 * Theme switch: a small window on to the sea, set in the same glass tile as the
 * header's other buttons. Pressed, the sun goes down behind the sea, the sky
 * turns to dusk, and the moon comes up from the left. The boat sails across the
 * other way, and the lighthouse lights its lamp.
 *
 * It has depth: what is near moves more than what is far when the pointer goes
 * over it.
 *
 * The theme change plays day and night over the whole page
 * (lib/themeTransition.ts): the sun leaves this window for it and the moon
 * comes back into it, so meanwhile the window stands without one
 * (html.sky-over). Shapes: lib/sky.ts. Styles: index.css, "Theme switch".
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { CLOUD, DAY, GULLS, moonOf, NIGHT, RAYS, restIn, SHINE, STAR, sunOf, TO_DAY, TO_NIGHT, VIEW } from '@/lib/sky';
import { prepareSky } from '@/lib/skyPlates';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: (isDark: boolean) => void;
  className?: string;
}

// Clear of the moon's place. x, y and size in the window's units.
const STARS = [
  { x: 9, y: 8, s: 6 },
  { x: 22, y: 15, s: 4.2 },
  { x: 32, y: 6, s: 3.6 },
  { x: 14, y: 21, s: 3, warm: true },
  { x: 76, y: 7, s: 4 },
];
const HORIZON = 30;

/** Seen from its side, on its waterline: x = 0 is its mast. */
const Boat: React.FC = () => (
  <g data-boat="">
    <path className="boat__sail" d="M0.5-1.5V-11.5C4-9 5.6-5.5 5.9-1.5Z" />
    <path className="boat__jib" d="M-0.5-1.5V-9.5C-3.2-7.3-4.6-4.6-4.9-1.5Z" />
    <path className="boat__hull" d="M-6.3-0.8H6.6C6 1.3 4.9 2.4 3.2 2.4H-3.4C-4.9 2.4-5.9 1.1-6.3-0.8Z" />
    <circle className="boat__lamp" cx="-5" cy="-2" r="0.9" />
  </g>
);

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
  const paint = (name: string) => `url(#${id}${name})`;

  return (
    <label className={`Btn tt ${className}`} data-tip={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onPointerEnter={() => void prepareSky()} onPointerMove={onPointerMove} onPointerLeave={() => lookFrom(0, 0)}>
      <input className="tt__input" type="checkbox" role="switch" aria-label="Dark mode" checked={isDark} onChange={(e) => onToggle(e.target.checked)} />
      <span className="BG" aria-hidden="true" />
      <span ref={view} className={`tt__window${isDark ? ' is-night' : ''}`} aria-hidden="true">
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={`${id}d`} x2="0" y2="1"><stop stopColor="#eef6f3" /><stop offset="0.7" stopColor="#9fd6d4" /></linearGradient>
            <linearGradient id={`${id}g`} x2="0" y2="1"><stop stopColor="#4a1650" /><stop offset="0.45" stopColor="#c03a72" /><stop offset="0.7" stopColor="#f2b3cf" /></linearGradient>
            <linearGradient id={`${id}n`} x2="0" y2="1"><stop stopColor="#0f0617" /><stop offset="0.4" stopColor="#23162e" /><stop offset="0.7" stopColor="#6b4a89" /></linearGradient>
            <linearGradient id={`${id}s`} x2="0" y2="1"><stop stopColor="#4fb0b1" /><stop offset="1" stopColor="#176a77" /></linearGradient>
            <linearGradient id={`${id}t`} x2="0" y2="1"><stop stopColor="#3f2a56" /><stop offset="1" stopColor="#140a1f" /></linearGradient>
            <linearGradient id={`${id}b`} x1="1" x2="0"><stop stopColor="#fff3d6" stopOpacity="0.95" /><stop offset="1" stopColor="#fff3d6" stopOpacity="0" /></linearGradient>
            <radialGradient id={`${id}h`}><stop offset="0.35" stopColor="#fff" stopOpacity="0.95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
            <radialGradient id={`${id}m`}><stop offset="0.3" stopColor="#c9a9ee" stopOpacity="0.6" /><stop offset="1" stopColor="#c9a9ee" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width={VIEW.w} height={VIEW.h} fill={paint('d')} />
          <rect className="tt__glow" width={VIEW.w} height={VIEW.h} fill={paint('g')} />
          <rect className="tt__dark" width={VIEW.w} height={VIEW.h} fill={paint('n')} />
          <g className="tt__deep" style={{ '--deep': -0.9 } as React.CSSProperties}>
            {STARS.map(({ x, y, s, warm }, i) => (
              <svg key={i} x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 24 24" overflow="visible">
                <path className="tt__star" d={STAR} fill={warm ? '#f2a7c3' : '#f1efec'} style={{ '--i': i } as React.CSSProperties} />
              </svg>
            ))}
            <path className="tt__fall" d="M0 0L15-6" />
          </g>
          <path className="tt__beam" d="M75 19.5L16 5V33Z" fill={paint('b')} />
          <g className="tt__lean">
            <g className="tt__wheel" style={{ transform: `rotate(${turn}deg)` }}>
              <g transform={`translate(${VIEW.x} ${VIEW.y - VIEW.r}) rotate(${-DAY})`}>
                <circle r="16" fill={paint('h')} />
                <path className="tt__rays" d={RAYS} />
                <g dangerouslySetInnerHTML={{ __html: sunOf(`${id}sun`) }} />
              </g>
              <g transform={`translate(${VIEW.x} ${VIEW.y + VIEW.r}) rotate(${-NIGHT})`}>
                <circle r="16" fill={paint('m')} />
                <g dangerouslySetInnerHTML={{ __html: moonOf(`${id}moon`) }} />
              </g>
            </g>
          </g>
          <g className="tt__deep" style={{ '--deep': 1.4 } as React.CSSProperties}>
            <svg x="42" y="13" width="17" height="10.6" viewBox="0 0 64 40" overflow="visible"><path className="tt__cloud" d={CLOUD} /></svg>
            <svg x="4" y="5" width="12" height="7.5" viewBox="0 0 64 40" overflow="visible"><path className="tt__cloud tt__cloud--b" d={CLOUD} /></svg>
            <svg x="61" y="5" width="13" height="6.5" viewBox="0 0 16 8" overflow="visible"><path className="tt__cloud tt__gulls" d={GULLS} /></svg>
          </g>
          <g className="tt__deep" style={{ '--deep': 0.7 } as React.CSSProperties}>
            <path className="tt__far" d="M-4 31C1 26 6 24.5 11 25.5S20 30 26 31ZM50 31C56 27 61 23 68 23.5S80 26 90 25V31Z" />
          </g>
          <rect x="-2" y={HORIZON} width={VIEW.w + 4} height="14" fill={paint('s')} />
          <rect className="tt__dark" x="-2" y={HORIZON} width={VIEW.w + 4} height="14" fill={paint('t')} />
          {[false, true].map((night) => (
            <path key={String(night)} className={`tt__shine ${night ? 'is-moon' : 'is-sun'}`} d={SHINE} style={{ translate: `${restIn(night).x}px ${HORIZON + 2.2}px` }} />
          ))}
          <g className="tt__deep" style={{ '--deep': 2.4 } as React.CSSProperties}>
            <g className="tt__boat"><g className="tt__bow"><Boat /></g></g>
          </g>
          <g className="tt__deep" style={{ '--deep': 3.6 } as React.CSSProperties}>
            <path className="tt__near" d="M-6 50V41.5C2 39 10 39.5 18 43S30 47 34 50ZM54 50C58 41 65 36.5 73 35.8S86 36.5 92 38V50Z" />
            <g className="tt__tower">
              <path d="M72 36.5L73 22H77L78 36.5Z" /><path className="tt__band" d="M72.7 27H77.3L77.6 30.8H72.4Z" />
              <path className="tt__lamp" d="M73.3 17.8H76.7V21.2H73.3Z" /><path className="tt__cap" d="M72.3 22.3V21.2H77.7V22.3ZM72.5 18L75 15L77.5 18Z" />
            </g>
          </g>
        </svg>
      </span>
    </label>
  );
};
