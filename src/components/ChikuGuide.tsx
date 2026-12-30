import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import { CloseButton } from '@/components/ui/CloseButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { ChikuAnswer } from '@/components/ui/ChikuAnswer';
import { ASSISTANT } from '@/data/site';
import { projectIdAt, wordsAt } from '@/data/perches';
import { PROJECTS } from '@/data/projects';
import { RIDDLES, riddleAsks } from '@/data/riddles';
import { byHeart } from '@/lib/byHeart';
import { streamAnswer } from '@/lib/chat';
import { CHIKU, FEET } from '@/lib/chikuBody';
import { GRAVITY, createMoves, type Moves } from '@/lib/chikuMoves';
import { ANTICS, wantsCard } from '@/lib/antics';
import { isCard, slide, throwBits, throwSign } from '@/lib/stage';
import { TRADES, tradeAt } from '@/lib/trades';
import { HALF, TALL, airOver, findFooting, findLanding, frameOf, hostNow, isInSight, liftOf, placeIn, type Footing } from '@/lib/footing';
import { pace } from '@/lib/pace';
import { isPageMoving, onViewportScroll } from '@/lib/viewport';

/**
 * Chiku, out on the page. It climbs up from behind the edge of a card, hops along
 * it, jumps over to the next one or on to a button, and offers to explain what it
 * stands on (data/perches.ts), each time in another way: it asks, wonders, tells
 * something, lets choose, sets a riddle (data/riddles.ts). Pressed, it does, in a
 * bubble right there and at once, for what the site knows it knows by heart
 * (lib/byHeart.ts); only for the rest it asks the AI. It goes on in the chat for
 * whoever wants more. In a project's dialog it does the same. At the keyboard in
 * Skills it has a place of its own (KeyboardChiku.tsx), and is not out here then.
 *
 * It lies in the page, or in the dialog's text, and so scrolls along without
 * anything being done. While something scrolls it keeps still; where it is only
 * gets looked at once the page rests (lib/footing.ts). It stands on nobody's words
 * and on no button's face. In between it is up to something (lib/antics.ts): in
 * and out of a button, against a card, and first of all at what the card is about
 * (lib/trades.ts): the doctor on the EMR, on the telephone on the AI that calls.
 *
 * It is there to be played with, too. It can be picked up and thrown, and lands on
 * whatever lies in its way; it comes to the card somebody rests on with the
 * pointer; stroked, it is all hearts. On a slow computer (lib/pace.ts) it hops less and
 * takes its time. Sent away once, it stays away for the visit. After a
 * while with nobody there it falls asleep.
 *
 * Styles: "Chiku on the page" in index.css.
 */

const FACE = (HALF * 2 - 4);
const AWAY_KEY = 'portfolio-guide-away';
/** What it is going to do next, so that a reload does not start all over. */
const NEXT_KEY = 'portfolio-guide-next';
/** Stands this many times somewhere new before it takes a nap, unless the page moves on. */
const ROUNDS = 7;
const SAYS_MS = 4600;
/** By pace: how many of its hops it makes, and how long it lets the page rest before it looks for a place. */
const HOPS = [1, 0.5, 0.2];
const SETTLE_MS = [0, 300, 1100];
const HOP = 34;
/** So much of an edge it needs for what goes with a card. */
const WORKS = 84;
/** Its bubble is about so wide: for each letter, and beside them. */
const [LETTER, BUBBLE] = [7.3, 58];
/** Added to what it asks: its bubble is small. */
const IN_SHORT = ' Answer in two or three short sentences.';

const isAway = () => {
  try { return sessionStorage.getItem(AWAY_KEY) === '1'; } catch { return false; }
};
/** What it has explained already, for the visit. */
const known = new Map<string, string>();

/** The ways in which it offers something, one after the other, and how long each may be looked at. */
const STYLES = ['asks', 'riddle', 'wonders', 'picks', 'fact'] as const;
type Style = (typeof STYLES)[number];
const STAYS: Record<Style, number> = { asks: SAYS_MS, wonders: 4800, fact: 6000, picks: 7000, riddle: 8500 };
/** Its first one, the hello, asks. */
let styles = 1;

interface Choice { label: string; question: string; /** Said first. */ first?: string; right?: boolean }
type Talk =
  | { kind: 'offers'; style: Style; words: string; question: string; choices?: Choice[] }
  | { kind: 'cries'; words: string; to?: number }
  | { kind: 'answers'; question: string; text: string; state: 'coming' | 'there' | 'failed' };

/** Where the bubble goes, from the left end of the edge: beside Chiku, over it, or (an answer) over or under the edge. */
interface Spot { left: number; side: 'left' | 'right' | 'over' | 'under'; tail: number; room?: number; width?: number; down?: number }

