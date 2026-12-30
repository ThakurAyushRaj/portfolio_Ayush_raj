import React, { useCallback, useEffect, useRef, useState } from 'react';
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
 * When the theme changes it falls out of the sky into its box (lib/chikuDrop.ts).
 */

export type AiMood = 'thinking' | 'talking' | 'happy' | 'wink' | 'wow';

interface AiFaceProps {
  /** Alive by itself. For the few large ones; the small icons only move when their button is pointed at. */
  lively?: boolean;
  mood?: AiMood;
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

const Antenna = () => (
  <g className="ai-face__antenna">
    <path d="M12 5V2.4" />
    <circle cx="12" cy="1.3" r="1.75" />
    <circle className="ai-face__glint" cx="11.5" cy="0.8" r="0.5" />
  </g>
);
/** The hood with its ears, and the skin of the face. */
const Hood = () => (
  <>
    {[5.2, 18.8].map((x) => (
      <g key={x} className="ai-face__ear">
        <circle cx={x} cy="6.6" r="3.1" fill={HOOD} />
        <circle cx={x === 5.2 ? 5.3 : 18.7} cy="6.7" r="1.5" fill="#ffc1ad" />
      </g>
    ))}
    <path fill={HOOD} d={HEAD} />
    <path fill="url(#ai-face-skin) #ffefe4" d={SKIN} />
  </>
);
/** What changes with its mood. */
const Look: React.FC<{ mood?: AiMood | 'yawn' | 'asleep'; naps?: boolean }> = ({ mood, naps }) => {
  const glad = mood === 'happy';
  const shut = mood === 'yawn' || mood === 'asleep';
  const round = { wow: [17.4, 0.95, 1.2], yawn: [17.7, 1.9, 2], asleep: [17.2, 0.65, 0.6] }[mood as string];
  return (
    <g className="ai-face__look">
      <g className="ai-face__cheeks"><ellipse cx="6.2" cy="17" rx="1.35" ry="0.85" /><ellipse cx="17.8" cy="17" rx="1.35" ry="0.85" /></g>
      {!glad && !shut && <g className="ai-face__eyes"><Eye x={8.2} />{mood !== 'wink' && <Eye x={15.8} />}</g>}
      {(glad || shut) && <Shut x={8.2} up={glad} />}
      {(glad || shut || mood === 'wink') && <Shut x={15.8} up={!shut} />}
      {naps && <g className="ai-face__nap"><Shut x={8.2} /><Shut x={15.8} /></g>}
      {round ? <ellipse className="ai-face__mouth" cx="12" cy={round[0]} rx={round[1]} ry={round[2]} /> : <path className="ai-face__mouth" d="M10.6 16.5C11.1 17.9 12.9 17.9 13.4 16.5Z" />}
      {mood === 'yawn' && <ellipse className="ai-face__tongue" cx="12" cy="18.7" rx="1.05" ry="0.7" />}
    </g>
  );
};
/** All of the head but its sleep's Zz. */
const Head: React.FC<{ mood?: AiMood; naps?: boolean }> = (look) => <g className="ai-face__body"><Antenna /><Hood /><Look {...look} /></g>;

/** What all faces share: their colour runs, and the parts of its head for the theme change (lib/chikuDrop.ts). Once on the page (App.tsx). */
export const AiFaceInks: React.FC = () => (
  <svg className="ai-face-inks" width="0" height="0" aria-hidden="true">
    <defs>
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
      <g id="chiku-antenna"><Antenna /></g>
      <g id="chiku-hood"><Hood /></g>
      <g id="chiku-calm" className="ai-face"><Look /></g>
      {(['yawn', 'asleep', 'wow', 'happy'] as const).map((mood) => <g key={mood} id={`chiku-${mood}`} className="ai-face"><Look mood={mood} /></g>)}
    </defs>
  </svg>
);

export const AiFace: React.FC<AiFaceProps> = ({ lively, mood, className = '' }) => {
  const ref = useRef<SVGSVGElement>(null);
  const naps = Boolean(lively) && !mood;
  useLife(ref, naps);
  return (
    <svg ref={ref} viewBox="0 0 24 24" className={`ai-face ${className}`} data-lively={lively || undefined} data-mood={mood} aria-hidden="true">
      <Head mood={mood} naps={naps} />
      {naps && <g className="ai-face__zz"><path d="M20.4 4.2H22.6L20.4 7H22.6" /><path d="M23.4 0.2H25L23.4 2.2H25" /></g>}
    </svg>
  );
};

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
      <AiFace key={playing ? touched : 0} lively mood={playing ? play.mood : mood} />
      {playing && <span key={`h${touched}`} className="ai-pet__hearts" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</span>}
    </button>
  );
};
