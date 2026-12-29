import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MOON } from '@/lib/sky';
import { isPageMoving } from '@/lib/viewport';

/**
 * The site's AI assistant: a small bear in a red hood, with an antenna that
 * lights up when it has something in its head. It is the icon of every button
 * that opens the assistant, and its face in the chat. Its name is ASSISTANT in
 * data/site.ts.
 *
 * It is meant to be played with. Its button makes it hop. A lively one looks at
 * the pointer and at what is being typed, blinks, and falls asleep when nobody
 * is there. AiPet is one to touch: it laughs, winks or jumps, and says a word.
 *
 * After 21st: the face of "Kiki Ghost" (abdulahaddayatar10), the states of "AI
 * Agent Mascot States" (carolinaraulino), the nap of "Pet Cursor" (Atom SE).
 * The drawing is the site's own. index.css, "The assistant's face".
 *
 * It is the sun and the moon's guest in the theme switch as well (SunChiku and
 * MoonChiku), and by night its two large ones wear a nightcap.
 */

export type AiMood = 'thinking' | 'talking' | 'happy' | 'wink' | 'wow' | 'asleep';

interface AiFaceProps {
  /** Alive by itself. For the few large ones; the small icons only move when their button is pointed at. */
  lively?: boolean;
  mood?: AiMood;
  /** Wears a nightcap while the night theme is on (index.css). */
  nightcap?: boolean;
  className?: string;
}

const NAP_AFTER = 30_000;

