import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Download, MapPin } from 'lucide-react';
import { BrandTile } from '@/components/ui/BrandMark';
import { GlassButton } from '@/components/ui/GlassButton';
import { useSeenAtRest } from '@/lib/useFlow';
import { useLean } from '@/lib/useLean';

/**
 * A visiting card to pick up, made like a banknote: one thick board, white by
 * day and black by night, its corners cut inwards and its edge painted red,
 * engraved with a chain round the rim and fine lines that wind into a rosette
 * round the logo. Where the light falls on them they shine like red foil, and
 * it falls where the pointer is.
 * On the back are the ways to reach me. The code there saves them to a phone,
 * and the button saves the card itself, both sides on one picture
 * (public/ayush-raj-card.png and -dark.png): photographed from this card, so to
 * be taken again when anything on it changes.
 *
 * Under the pointer it leans, and more of its red edge comes out on the side
 * that lifts (lib/useLean.ts). Turned, it is tossed: up, over, always the same
 * way round, and down with a little spring while its shadow closes to a line
 * and opens again. That is transitions
 * and two alternating animations ("The visiting card" in index.css), so that a
 * second click in the middle of a turn just goes on.
 *
 * After 21st "Contact Card" (vora-aryan) for the code on the back, his
 * "Membership Card" and "Grain Light Card" (fransederr) for the engraving and
 * the light on it, "Wallet Card Flip" (emiralbayrak038) for the lift, and
 * "Engraved Ticket" (kedhareswer) and "Admit One Ticket" (larsen66) for the
 * corners and the frame that follows them.
 */

const WAYS: { label: string; value: string; href: string; external?: boolean }[] = [
  { label: 'Email', value: 'rajayush226@gmail.com', href: 'mailto:rajayush226@gmail.com' },
  { label: 'Phone', value: '+91 91358 31645', href: 'tel:+919135831645' },
  { label: 'LinkedIn', value: 'ayush-raj-8348a9260', href: 'https://www.linkedin.com/in/ayush-raj-8348a9260', external: true },
  { label: 'GitHub', value: 'ThakurAyushRaj', href: 'https://github.com/ThakurAyushRaj', external: true },
];

// ---- The engraving ----
// On a card of 456 x 281. A band of lines comes in from the left, twists, and
// runs through the rosette; that is one oval, turned a little further each time.
const ROSE = { x: 351, y: 97 };
const LINES = 24;
const WAVES = Array.from({ length: LINES }, (_, i) => {
  const at = (first: number, last: number) => (first + ((last - first) * i) / (LINES - 1)).toFixed(1);
  return `M-8 ${at(150, 296)}C78 ${at(262, 168)} 186 ${at(40, 270)} ${ROSE.x} ${at(66, 128)}S440 ${at(198, 0)} 466 ${at(252, -36)}`;
}).join('');
const PETALS = [{ rx: 80, ry: 34, n: 20 }, { rx: 58, ry: 46, n: 10 }];

// ---- The rim ----
// Each corner is a bite of this radius out of the board (--bite in index.css).
const CARD = { w: 456, h: 281.5 };
const BITE = 19;
const n1 = (n: number) => +n.toFixed(2);
/** The outline of the board, moved in by this much all the way round. */
const rim = (d: number) => {
  const { w, h } = CARD;
  const r = BITE + d;
  const c = n1(Math.sqrt(r * r - d * d)); // where the bite meets the straight side
  const arc = (x: number, y: number) => `A${n1(r)} ${n1(r)} 0 0 0 ${n1(x)} ${n1(y)}`;
  return `M${c} ${d}H${n1(w - c)}${arc(w - d, c)}V${n1(h - c)}${arc(w - c, h - d)}H${c}${arc(d, h - c)}V${c}${arc(c, d)}Z`;
};
const RIM = { out: 7, chain: 12, in: 17 };
/** Two waves against each other, from one corner to the next: a chain. */
const chain = (from: number, to: number, line: (at: number, off: number) => string) => {
  const half = (to - from) / Math.round((to - from) / 5.2);
  const steps = Math.round((to - from) / half);
  return [1, -1].map((side) => {
    let d = `M${line(from, 0)}`;
    for (let i = 0; i < steps; i++) d += `Q${line(from + (i + 0.5) * half, (i % 2 ? -side : side) * 5.2)} ${line(from + (i + 1) * half, 0)}`;
    return d;
  }).join('');
};
const CORNER = BITE + RIM.in + 2;
const CHAIN = [RIM.chain, CARD.h - RIM.chain].map((y) => chain(CORNER, CARD.w - CORNER, (at, off) => `${n1(at)} ${n1(y + off)}`)).join('')
  + [RIM.chain, CARD.w - RIM.chain].map((x) => chain(CORNER, CARD.h - CORNER, (at, off) => `${n1(x + off)} ${n1(at)}`)).join('');
