import React, { useEffect, useState } from 'react';
import { Check, CheckCheck, User, type LucideIcon } from 'lucide-react';
import { STAGE, at, lag, type State } from './place';

// The parts that the scenes share.

export const Lines: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg className="sc-lines" viewBox={STAGE}>{children}</svg>
);

/** A connection: a faint line that is drawn over, then a light runs along it. */
export const Wire: React.FC<{ d: string; s: State; delay?: number }> = ({ d, s, delay = 0 }) => (
  <g data-s={s} style={lag(delay)}>
    <path className="sc-wire" d={d} />
    <path className="sc-wire sc-wire--lit" pathLength={1} d={d} />
    <path className="sc-wire sc-wire--beam" pathLength={1} d={d} />
  </g>
);

export const Tile: React.FC<{
  box: [number, number, number, number];
  s: State;
  icon: LucideIcon;
  label: string;
  sub?: string;
  /** Rings, like a phone being called. */
  rings?: boolean;
  /** Its place in an order: 1, 2. */
  nth?: number;
}> = ({ box, s, icon: Icon, label, sub, rings, nth }) => (
  <div className="sc-tile" style={at(...box)} data-s={s}>
    {rings && <i className="sc-ring" />}
    <Icon />
    <span className="sc-label">{label}</span>
    {sub && <span className="sc-sub">{sub}</span>}
    {nth && <b className="sc-nth">{nth}</b>}
  </div>
);

export const Tick: React.FC<{ s: State; d?: number; double?: boolean }> = ({ s, d = 0, double }) => (
  <span className="sc-tick" data-s={s} style={lag(d)}>{double ? <CheckCheck /> : <Check />}</span>
);

/** Two lines: what it is, and its details. With `d` the details arrive in the step `late`; until then the first line has the place to itself. */
export const Two: React.FC<{ a: React.ReactNode; b: React.ReactNode; late?: State; d?: number }> = ({ a, b, late, d = 0 }) => (
  <span className="sc-two" data-wait={(d > 0 && !late) || undefined} style={d ? lag(d) : undefined}>
    <b>{a}</b>
    {d ? <small className="sc-in" data-s={late}>{b}</small> : <small>{b}</small>}
  </span>
);

/** One value turns into another when its step comes. */
export const Turns: React.FC<{ s: State; from: React.ReactNode; to: React.ReactNode; d?: number; pill?: boolean }> = ({ s, from, to, d = 0.55, pill }) => (
  <span className={`sc-turn ${pill ? 'sc-turn--pill' : ''}`} data-s={s} style={lag(d)}><b>{from}</b><b>{to}</b></span>
);

export const Face: React.FC<{ s?: State; icon?: LucideIcon }> = ({ s, icon: Icon = User }) => (
  <span className="sc-face" data-s={s}><Icon /></span>
);

/** The top line of a panel. */
export const Head: React.FC<{ icon: LucideIcon; title: string; children?: React.ReactNode }> = ({ icon: Icon, title, children }) => (
  <span className="sc-head"><Icon /><b>{title}</b>{children}</span>
);

/** A small drawn place: a house, a tower, a shop. */
export const Place: React.FC<{ kind: 'house' | 'tower' | 'shop' }> = ({ kind }) => (
  <svg className="sc-place" viewBox="0 0 40 26" preserveAspectRatio="xMidYMax slice">
    <path className="sc-place__sky" d="M0 0H40V26H0Z" />
    <circle className="sc-place__sun" cx="32" cy="7" r="3" />
    {kind === 'house' && <><path d="M9 26V15L19 8L29 15V26Z" /><path className="sc-place__in" d="M16.5 26V19H21.5V26ZM12 17H15V20H12ZM23.5 17H26.500V20H23.5Z" /></>}
    {kind === 'tower' && <><path d="M8 26V11H17V26ZM18.500 26V5H29V26Z" /><path className="sc-place__in" d="M10 14H12V16H10ZM13.500 14H15.500V16H13.5ZM10 18.500H12V20.500H10ZM13.500 18.500H15.500V20.500H13.500ZM21 8H23V10H21ZM25 8H27V10H25ZM21 12.500H23V14.500H21ZM25 12.500H27V14.500H25ZM21 17H23V19H21ZM25 17H27V19H25Z" /></>}
    {kind === 'shop' && <><path d="M8 26V13H31V26Z" /><path className="sc-place__roof" d="M6.500 13.500L9 8H30L32.500 13.500Z" /><path className="sc-place__in" d="M11 17H18V22H11ZM22 17H27.500V26H22Z" /></>}
    <path className="sc-place__land" d="M0 25H40V26H0Z" />
  </svg>
);

/** One line of a list in a product: a sign, what it is, and what happens to it. */
export const Item: React.FC<{
  icon?: LucideIcon;
  /** A person instead of a sign. */
  face?: boolean;
  a: React.ReactNode;
  b?: React.ReactNode;
  s: State;
  d?: number;
  /** The one this step is about. */
  hot?: boolean;
  children?: React.ReactNode;
}> = ({ icon: Icon, face, a, b, s, d = 0, hot, children }) => (
  <span className="sc-item sc-in" data-s={s && (hot ? s : 'past')} style={lag(d)}>
    {face ? <Face /> : Icon && <Icon />}
    <Two a={a} b={b} />
    {children}
  </span>
);

/** On, off, or (`turn`) switched on in this step. */
export const Switch: React.FC<{ s?: State; on?: boolean; turn?: boolean; d?: number }> = ({ s, on, turn, d = 0 }) => (
  <i className="sc-switch" data-on={on || undefined} data-turn={(turn && s) || undefined} data-s={turn ? s : undefined} style={lag(d)} />
);

/** The days of a week: worked, today, on leave. */
export const Week: React.FC<{ s: State; leave?: boolean }> = ({ s, leave }) => (
  <span className="sc-week">
    {['M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => {
      const off = i > 3;
      return <i key={i} className={off ? 'is-leave' : undefined} data-s={off ? (leave ? s : undefined) : i === 3 && !leave ? s : 'past'} style={lag(off ? 1.1 + (i - 4) * 0.2 : 0.8)}>{off && leave && s ? 'L' : day}</i>;
    })}
  </span>
);

/**
 * One page of a product. Only the page on show exists, so a product with nine
 * of them weighs no more than one. It comes without its state and gets it a
 * moment later: from then on its parts arrive. `still`: it was there from the
 * start, before the scene played. Unless told otherwise it is a list from top
 * to bottom.
 */
export const Page: React.FC<{ className?: string; still?: boolean; children: (s: State) => React.ReactNode }> = ({ className = 'sc-page', still, children }) => {
  const [here, setHere] = useState(Boolean(still));
  useEffect(() => {
    if (here) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setHere(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [here]);
  const s: State = !here ? undefined : still ? 'past' : 'now';
  return <div className={`sc-view ${className}`} data-s={s}>{children(s)}</div>;
};