/** What the pointer rests on: a card, or something as large that Chiku can explain. */
const CARDS = '[data-project], .xf__item, .xr__work li, .ed-degree, .ed-card, .hero__facts > *, #contact .spot-card';
/** It sees what somebody does near by, and has something to say about it. */
const REACTS: [string, string[]][] = [
  ['a[download]', ['Good choice! Happy reading.', 'That is a fine CV!']],
  ['#contact [aria-label^="Copy"]', ['Copied! Now write to him.', 'Got it! He replies fast.']],
  ['a[href*="github.com"]', ['Off to his code!', 'Have a look around!']],
  ['a[href*="linkedin.com"]', ['Say hello from me!']],
  ['.pc-foot .gb', ['Ooh, let us look inside!', 'Good one!']],
  ['#projects .Btn--filter', ['New cards! Where do I stand?', 'All change!']],
];
const shuffled = <T,>(of: T[]) => of.map((it) => ({ it, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ it }) => it);
/** The keyboard in Skills has a Chiku of its own: while that one is on the screen, this one stays in. */
const isAtKeyboard = () => {
  const box = document.querySelector('.kb-chiku')?.getBoundingClientRect();
  return Boolean(box && box.bottom > 60 && box.top < window.innerHeight);
};
/** Moved further than this it is not pressed but picked up; stroked over so many pixels it likes it. */
const GRAB = 7;
const STROKE = 210;
const THROW = 1500;
const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const anyOf = (...of: string[]) => of[Math.floor(Math.random() * of.length)];

const random = (from: number, to: number) => from + Math.random() * (to - from);

/** What it stood on is gone. */
class Gone extends Error {}
/** Something else came up while it was busy. */
class Stopped extends Error {}
/** Somebody has picked it up. */
class Taken extends Error {}

/** Its acts, the one that is next first. */
const acts = Object.keys(ANTICS);
const nextFirst = () => {
  try {
    const at = acts.indexOf(sessionStorage.getItem(NEXT_KEY) ?? '');
    if (at > 0) acts.push(...acts.splice(0, at));
  } catch { /* private mode */ }
};

/** What it offers there, in the way whose turn it is. Nothing twice in a visit. */
const offerAt = (at: Footing, words: string, hello: boolean, said: Set<string>): Extract<Talk, { kind: 'offers' }> | null => {
  const asks = { kind: 'offers' as const, style: 'asks' as Style, words, question: wordsAt(at.perch.asks, at.el) };
  if (hello) return asks;
  const project = PROJECTS.find(({ id }) => id === projectIdAt(at.el));
  const riddle = project && RIDDLES[project.id];
  const name = project?.title.replace(/\s*\(.*\)$/, '');
  for (let i = 0; i < STYLES.length; i++) {
    const style = STYLES[(styles + i) % STYLES.length];
    let next: typeof asks & { choices?: Choice[] } = { ...asks, style };
    if (style === 'wonders') next.words = riddle ? riddle.wonder : `Hmm… ${words}`;
    if (riddle) {
      if (style === 'wonders') next.question = riddleAsks(project.id, 'wonder');
      if (style === 'fact') next = { ...next, words: riddle.fact, question: riddleAsks(project.id, 'fact'), choices: [{ label: 'Tell me more', question: riddleAsks(project.id, 'fact') }] };
      if (style === 'picks') next = { ...next, words: `What about the ${name}?`, choices: [{ label: 'What is it?', question: `What is the ${name} project, and what did Ayush do in it?` }, { label: 'How does it work?', question: `How does the ${name} project work, step by step?` }, { label: 'His part?', question: `What exactly is Ayush's part in the ${name} project?` }] };
      if (style === 'riddle') {
        const question = riddleAsks(project.id, 'riddle');
        next = { ...next, words: riddle.asks, question, choices: shuffled(riddle.options.map((label, n) => ({ label, question, right: n === 0, first: n === 0 ? `**Right!** ${label}.` : `**Not quite.** The answer: ${riddle.options[0]}.` }))) };
      }
    } else if (style !== 'asks' && style !== 'wonders') continue;
    if (said.has(next.words)) continue;
    styles += i + 1;
    return next;
  }
  return null;
};