/** In each corner, where the chain stops, a small star. */
const STARS = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => {
  const at = (BITE + RIM.chain) * Math.SQRT1_2;
  const x = sx > 0 ? at : CARD.w - at;
  const y = sy > 0 ? at : CARD.h - at;
  return `M${n1(x)} ${n1(y - 4.6)}Q${n1(x)} ${n1(y)} ${n1(x + 4.6)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y + 4.6)}Q${n1(x)} ${n1(y)} ${n1(x - 4.6)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y - 4.6)}Z`;
}).join('');

const Lines: React.FC<{ as: 'ink' | 'foil' | 'back' }> = ({ as }) => {
  const foil = as === 'foil';
  return (
  <svg data-lean={foil ? 0 : undefined} viewBox={`0 0 ${CARD.w} ${CARD.h}`} fill="none" stroke={foil ? 'url(#vc-foil)' : 'currentColor'}>
    <defs><clipPath id={`vc-in-${as}`}><path d={rim(RIM.in)} /></clipPath></defs>
    {foil && <defs><linearGradient id="vc-foil" gradientUnits="userSpaceOnUse" x1="150" y1="20" x2="440" y2="240"><stop /><stop offset="0.42" /><stop offset="0.72" /><stop offset="1" /></linearGradient></defs>}
    <g className="vc__art" clipPath={`url(#vc-in-${as})`}>
      <path d={WAVES} />
      {PETALS.flatMap(({ rx, ry, n }) => Array.from({ length: n }, (_, i) => (
        <ellipse key={`${rx}-${i}`} cx={ROSE.x} cy={ROSE.y} rx={rx} ry={ry} transform={`rotate(${(i * 180) / n} ${ROSE.x} ${ROSE.y})`} />
      )))}
    </g>
    {!foil && <path className="vc__cut" d={rim(0.4)} />}
    <g className="vc__rim">
      <path d={rim(RIM.out)} />
      <path d={rim(RIM.in)} />
      <path d={CHAIN} />
      <path d={STARS} />
    </g>
  </svg>
  );
};

/** The lines in ink, and over them the same ones in foil, seen only where the light is. */
const Engraving: React.FC = () => (
  <span className="vc__lines" aria-hidden="true">
    <Lines as="ink" />
    <span className="vc__foil" data-lean="0"><Lines as="foil" /></span>
  </span>
);

/** The logo's four brackets, round whatever they are laid over. */
const Finder: React.FC<{ className: string }> = ({ className }) => (
  <span className={`vc__finder ${className}`} aria-hidden="true"><i /><i /><i /><i /></span>
);

/** The card, one half of it ink, and an arrow that sweeps round under it. */
const TurnIcon: React.FC = () => (
  <svg className="vc-turn" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
    <g className="vc-turn__card">
      <rect x="4.6" y="3" width="14.8" height="10.4" rx="2.2" />
      <path d="M12 3v10.4H6.8a2.2 2.2 0 0 1-2.2-2.2V5.2A2.2 2.2 0 0 1 6.8 3z" fill="currentColor" stroke="none" />
    </g>
    <path className="vc-turn__sweep" pathLength={1} d="M2.4 16.4C4.1 19.2 7.6 20.9 12 20.9c4 0 7.4-1.5 9.2-4" />
    <path className="vc-turn__tip" d="M21.8 21v-4.4h-4.4" />
  </svg>
);

// Half the time of a turn: from there on it comes down again.
const TOP_OF_TURN = 400;
/** How long the button says that the card is saved. */
const SAVED_MS = 2600;