/** Blinks, looks around and sleeps. Nothing of it while the page scrolls; the eyes turn once a frame at most. */
const useLife = (ref: React.RefObject<SVGSVGElement>, on: boolean) => {
  useEffect(() => {
    const face = ref.current;
    if (!face || !on || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    let nap = 0;
    let frame = 0;
    let x = 0;
    let y = 0;
    const blink = () => {
      if (!document.hidden && !isPageMoving()) {
        face.toggleAttribute('data-blink', true);
        window.setTimeout(() => face.toggleAttribute('data-blink', false), 130);
      }
      timer = window.setTimeout(blink, 2400 + Math.random() * 3600);
    };
    timer = window.setTimeout(blink, 1800);

    const wake = () => {
      face.toggleAttribute('data-asleep', false);
      window.clearTimeout(nap);
      nap = window.setTimeout(() => face.toggleAttribute('data-asleep', true), NAP_AFTER);
    };
    wake();
    const look = () => {
      frame = 0;
      if (isPageMoving()) return;
      wake();
      const box = face.getBoundingClientRect();
      const dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + box.height / 2);
      const far = Math.max(120, Math.hypot(dx, dy));
      face.style.setProperty('--look-x', (dx / far).toFixed(2));
      face.style.setProperty('--look-y', (dy / far).toFixed(2));
    };
    const lookAt = (toX: number, toY: number) => {
      x = toX;
      y = toY;
      if (!frame) frame = requestAnimationFrame(look);
    };
    const move = (e: PointerEvent) => lookAt(e.clientX, e.clientY);
    const type = (e: Event) => {
      const box = (e.target as Element).getBoundingClientRect();
      lookAt(box.left + box.width * 0.3, box.top + box.height / 2);
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    window.addEventListener('input', type, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(nap);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      window.removeEventListener('input', type);
      cancelAnimationFrame(frame);
      face.toggleAttribute('data-asleep', false);
    };
  }, [ref, on]);
};

/** The colour runs that all faces share. Once on the page (App.tsx). */
export const AiFaceInks: React.FC = () => (
  <svg className="ai-face-inks" width="0" height="0" aria-hidden="true">
    <radialGradient id="ai-face-hood" cx="0.36" cy="0.2" r="0.95">
      <stop offset="0" stopColor="#ff8a72" />
      <stop offset="0.36" stopColor="#e2412c" />
      <stop offset="0.8" stopColor="#bf2e1b" />
      <stop offset="1" stopColor="#8a1c0f" />
    </radialGradient>
    <radialGradient id="ai-face-skin" cx="0.42" cy="0.28" r="0.85">
      <stop offset="0" stopColor="#fffdf9" />
      <stop offset="0.7" stopColor="#ffefe4" />
      <stop offset="1" stopColor="#f6d2c0" />
    </radialGradient>
    <radialGradient id="ai-face-moon" cx="0.2" cy="0.62" r="0.9">
      <stop offset="0" stopColor="#fff6e6" />
      <stop offset="0.6" stopColor="#ffe2bd" />
      <stop offset="1" stopColor="#f0b98f" />
    </radialGradient>
  </svg>
);

const HOOD = 'url(#ai-face-hood) #c8331f';
const HEAD = 'M12 4.4C18.2 4.4 22 8 22 13.6C22 19.2 18 22.8 12 22.8S2 19.2 2 13.6C2 8 5.8 4.4 12 4.4Z';
const SKIN = 'M12 7.7C17 7.7 19.9 10 19.9 14.2C19.9 18.4 16.8 20.9 12 20.9S4.1 18.4 4.1 14.2C4.1 10 7 7.7 12 7.7Z';

const Eye: React.FC<{ x: number }> = ({ x }) => (
  <>
    <ellipse cx={x} cy="13.6" rx="1.75" ry="2.2" />
    <circle className="ai-face__glint" cx={x + 0.55} cy="12.8" r="0.72" />
    <circle className="ai-face__glint" cx={x - 0.55} cy="14.5" r="0.32" />
  </>
);
/** An eye that is shut: up when it laughs, down when it sleeps. */
const Shut: React.FC<{ x: number; up?: boolean }> = ({ x, up }) => (
  <path className={`ai-face__line ${up ? 'is-glad' : 'is-shut'}`} d={up ? `M${x - 1.6} 14.4Q${x} 11.6 ${x + 1.6} 14.4` : `M${x - 1.6} 13.6Q${x} 15.4 ${x + 1.6} 13.6`} />
);

/** Its lamp hangs at the tip, where the antenna's was, so it still lights up and sways with it. */
const Nightcap: React.FC = () => (
  <g className="ai-face__cap">
    <g className="ai-face__antenna">
      <path className="ai-face__cone" d="M6.6 7.2C7 2 10.400-2 15-2.400C19.600-2.800 23.100-.4 23.900 3.500C21.600 1.900 19 2.200 17.900 3.900C17.300 4.900 17.300 6 17.400 7.200Z" />
      <path className="ai-face__fold" d="M15.200 5.600C15.200 2.600 17 .3 19.700-.1" />
      <circle cx="23.700" cy="5" r="1.8" />
      <circle className="ai-face__glint" cx="23.200" cy="4.500" r="0.5" />
    </g>
    <path className="ai-face__brim" d="M6 7.500C9.500 5.300 14.500 5.300 18 7.500" />
  </g>
);

/** Dark glasses, for the sun. */
const Shades: React.FC = () => (
  <g className="ai-face__shades">
    <path d="M3.900 11.300C7 10.700 9.800 10.900 12 11.700C14.200 10.900 17 10.700 20.100 11.300C20.300 15.200 18.700 17 16.300 17C14.100 17 13 15.500 12.600 13.500H11.400C11 15.500 9.900 17 7.700 17C5.300 17 3.700 15.200 3.900 11.300Z" />
    <path className="ai-face__shine" d="M6.200 14.800L8.500 12.200M14.800 14.800L17.100 12.200" />
  </g>
);

const EYES_SHUT: (AiMood | undefined)[] = ['happy', 'asleep'];

/** All of the head: what the icons, the sun and the moon's guest have in common. */
const Head: React.FC<{ mood?: AiMood; naps?: boolean; cap?: boolean; bare?: boolean; shades?: boolean }> = ({ mood, naps, cap, bare, shades }) => {
  const open = !shades && !EYES_SHUT.includes(mood);
  return (
    <g className="ai-face__body">
      {!bare && (
        <g className="ai-face__antenna">
          <path d="M12 5V2.4" />
          <circle cx="12" cy="1.3" r="1.75" />
          <circle className="ai-face__glint" cx="11.5" cy="0.8" r="0.5" />
        </g>
      )}
      {[5.2, 18.8].map((x) => (
        <g key={x} className="ai-face__ear">
          <circle cx={x} cy="6.6" r="3.1" fill={HOOD} />
          <circle cx={x === 5.2 ? 5.3 : 18.7} cy="6.7" r="1.5" fill="#ffc1ad" />
        </g>
      ))}
      <path fill={HOOD} d={HEAD} />
      <path fill="url(#ai-face-skin) #ffefe4" d={SKIN} />
      <g className="ai-face__look">
        <g className="ai-face__cheeks"><ellipse cx="6.2" cy="17" rx="1.35" ry="0.85" /><ellipse cx="17.8" cy="17" rx="1.35" ry="0.85" /></g>
        {open && <g className="ai-face__eyes"><Eye x={8.2} />{mood !== 'wink' && <Eye x={15.8} />}</g>}
        {mood === 'happy' && !shades && <Shut x={8.2} up />}
        {(mood === 'happy' || mood === 'wink') && !shades && <Shut x={15.8} up />}
        {naps && <g className="ai-face__nap"><Shut x={8.2} /><Shut x={15.8} /></g>}
        {mood === 'asleep' && <><Shut x={8.2} /><Shut x={15.8} /></>}
        {mood === 'wow' ? <ellipse className="ai-face__mouth" cx="12" cy="17.4" rx="0.95" ry="1.2" /> : <path className="ai-face__mouth" d={shades ? 'M9.600 17.600C10.300 19.800 13.700 19.800 14.400 17.600Z' : 'M10.6 16.5C11.1 17.9 12.9 17.9 13.4 16.5Z'} />}
        {shades && <Shades />}
      </g>
      {cap && <Nightcap />}
    </g>
  );
};

export const AiFace: React.FC<AiFaceProps> = ({ lively, mood, nightcap, className = '' }) => {
  const ref = useRef<SVGSVGElement>(null);
  const naps = Boolean(lively) && !mood;
  useLife(ref, naps);
  return (
    <svg ref={ref} viewBox="0 0 24 24" className={`ai-face ${className}`} data-lively={lively || undefined} data-mood={mood} data-nightcap={nightcap || undefined} aria-hidden="true">
      <Head mood={mood} naps={naps} cap={nightcap} />
      {naps && <g className="ai-face__zz"><path d="M20.4 4.2H22.6L20.4 7H22.6" /><path d="M23.4 0.2H25L23.4 2.2H25" /></g>}
    </svg>
  );
};

/**
 * Chiku in the sky of the theme switch, round (0, 0) in a box of 24: by day it
 * is the sun, and by night it sleeps in the moon. The rays are drawn apart, as
 * they turn. For the change of the whole page these two are copied out of the
 * switch (lib/themeTransition.ts), so it is one drawing.
 */
export const SunChiku: React.FC = () => (
  <g className="ai-face" data-chiku="sun" transform="translate(-7.700 -8.400) scale(0.642)"><Head shades /></g>
);
export const MoonChiku: React.FC = () => (
  <g data-chiku="moon">
    <g className="ai-face" transform="rotate(-9) translate(-5.600 -9.300) scale(0.620)"><Head mood="asleep" cap bare /></g>
    <path fill="url(#ai-face-moon) #ffe2bd" d={MOON} />
    <g className="ai-face__craters"><circle cx="-5.600" cy="1.200" r="0.9" /><circle cx="-3" cy="5.300" r="1.150" /><circle cx="2.200" cy="6.500" r="0.7" /></g>
  </g>
);

/** The face beside its answers. */
export const AiTile: React.FC<AiFaceProps & { size: string }> = ({ size, ...face }) => (
  <span className="ai-tile" style={{ '--it': size } as React.CSSProperties} aria-hidden="true"><AiFace {...face} /></span>
);

const PLAY: { mood: AiMood; says: string }[] = [
  { mood: 'happy', says: 'Hehe, that tickles!' },
  { mood: 'wink', says: 'Psst, ask me anything.' },
  { mood: 'wow', says: 'Whoa! You found me.' },
  { mood: 'happy', says: 'Yay, a new friend!' },
];
const PLAY_MS = 1700;

/** The one to play with: touched, it does something else each time, and `onSay` gets what it says. */
export const AiPet: React.FC<AiFaceProps & { name: string; onSay?: (words: string | null) => void }> = ({ name, onSay, mood, className = '' }) => {
  const [touched, setTouched] = useState(0);
  const [playing, setPlaying] = useState(false);
  const play = PLAY[(touched - 1 + PLAY.length) % PLAY.length];
  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setTimeout(() => {
      setPlaying(false);
      onSay?.(null);
    }, PLAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, touched, onSay]);
  const touch = useCallback(() => {
    setTouched((n) => n + 1);
    setPlaying(true);
    onSay?.(PLAY[touched % PLAY.length].says);
  }, [touched, onSay]);
  return (
    <button type="button" className={`ai-pet ${className}`} onClick={touch} aria-label={`Say hello to ${name}`} data-play={playing ? play.mood : undefined}>
      {/* A new key starts its jump again when it is touched in the middle of one. */}
      <AiFace key={playing ? touched : 0} lively nightcap mood={playing ? play.mood : mood} />
      {playing && <span key={`h${touched}`} className="ai-pet__hearts" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</span>}
    </button>
  );
};