export const ChikuGuide: React.FC<{ resting: boolean }> = ({ resting }) => {
  const calm = Boolean(useReducedMotion());
  const [away, setAway] = useState(isAway);
  const [footing, setFooting] = useState<Footing | null>(null);
  const [talk, setTalk] = useState<Talk | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const stand = useRef<HTMLDivElement>(null);
  const jump = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const moves = useRef<Moves | null>(null);
  const here = useRef<Footing | null>(null);
  const talking = useRef<Talk | null>(null);
  const asking = useRef<AbortController | null>(null);
  /** Ends what it is up to, and puts everything back in its place. */
  const stop = useRef<(() => void) | null>(null);
  /** In somebody's hand, or in the air: its own life waits until it is down again. */
  const taken = useRef(false);
  const grip = useRef<{ id: number; x: number; y: number; last: { x: number; y: number; at: number }[]; from: { x: number; y: number }; held: boolean } | null>(null);
  const stroked = useRef({ way: 0, x: 0, since: 0 });
  /** The pointer's last click was the end of a throw. */
  const thrown = useRef(false);
  const on = !resting && !away;

  const say = useCallback((next: Talk | null) => {
    talking.current = next;
    setTalk(next);
    if (!next) setSpot(null);
  }, []);
  /** Up and down with what it stands on: a card lifts a little under the pointer. */
  const ride = useCallback(() => {
    const at = here.current;
    if (at && layer.current && !layer.current.dataset.does) layer.current.style.transform = `translateY(${liftOf(at).toFixed(1)}px)`;
  }, []);
  /** Puts it on another edge, at once: what follows is measured there. */
  const stepOn = useCallback((next: Footing | null) => {
    here.current = next;
    flushSync(() => {
      setFooting(next);
      say(null);
    });
    ride();
    if (!next) moves.current = null;
    else if (!moves.current && stand.current && jump.current) moves.current = createMoves(stand.current, jump.current, calm);
  }, [calm, ride, say]);
  const leave = useCallback(() => {
    asking.current?.abort();
    asking.current = null;
    stepOn(null);
  }, [stepOn]);

  // ── Its life ──
  useEffect(() => {
    if (!on) return undefined;
    let ended = false;
    nextFirst();
    let near: { x: number; y: number } | null = null;
    const been = new Set<Element>();
    /** It says nothing twice: tiles in a row would all get the same. */
    const said = new Set<string>();
    const hovers = window.matchMedia('(hover: hover)').matches;
    const wait = (ms: number) => new Promise<void>((resolve, reject) => window.setTimeout(() => (ended ? reject(new Gone()) : taken.current ? reject(new Taken()) : resolve()), ms));
    /** Pointed at, or reached with the keys: it waits for what comes. */
    const isHeld = () => Boolean(layer.current?.querySelector(hovers ? ':is(:hover, :focus-visible)' : ':focus-visible'));
    const isBusy = () => document.hidden || isPageMoving() || Boolean(document.querySelector('.sky, .cp-scrim'));
    const isTyping = () => Boolean(document.activeElement?.matches('input:not([type="checkbox"]), textarea'));
    const answers = () => talking.current?.kind === 'answers';

    /** Until nothing else goes on. What it stands on may be gone by then. */
    const quiet = async () => {
      let lost = 0;
      for (;;) {
        const busy = isBusy();
        const at = here.current;
        if (!busy && at) {
          const there = at.el.isConnected && at.host.isConnected && at.host === hostNow();
          if (!there) throw new Gone();
          // An answer may be scrolled away from for a moment, and read on.
          if (isInSight(at)) lost = 0;
          else if (!answers() || (lost += 1) > 24) throw new Gone();
        }
        if (!busy && !answers() && !isHeld()) return;
        await wait(220);
      }
    };
    // The card the pointer rests on, if that is another one than it is on: it goes there next.
    let over: { card: Element | null; since: number } = { card: null, since: 0 };
    let came: Element | null = null;
    const called = () => {
      const { card, since } = over;
      if (!card?.isConnected || card === came || performance.now() - since < 650) return null;
      const at = here.current;
      return at && (card.contains(at.el) || at.host !== hostNow() || !at.host.contains(card)) ? null : card;
    };
    const pause = async (ms: number) => {
      for (let left = ms; left > 0; left -= 220) {
        if (called()) return;
        await wait(Math.min(220, left));
        if (Math.random() < 0.09) moves.current?.blink();
        await quiet();
      }
    };

    const stroll = async (hops: number) => {
      const me = moves.current;
      const at = here.current;
      if (!me || !at || at.to - at.from < HOP || calm) return;
      let way = Math.random() < 0.5 ? -1 : 1;
      const air = Math.max(7, airOver(at));
      const count = Math.max(1, Math.round(hops * HOPS[pace().level]));
      for (let i = 0; i < count; i++) {
        await quiet();
        if (called()) return;
        // Now and then right across, where the edge is long.
        const far = at.to - me.at() > me.at() - at.from ? at.to : at.from;
        if (i % 4 === 3 && Math.abs(far - me.at()) > 130) {
          const to = me.at() + Math.sign(far - me.at()) * Math.min(Math.abs(far - me.at()), random(130, 260));
          await wait(me.vault(to, Math.min(air + 4, 52)) + 240);
          continue;
        }
        // Or on foot.
        if (i % 4 === 1 && Math.abs(far - me.at()) > 60) {
          await wait(me.walk(me.at() + Math.sign(far - me.at()) * random(50, Math.min(110, Math.abs(far - me.at())))) + 120);
          continue;
        }
        if (me.at() + way * HOP * 0.7 > at.to || me.at() + way * HOP * 0.7 < at.from) way = -way;
        const to = Math.min(at.to, Math.max(at.from, me.at() + way * random(HOP * 0.8, HOP * 1.35)));
        await wait(me.hop(to, Math.min(air, random(16, 26))) + (i % 3 === 2 ? 260 : 40));
      }
      me.lookTo(0, 0);
    };

    const goTo = async (next: Footing) => {
      const was = here.current;
      const eye = near ? near.x - next.el.getBoundingClientRect().left : (next.from + next.to) / 2;
      const to = Math.min(next.to, Math.max(next.from, eye + random(-60, 60)));
      const from = was && moves.current ? { x: was.left + moves.current.at(), y: was.top + liftOf(was) } : null;
      const [dx, dy] = from ? [from.x - (next.left + to), from.y - next.top - liftOf(next)] : [0, 0];
      const near_ = from && was?.host === next.host && Math.hypot(dx, dy) < 560 && isInSight(was);
      if (from && !near_ && was && isInSight(was)) {
        layer.current?.classList.add('is-behind');
        await wait(moves.current?.duck(TALL + 12) ?? 0);
      }
      if (!near_) stepOn(null);
      stepOn(next);
      const me = moves.current;
      if (!me) return;
      been.add(next.el);
      if (near_) {
        await wait(me.leap(to, dx, dy));
      } else {
        layer.current?.classList.add('is-behind');
        me.wear('calm');
        await wait(me.climb(to, TALL + 12));
        layer.current?.classList.remove('is-behind');
      }
      me.wear('calm');
      me.lookTo(0, 0);
      if (next.perch.sits) {
        me.sit(true);
        await wait(340);
      }
    };

    /** To where its bubble has room beside it, if there is such a spot: so it covers nothing. */
    const makeRoom = async (words: string) => {
      const me = moves.current;
      const at = here.current;
      if (!me || !at || at.perch.sits) return;
      const need = HALF + 8 + words.length * LETTER + BUBBLE;
      const spots = [Math.min(me.at(), at.to + HALF * 1.7 - need), Math.max(me.at(), at.from - HALF * 1.7 + need)].filter((x) => x >= at.from && x <= at.to);
      if (!spots.length) return;
      const to = spots.reduce((a, b) => (Math.abs(a - me.at()) <= Math.abs(b - me.at()) ? a : b));
      while (Math.abs(to - me.at()) > 2) {
        await quiet();
        const step = Math.min(Math.abs(to - me.at()), HOP * 1.4);
        await wait(me.hop(me.at() + Math.sign(to - me.at()) * step, Math.min(22, Math.max(7, airOver(at)))));
      }
      me.lookTo(0, 0);
    };

    /** What goes with this card, the first time it is here; then the next of its acts that goes on any card. */
    const worked = new Set<string>();
    /** What goes with a card and was not done yet. */
    const tradeFor = (el: HTMLElement) => {
      const project = projectIdAt(el);
      const name = calm ? null : tradeAt(el, project);
      const key = name + (project ?? '');
      return name && !worked.has(key) ? { name, key } : null;
    };
    const act = async () => {
      const place = here.current;
      if (calm || isTyping() || !layer.current || !place) return;
      const trade = tradeFor(place.el);
      for (const name of trade ? [trade.name, ...acts] : [...acts]) {
        const own = name === trade?.name;
        const [me, box] = [moves.current, layer.current];
        const start = here.current;
        if (!me || !start) return;
        let over = false;
        // At a place where it does not stay.
        let abroad = false;
        const things: HTMLElement[] = [];
        const runs = new Set<[Element, Animation]>();
        const tidy = () => {
          things.forEach((thing) => { thing.animate([{ opacity: 0 }], { duration: 180, fill: 'forwards' }).onfinish = () => thing.remove(); });
          say(null);
          delete box.dataset.does;
          stop.current = null;
        };
        stop.current = () => {
          over = true;
          // From where it is just now, not all at once.
          runs.forEach(([el, run]) => {
            if (run.playState !== 'running') return;
            const { translate, scale } = getComputedStyle(el);
            run.cancel();
            el.animate([{ translate, scale }, { translate: '0 0', scale: '1' }], { duration: 260, easing: 'ease-out' });
          });
          box.classList.remove('is-behind', 'is-inside');
          me.still();
          const at = here.current;
          if (at) me.put(Math.min(at.to, Math.max(at.from, me.at())));
          me.wear('calm');
          me.lookTo(0, 0);
          tidy();
        };
        box.dataset.does = name;
        try {
          const done = await (own ? TRADES : ANTICS)[name]({
            me,
            get at() { return here.current as Footing; },
            layer: box,
            beat: async (ms) => {
              await wait(ms);
              if (over) throw new Stopped();
              if (isBusy()) {
                stop.current?.();
                throw new Stopped();
              }
              if (!here.current || !isInSight(here.current) || here.current.host !== hostNow()) throw new Gone();
            },
            cry: (words, to) => say(words ? { kind: 'cries', words, to } : null),
            shake: (el, frames, duration, along) => (along ? [el, box] : [el]).forEach((node) => runs.add([node, node.animate(frames, { duration, easing: 'ease-in-out' })])),
            prop: (kind, html = '', held) => {
              const thing = document.createElement('span');
              thing.className = `guide__prop guide__${kind}`;
              thing.innerHTML = html;
              if (held) jump.current?.append(thing);
              else stand.current?.before(thing);
              things.push(thing);
              return thing;
            },
            go: (to) => {
              abroad = to.el !== start.el;
              stepOn(to);
            },
          });
          if (over) return;
          tidy();
          if (!done) continue;
          if (own) {
            worked.add(trade.key);
            return;
          }
          acts.splice(acts.indexOf(name), 1);
          acts.push(name);
          try { sessionStorage.setItem(NEXT_KEY, acts[0]); } catch { /* private mode */ }
          return;
        } catch (error) {
          if (!over) stop.current?.();
          if (!(error instanceof Stopped)) throw error;
          if (abroad && !answers()) throw new Gone();
          return;
        }
      }
    };

    const offer = async (hello = false) => {
      const at = here.current;
      const words = at && wordsAt(at.perch.says, at.el);
      if (!at || !words || isTyping()) return;
      const next = offerAt(at, words, hello, said);
      if (!next) return;
      said.add(next.words);
      await makeRoom(next.words);
      say(next);
      moves.current?.wear(next.style === 'wonders' ? 'calm' : 'happy');
      if (next.style === 'wonders') moves.current?.lookTo(0.4, -1.4);
      else if (next.style === 'fact') moves.current?.cheer();
      else moves.current?.wave();
      await pause(1500);
      moves.current?.wear('calm');
      const more = (hello ? 3300 : STAYS[next.style]) - 1500;
      await pause(more / 2);
      moves.current?.nod();
      await pause(more / 2);
      say(null);
    };

    const nap = async () => {
      const me = moves.current;
      if (!me) return;
      me.sit(true);
      me.wear('asleep');
      const start = window.scrollY;
      const pointed = near;
      const host = here.current?.host;
      const text = host?.scrollTop;
      while (window.scrollY === start && host === hostNow() && host?.scrollTop === text && near === pointed) {
        await wait(400);
        await quiet();
      }
      me.wear('wow');
      me.sit(Boolean(here.current?.perch.sits));
      await wait(500);
      me.wear('calm');
    };

    const live = async () => {
      let round = 0;
      // Put down somewhere it goes on from there.
      let stays = false;
      for (;;) {
        try {
          await quiet();
          if (pace().level) await wait(SETTLE_MS[pace().level]);
          await quiet();
          const host = hostNow();
          if (isAtKeyboard() && !document.documentElement.classList.contains('has-project-dialog')) {
            if (!here.current) {
              await wait(700);
              continue;
            }
            layer.current?.classList.add('is-behind');
            await wait(moves.current?.duck(TALL + 12) ?? 0);
            throw new Gone();
          }
          const card = called();
          const next = !stays && host && (await findFooting(host, { been, but: here.current?.el, near, rather: (it) => (card ? (card.contains(it.el) ? 9000 : 0) : !calm && wantsCard(acts[0]) && isCard(it) ? 900 : 0), room: (el) => (tradeFor(el) ? WORKS : 0) }));
          await quiet();
          if (card) {
            came = card;
            if (next && card.contains(next.el) && here.current && !calm) {
              say({ kind: 'cries', words: anyOf('Coming!', 'Oh, that one?', 'On my way!') });
              await wait(520);
            }
          }
          if (next) await goTo(next);
          else if (!here.current) {
            await wait(700);
            continue;
          }
          round += 1;
          const now = here.current;
          came = now?.el.closest(CARDS) ?? came;
          // The first time it says hello first.
          if (now && !said.size) {
            await offer(true);
            // Nobody would think of it.
            if (!calm && said.size) {
              say({ kind: 'cries', words: 'You can throw me, too!' });
              await pause(1900);
              say(null);
            }
          }
          else {
            await stroll(1);
            await offer();
          }
          stays = false;
          await quiet();
          await act();
          await quiet();
          await stroll(Math.round(random(1, 2)));
          // It has more to say here, or it is up to something else.
          if (!called()) {
            await pause(500);
            await (Math.random() < 0.6 ? offer() : act());
          }
          await quiet();
          await stroll(1);
          moves.current?.idle();
          await pause(next ? 700 : 2000);
          if (round >= ROUNDS) {
            await nap();
            round = 0;
          }
        } catch (error) {
          if (error instanceof Taken) {
            while (taken.current && !ended) await sleep(80);
            if (ended) return;
            stays = Boolean(here.current);
            continue;
          }
          if (!(error instanceof Gone)) throw error;
          if (ended) return;
          leave();
          round = 0;
          await sleep(350);
          if (ended) return;
        }
      }
    };

    // It looks at the pointer, where it stands still.
    let frame = 0;
    const look = () => {
      frame = 0;
      const box = isPageMoving() ? null : stand.current?.getBoundingClientRect();
      if (!box || !near) return;
      const [dx, dy] = [near.x - box.left, near.y - (box.top - TALL * 0.7)];
      const far = Math.max(140, Math.hypot(dx, dy));
      moves.current?.lookTo(dx / far, dy / far);
    };
    const point = (e: PointerEvent) => {
      near = { x: e.clientX, y: e.clientY };
      const card = hovers && e.target instanceof Element && !e.target.closest('.guide') ? e.target.closest(CARDS) : over.card;
      over = { card, since: performance.now() };
      if (!frame && !taken.current) frame = requestAnimationFrame(look);
    };
    let riding = 0;
    let rides = 0;
    const follow = () => {
      if (!isPageMoving()) ride();
      riding = performance.now() < rides ? requestAnimationFrame(follow) : 0;
    };
    const lifted = (e: Event) => {
      if (!here.current || !(e.target instanceof Element) || !e.target.contains(here.current.el)) return;
      rides = performance.now() + 750;
      riding ||= requestAnimationFrame(follow);
    };
    document.addEventListener('transitionrun', lifted, { passive: true });
    // Scrolled on, the eye is somewhere else than the pointer was left.
    const offScroll = onViewportScroll(() => { if (near && !hovers) near = null; });
    window.addEventListener('pointermove', point, { passive: true });
    const react = (e: MouseEvent) => {
      const at = e.target instanceof Element && !e.target.closest('.guide') ? e.target : null;
      const words = at && REACTS.find(([selector]) => at.closest(selector))?.[1];
      if (!words || !here.current || !layer.current || layer.current.dataset.does || answers() || taken.current || !isInSight(here.current)) return;
      moves.current?.wear('happy');
      moves.current?.bounce();
      const cry: Talk = { kind: 'cries', words: anyOf(...words) };
      say(cry);
      window.setTimeout(() => { if (talking.current === cry) say(null); }, 1900);
    };
    document.addEventListener('click', react, true);
    // What it stands on moves when something above it opens or closes.
    const settle = new ResizeObserver(() => {
      const at = here.current;
      const place = at && placeIn(at.host, at.el);
      if (!at || !place || (place.left === at.left && place.top === at.top)) return;
      here.current = { ...at, ...place };
      setFooting(here.current);
    });
    const page = document.getElementById('main');
    if (page) settle.observe(page);

    const start = window.setTimeout(() => void live(), 1600);
    return () => {
      ended = true;
      window.clearTimeout(start);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(riding);
      document.removeEventListener('transitionrun', lifted);
      window.removeEventListener('pointermove', point);
      document.removeEventListener('click', react, true);
      offScroll();
      settle.disconnect();
      // Not in the middle of React's own work.
      asking.current?.abort();
      stop.current?.();
      taken.current = false;
      grip.current = null;
      here.current = null;
      moves.current = null;
      talking.current = null;
      setFooting(null);
      setTalk(null);
      setSpot(null);
    };
  }, [on, calm, leave, ride, say, stepOn]);

  // ── What it says ──
  const answer = useCallback(async (question: string, first?: string) => {
    asking.current?.abort();
    const ready = known.get(question) ?? byHeart(question);
    if (ready) {
      say({ kind: 'answers', question, text: first ? `${first}\n${ready}` : ready, state: 'there' });
      moves.current?.nod();
      return undefined;
    }
    const controller = new AbortController();
    asking.current = controller;
    const me = moves.current;
    say({ kind: 'answers', question, text: '', state: 'coming' });
    me?.think(true);
    try {
      const text = await streamAnswer([{ role: 'user', text: question + IN_SHORT }], (soFar) => {
        if (!controller.signal.aborted) say({ kind: 'answers', question, text: soFar, state: 'coming' });
      }, controller.signal);
      known.set(question, text);
      say({ kind: 'answers', question, text, state: 'there' });
      me?.wear('happy');
      me?.nod();
    } catch (error) {
      if (controller.signal.aborted) return undefined;
      say({ kind: 'answers', question, text: error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.', state: 'failed' });
      me?.wear('wow');
    } finally {
      me?.think(false);
    }
    return undefined;
  }, [say]);

  // ── In somebody's hand ──
  const grab = (e: React.PointerEvent<HTMLButtonElement>) => {
    thrown.current = false;
    if (calm || e.button !== 0 || taken.current || !moves.current) return;
    grip.current = { id: e.pointerId, x: e.clientX, y: e.clientY, last: [], from: { x: 0, y: 0 }, held: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drag = (e: React.PointerEvent) => {
    const [me, at, hold] = [moves.current, here.current, grip.current];
    if (!me || !at || !layer.current) return;
    if (!hold) {
      // To and fro over it, without a button.
      const stroke = stroked.current;
      const step = stroke.way ? Math.abs(e.clientX - stroke.x) : 1;
      stroke.x = e.clientX;
      if (e.pointerType === 'mouse' && talking.current?.kind !== 'answers' && e.timeStamp > stroke.since && (stroke.way += step) > STROKE) {
        stroked.current = { way: 0, x: 0, since: e.timeStamp + 1800 };
        me.wear('happy');
        if (!calm) me.cheer();
        for (const side of [-16, 0, 16]) throwSign(layer.current, me.at() + side - 4, me.down() - 50, '♥');
      }
      return;
    }
    if (hold.id !== e.pointerId) return;
    if (!hold.held) {
      if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < GRAB) return;
      hold.held = true;
      taken.current = true;
      thrown.current = true;
      asking.current?.abort();
      stop.current?.();
      say(null);
      hold.from = { x: me.at(), y: me.down() };
      me.hold();
      layer.current.dataset.does = 'fly';
    }
    // Not out of the window, nor under the dialog's end.
    const frame = frameOf(at.host);
    const [x, y] = [Math.min(frame.right - HALF, Math.max(frame.left + HALF, e.clientX)), Math.min(frame.bottom - HALF, Math.max(frame.top + HALF, e.clientY))];
    hold.last = [...hold.last.filter((it) => e.timeStamp - it.at < 90), { x, y, at: e.timeStamp }];
    const [first] = hold.last;
    me.put(hold.from.x + x - hold.x, hold.from.y + y - hold.y);
    me.swing(Math.max(-38, Math.min(38, (first.x - x) * 0.5)));
  };
  const letGo = async (e: React.PointerEvent) => {
    const [me, at, hold] = [moves.current, here.current, grip.current];
    grip.current = null;
    if (!hold?.held || !me || !at || !layer.current) return;
    const [first, last] = [hold.last[0], hold.last[hold.last.length - 1]];
    // Held still at the end, it only falls.
    const time = e.timeStamp - last.at < 60 && e.type === 'pointerup' ? Math.max(16, last.at - first.at) / 1000 : Infinity;
    const [vx, vy] = [(last.x - first.x) / time, (last.y - first.y) / time].map((v) => Math.max(-THROW, Math.min(THROW, v)));
    const host = at.host;
    const corner = layer.current.getBoundingClientRect();
    const feet = { x: corner.left + me.at(), y: corner.top + me.down() };
    const down = await findLanding(host, feet, [vx, vy], GRAVITY);
    if (!layer.current || here.current !== at) {
      taken.current = false;
      return;
    }
    if (!down) {
      taken.current = false;
      return leave();
    }
    const box = down.footing.el.getBoundingClientRect();
    const [dx, dy] = [feet.x - box.left - down.to, feet.y - box.top];
    stepOn(down.footing);
    await sleep(me.fly(down.to, dx, dy, Math.hypot(vx, vy), down.seconds));
    if (layer.current && here.current?.el === down.footing.el) {
      const dip = [slide(0), { ...slide(0, 7), offset: 0.25 }, { ...slide(0, -3), offset: 0.55 }, slide(0)];
      if (!pace().level && isCard(down.footing)) [down.footing.el, layer.current].forEach((node) => node.animate(dip, 420));
      throwBits(layer.current, down.to, 0);
      const hard = Math.hypot(vx, vy) > 500;
      me.wear(hard ? 'happy' : 'calm');
      say({ kind: 'cries', words: hard ? anyOf('Wheee! Again!', 'I can fly!', 'What a throw!') : anyOf('Nice spot!', 'Thanks for the lift!', 'Oh, here? Fine!') });
      await sleep(1300);
      if (talking.current?.kind === 'cries') say(null);
      if (layer.current) delete layer.current.dataset.does;
    }
    taken.current = false;
  };

  const pressed = () => {
    // The end of a throw is no press.
    if (thrown.current) {
      thrown.current = false;
      return;
    }
    const at = here.current;
    if (!at) return;
    stop.current?.();
    moves.current?.wear('happy');
    moves.current?.bounce();
    if (talking.current?.kind === 'answers') return;
    void answer(talking.current?.kind === 'offers' ? talking.current.question : wordsAt(at.perch.asks, at.el));
  };
  const close = useCallback(() => {
    asking.current?.abort();
    asking.current = null;
    moves.current?.wear('calm');
    moves.current?.bounce();
    // With the keys one is back where one came from.
    if (bubble.current?.contains(document.activeElement)) layer.current?.querySelector<HTMLElement>('.guide__chiku')?.focus({ preventScroll: true });
    say(null);
  }, [say]);
  const choose = ({ question, first, right }: Choice) => {
    const me = moves.current;
    if (!me || !layer.current) return;
    stop.current?.();
    me.wear(right === false ? 'wow' : 'happy');
    if (right) {
      me.cheer();
      if (!calm) throwBits(layer.current, me.at(), -46, Array(12).fill(''));
    } else me.nod();
    void answer(question, first);
  };
  const sendAway = () => {
    try { sessionStorage.setItem(AWAY_KEY, '1'); } catch { /* private mode */ }
    setAway(true);
  };

  // Esc closes the answer first, and only then what is behind it.
  const isAnswer = talk?.kind === 'answers';
  useEffect(() => {
    if (!isAnswer) return undefined;
    const box = bubble.current;
    box?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isAnswer, close]);

  // Beside Chiku while there is room on its edge, so that it lies on nothing; an
  // answer goes where there is more room, over the edge or under it.
  const words = talk && talk.kind !== 'answers' ? talk.words : null;
  useLayoutEffect(() => {
    const at = here.current;
    const box = bubble.current;
    if (!talk || !at || !box || !layer.current) return;
    const x = moves.current?.at() ?? 0;
    const edge = layer.current.getBoundingClientRect();
    const frame = frameOf(at.host);
    const [low, high] = [frame.left + 10 - edge.left, frame.right - 10 - edge.left];
    if (isAnswer) {
      const width = Math.min(360, high - low);
      const over = edge.top - TALL - 14 - frame.top;
      // The assistant's own button floats in the corner.
      const under = frame.bottom - edge.top - (x + width > high - 260 && !at.host.classList.contains('pm-body') ? 100 : 22);
      const left = Math.min(Math.max(x - 60, low), high - width);
      setSpot({ left, width, side: over > under || over > 330 ? 'over' : 'under', tail: x - left, room: Math.min(400, Math.max(150, over > 330 ? over : Math.max(over, under))) });
      return;
    }
    const width = box.offsetWidth;
    const gap = HALF + 8;
    const down = moves.current?.down() ?? 0;
    if (down) {
      const left = Math.min(Math.max(x - width / 2, low), high - width);
      return setSpot({ left, side: 'over', tail: x - left, down });
    }
    const to = talk.kind === 'cries' ? talk.to ?? 0 : 0;
    // Beside it, a card must not go up under the header.
    const isLow = edge.top - TALL * 0.36 - box.offsetHeight > frame.top;
    if (!isLow) {
      const left = Math.min(Math.max(x - width / 2, low), high - width);
      setSpot({ left, side: 'under', tail: x - left });
    } else if (to < 0 && x - gap - width >= low) setSpot({ left: x - gap - width, side: 'left', tail: 0 });
    else if (to > 0 && x + gap + width <= high) setSpot({ left: x + gap, side: 'right', tail: 0 });
    else if (!to && x + gap + width <= Math.min(high, at.to + HALF * 2)) setSpot({ left: x + gap, side: 'right', tail: 0 });
    else if (!to && x - gap - width >= Math.max(low, at.from - HALF * 2)) setSpot({ left: x - gap - width, side: 'left', tail: 0 });
    else {
      const left = Math.min(Math.max(x - width / 2, low), high - width);
      setSpot({ left, side: edge.top - TALL - box.offsetHeight - 12 > frame.top ? 'over' : 'under', tail: x - left });
    }
    // Not for every word of an answer that comes in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAnswer, words]);

  if (!footing) return null;
  const { host, left, top } = footing;
  const place = { left: spot?.left ?? 0, translate: spot?.down ? `0 ${spot.down}px` : undefined, width: spot?.width, '--tail': `${spot?.tail ?? 0}px`, '--room': `${spot?.room ?? 0}px`, visibility: spot ? undefined : 'hidden' } as React.CSSProperties;
  return createPortal(
    <div ref={layer} className="guide" style={{ left, top, '--face': `${FACE}px`, '--tall': `${(FACE * FEET).toFixed(1)}px` } as React.CSSProperties}>
      <div className="guide__edge">
        <div ref={stand} className="guide__stand">
          <i className="guide__shade" aria-hidden="true" />
          <div ref={jump}>
            <button
              type="button"
              className="guide__chiku"
              onClick={pressed}
              onPointerDown={grab}
              onPointerMove={drag}
              onPointerUp={(e) => void letGo(e)}
              onPointerCancel={(e) => void letGo(e)}
              onDragStart={(e) => e.preventDefault()}
              onPointerEnter={() => { if (!talking.current) moves.current?.wear('happy'); }}
              onPointerLeave={() => { stroked.current.way = 0; if (!talking.current && !taken.current) moves.current?.wear('calm'); }}
              aria-label={`${ASSISTANT}, the AI: ${wordsAt(footing.perch.asks, footing.el)}`}
              dangerouslySetInnerHTML={{ __html: CHIKU }}
            />
          </div>
        </div>
      </div>

      {talk?.kind === 'offers' && (
        <div ref={bubble} key={talk.words} className="guide__bubble" data-style={talk.style} data-side={spot?.side} style={place}>
          {talk.choices ? (
            <div className="guide__card">
              <p className="guide__label">{talk.style === 'fact' ? 'Did you know?' : talk.style === 'riddle' ? 'A riddle' : 'You choose'}</p>
              <p className="guide__asks">{talk.words}</p>
              <div className="guide__picks">{talk.choices.map((choice) => <GlassButton key={choice.label} size="xs" onClick={() => choose(choice)}>{choice.label}</GlassButton>)}</div>
            </div>
          ) : <button type="button" className="guide__words" onClick={pressed}>{talk.words}</button>}
          <CloseButton size="sm" className="guide__off" label={`Send ${ASSISTANT} away`} onClick={sendAway} />
        </div>
      )}
      {talk?.kind === 'cries' && <div ref={bubble} key={talk.words} className="guide__bubble is-cry" data-side={spot?.side} style={place} aria-hidden="true">{talk.words}</div>}
      {talk?.kind === 'answers' && (
        <div ref={bubble} key="answer" className="guide__bubble is-answer" data-side={spot?.side} style={place} tabIndex={-1} role="group" aria-label={`${ASSISTANT} answers`}>
          <ChikuAnswer {...talk} onClose={close} onAgain={() => void answer(talk.question)} />
        </div>
      )}
    </div>,
    host,
  );
};