export const VisitingCard: React.FC = () => {
  const scene = useRef<HTMLDivElement>(null);
  const lean = useLean(scene);
  const [turns, setTurns] = useState(0);
  const [turning, setTurning] = useState(false);
  const [hint, setHint] = useState(false);
  const [saves, setSaves] = useState(0);
  const [saved, setSaved] = useState(false);
  const hinted = useRef(false);
  const onLink = useRef(false);
  const seen = useSeenAtRest(scene, 0.6);
  const back = turns % 2 === 1;

  const turn = () => {
    hinted.current = true;
    setHint(false);
    setTurning(true);
    setTurns((n) => n + 1);
  };
  useEffect(() => {
    if (!turning) return;
    const down = setTimeout(() => setTurning(false), TOP_OF_TURN);
    return () => clearTimeout(down);
  }, [turning, turns]);

  // One side comes up when it first lies on screen: there is something on the back.
  useEffect(() => {
    if (!seen || hinted.current) return;
    const up = setTimeout(() => setHint(true), 500);
    const down = setTimeout(() => {
      hinted.current = true;
      setHint(false);
    }, 1350);
    return () => {
      clearTimeout(up);
      clearTimeout(down);
    };
  }, [seen]);

  useEffect(() => {
    if (!saves) return;
    setSaved(true);
    const over = setTimeout(() => setSaved(false), SAVED_MS);
    return () => clearTimeout(over);
  }, [saves]);

  return (
    <div
      className="vc"
      data-back={back || undefined}
      data-turned={turns ? (back ? 'over' : 'back') : undefined}
      data-turning={turning || undefined}
      data-hint={hint || undefined}
      style={{ '--turns': turns } as React.CSSProperties}
    >
      <div
        ref={scene}
        className="vc__scene"
        {...lean}
        // A press that starts on a link and slips off it does not turn the card.
        onPointerDown={(e) => { onLink.current = !!(e.target as HTMLElement).closest('a'); }}
        onClick={(e) => {
          if (!onLink.current && !(e.target as HTMLElement).closest('a')) turn();
        }}
      >
        <span className="vc__shadow" data-lean="1" aria-hidden="true" />
        <div className="vc__lift">
          <div className="vc__lean" data-lean="0">
            <div className="vc__card">
              <i className="vc__edge" />
              <i className="vc__edge" />
              <i className="vc__body" data-lean="1" />
              <div className="vc__face vc__face--front">
                <Engraving />
                <i className="vc__light" data-lean="0" />
                <span className="vc__logo" data-lean="0"><BrandTile size="clamp(2.7rem, 13.6cqw, 3.9rem)" /></span>
                <p className="vc__title">Software Development Engineer<span>aNquest Media</span></p>
                <div className="vc__who">
                  <p className="vc__name">Ayush <em>Raj</em></p>
                  <p className="vc__place"><MapPin aria-hidden="true" />Greater Noida, UP, India</p>
                </div>
                <i className="vc__sheen" />
              </div>

              <div className="vc__face vc__face--back">
                <span className="vc__lines vc__lines--back" aria-hidden="true"><Lines as="back" /></span>
                <i className="vc__light" data-lean="0" />
                <div className="vc__ways">
                  <ul>
                    {WAYS.map(({ label, value, href, external }) => (
                      <li key={label}>
                        <a href={href} aria-label={`${label}: ${value}`} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
                          <small>{label}</small>
                          <span>{value}</span>
                          <ArrowUpRight aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                  <GlassButton
                    size="sm"
                    className="vc__save"
                    icon={saved ? <Check /> : <Download />}
                    does={saved ? undefined : 'down'}
                    on={saved}
                    href="/ayush-raj-card.png"
                    download="Ayush-Raj-card.png"
                    draggable={false}
                    onClick={(e) => {
                      // The one that is on screen: black or white.
                      const dark = document.documentElement.classList.contains('dark');
                      (e.currentTarget as unknown as HTMLAnchorElement).href = `/ayush-raj-card${dark ? '-dark' : ''}.png`;
                      setSaves((n) => n + 1);
                    }}
                    aria-label="Save my card as a picture (PNG)"
                  >
                    <span className="vc__say">
                      <span aria-hidden={saved || undefined}>Save my card</span>
                      <span aria-hidden={!saved || undefined}>Card saved</span>
                    </span>
                  </GlassButton>
                </div>
                <figure className="vc__code">
                  <span className="vc__qr">
                    <img src="/contact-qr.svg" width="130" height="130" loading="lazy" decoding="async" alt="QR code that saves Ayush Raj's contact details" />
                    <Finder className="vc__finder--code" />
                    <i className="vc__scan" />
                  </span>
                  <figcaption>Scan to save my contact</figcaption>
                </figure>
                <i className="vc__sheen" />
              </div>
            </div>
          </div>
        </div>
        {/* The picture is taken: brackets close in on the card, and a flash. */}
        {saves > 0 && <span key={saves} className="vc__shot" aria-hidden="true"><i /><Finder className="vc__finder--shot" /></span>}
      </div>
      <GlassButton
        className="vc__turn"
        icon={<TurnIcon />}
        onClick={turn}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHint(true)}
        onPointerLeave={() => setHint(false)}
      >
        Turn my card{' '}
        <span className="vc__say">
          <span aria-hidden={back || undefined}>over</span>
          <span aria-hidden={!back || undefined}>back</span>
        </span>
      </GlassButton>
      <span className="sr-only" role="status">{saved ? 'Card saved as a picture' : ''}</span>
    </div>
  );
};
