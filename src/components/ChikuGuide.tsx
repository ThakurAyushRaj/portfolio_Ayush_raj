import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import { MessageCircle, RotateCcw } from 'lucide-react';
import { CloseButton } from '@/components/ui/CloseButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { Rich, Writing } from '@/components/ui/RichText';
import { ASSISTANT } from '@/data/site';
import { wordsAt } from '@/data/perches';
import { askAssistant } from '@/lib/assistant';
import { streamAnswer } from '@/lib/chat';
import { CHIKU, FEET } from '@/lib/chikuBody';
import { createMoves, type Moves } from '@/lib/chikuMoves';
import { ANTICS, isCard, wantsCard } from '@/lib/antics';
import { HALF, TALL, airOver, findFooting, frameOf, hostNow, isInSight, placeIn, type Footing } from '@/lib/footing';
import { pace } from '@/lib/pace';
import { isPageMoving, onViewportScroll } from '@/lib/viewport';

/**
 * Chiku, out on the page. It climbs up from behind the edge of a card, hops along
 * it, jumps over to the next one or on to a button, and offers to explain what it
 * stands on (data/perches.ts). Pressed, it does: the AI's answer is written in a
 * bubble right there, and goes on in the chat for whoever wants more. In a
 * project's dialog it does the same.
 *
 * It lies in the page, or in the dialog's text, and so scrolls along without
 * anything being done. While something scrolls it keeps still; where it is only
 * gets looked at once the page rests (lib/footing.ts). It stands on nobody's words
 * and on no button's face. In between it is up to something (lib/antics.ts): in
 * and out of a button, against a card, at work. On a slow computer (lib/pace.ts) it hops less and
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
/** Its bubble is about so wide: for each letter, and beside them. */
const [LETTER, BUBBLE] = [7.3, 58];
/** Added to what it asks: its bubble is small. */
const IN_SHORT = ' Answer in two or three short sentences.';

const isAway = () => {
  try { return sessionStorage.getItem(AWAY_KEY) === '1'; } catch { return false; }
};
/** What it has explained already, for the visit. */
const known = new Map<string, string>();

type Talk =
  | { kind: 'offers'; words: string; question: string }
  | { kind: 'cries'; words: string; to?: number }
  | { kind: 'answers'; question: string; text: string; state: 'coming' | 'there' | 'failed' };

/** Where the bubble goes, from the left end of the edge: beside Chiku, over it, or (an answer) over or under the edge. */
interface Spot { left: number; side: 'left' | 'right' | 'over' | 'under'; tail: number; room?: number; width?: number; down?: number }

const random = (from: number, to: number) => from + Math.random() * (to - from);

/** What it stood on is gone. */
class Gone extends Error {}
/** Something else came up while it was busy. */
class Stopped extends Error {}

/** Its acts, the one that is next first. */
const acts = Object.keys(ANTICS);
const nextFirst = () => {
  try {
    const at = acts.indexOf(sessionStorage.getItem(NEXT_KEY) ?? '');
    if (at > 0) acts.push(...acts.splice(0, at));
  } catch { /* private mode */ }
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
  const on = !resting && !away;

  const say = useCallback((next: Talk | null) => {
    talking.current = next;
    setTalk(next);
    if (!next) setSpot(null);
  }, []);
  /** Puts it on another edge, at once: what follows is measured there. */
  const stepOn = useCallback((next: Footing | null) => {
    here.current = next;
    flushSync(() => {
      setFooting(next);
      say(null);
    });
    if (!next) moves.current = null;
    else if (!moves.current && stand.current && jump.current) moves.current = createMoves(stand.current, jump.current, calm);
  }, [calm, say]);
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
    const wait = (ms: number) => new Promise<void>((resolve, reject) => window.setTimeout(() => (ended ? reject(new Gone()) : resolve()), ms));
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
    const pause = async (ms: number) => {
      for (let left = ms; left > 0; left -= 220) {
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
      const from = was && moves.current ? { x: was.left + moves.current.at(), y: was.top } : null;
      const [dx, dy] = from ? [from.x - (next.left + to), from.y - next.top] : [0, 0];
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

    /** The next of its acts that goes here. */
    const act = async () => {
      if (calm || isTyping() || !layer.current) return;
      for (const name of [...acts]) {
        const [me, box] = [moves.current, layer.current];
        const start = here.current;
        if (!me || !start) return;
        let over = false;
        // At a place where it does not stay.
        let abroad = false;
        const things: HTMLElement[] = [];
        const runs = new Set<[Element, Animation]>();
        const tidy = () => {
          things.forEach((thing) => { thing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).onfinish = () => thing.remove(); });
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
          const done = await ANTICS[name]({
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
      if (!at || !words || said.has(words) || isTyping()) return;
      said.add(words);
      await makeRoom(words);
      say({ kind: 'offers', words, question: wordsAt(at.perch.asks, at.el) });
      moves.current?.wear('happy');
      moves.current?.wave();
      await pause(1500);
      moves.current?.wear('calm');
      const more = (hello ? 3300 : SAYS_MS) - 1500;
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
      for (;;) {
        try {
          await quiet();
          if (pace().level) await wait(SETTLE_MS[pace().level]);
          await quiet();
          const host = hostNow();
          const next = host && (await findFooting(host, { been, but: here.current?.el, near, rather: (it) => !calm && wantsCard(acts[0]) && isCard(it) }));
          await quiet();
          if (next) await goTo(next);
          else if (!here.current) {
            await wait(700);
            continue;
          }
          round += 1;
          // The first time it says hello first.
          if (next && !said.size) await offer(true);
          else await stroll(1);
          await act();
          await quiet();
          await stroll(Math.round(random(1, 3)));
          if (next) await offer();
          // Now and then it stays for another one.
          if (Math.random() < 0.5) {
            await pause(900);
            await act();
          }
          await quiet();
          await stroll(Math.round(random(1, 3)));
          moves.current?.idle();
          await pause(next ? 1100 : 2400);
          if (round >= ROUNDS) {
            await nap();
            round = 0;
          }
        } catch (error) {
          if (!(error instanceof Gone)) throw error;
          if (ended) return;
          leave();
          round = 0;
          await wait(350).catch(() => undefined);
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
      if (!frame) frame = requestAnimationFrame(look);
    };
    // Scrolled on, the eye is somewhere else than the pointer was left.
    const offScroll = onViewportScroll(() => { if (near && !hovers) near = null; });
    window.addEventListener('pointermove', point, { passive: true });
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
      window.removeEventListener('pointermove', point);
      offScroll();
      settle.disconnect();
      // Not in the middle of React's own work.
      asking.current?.abort();
      stop.current?.();
      here.current = null;
      moves.current = null;
      talking.current = null;
      setFooting(null);
      setTalk(null);
      setSpot(null);
    };
  }, [on, calm, leave, say, stepOn]);

  // ── What it says ──
  const answer = useCallback(async (question: string) => {
    asking.current?.abort();
    const ready = known.get(question);
    if (ready) return say({ kind: 'answers', question, text: ready, state: 'there' });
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

  const pressed = () => {
    const at = here.current;
    if (!at) return;
    stop.current?.();
    moves.current?.wear('happy');
    moves.current?.bounce();
    if (talking.current?.kind === 'answers') return;
    void answer(wordsAt(at.perch.asks, at.el));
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
    if (to < 0 && x - gap - width >= low) setSpot({ left: x - gap - width, side: 'left', tail: 0 });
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
              onPointerEnter={() => { if (!talking.current) moves.current?.wear('happy'); }}
              onPointerLeave={() => { if (!talking.current) moves.current?.wear('calm'); }}
              aria-label={`${ASSISTANT}, the AI: ${wordsAt(footing.perch.asks, footing.el)}`}
              dangerouslySetInnerHTML={{ __html: CHIKU }}
            />
          </div>
        </div>
      </div>

      {talk?.kind === 'offers' && (
        <div ref={bubble} key="offer" className="guide__bubble" data-side={spot?.side} style={place}>
          <button type="button" className="guide__words" onClick={pressed}>{talk.words}</button>
          <CloseButton size="sm" className="guide__off" label={`Send ${ASSISTANT} away`} onClick={sendAway} />
        </div>
      )}
      {talk?.kind === 'cries' && <div ref={bubble} key={talk.words} className="guide__bubble is-cry" data-side={spot?.side} style={place} aria-hidden="true">{talk.words}</div>}
      {talk?.kind === 'answers' && (
        <div ref={bubble} key="answer" className="guide__bubble is-answer" data-side={spot?.side} style={place} tabIndex={-1} role="group" aria-label={`${ASSISTANT} answers`}>
          <div className="guide__top">
            <p>{talk.question}</p>
            <CloseButton size="sm" className="guide__off" label="Close the answer" onClick={close} />
          </div>
          <div className="guide__text" aria-live="polite" aria-busy={talk.state === 'coming'}>
            {!talk.text ? (
              <span className="ai-thinking" aria-label="Thinking"><span className="ai-shimmer">Thinking</span><span className="ai-thinking__dots"><i /><i /><i /></span></span>
            ) : talk.state === 'failed' ? <p className="guide__sorry">{talk.text}</p> : <Told key={talk.question} text={talk.text} more={talk.state === 'coming'} />}
          </div>
          {talk.state === 'failed' && <GlassButton size="xs" icon={<RotateCcw />} does="turn" onClick={() => void answer(talk.question)}>Try again</GlassButton>}
          {talk.state === 'there' && <GlassButton size="xs" icon={<MessageCircle />} onClick={() => askAssistant({ question: talk.question, answer: talk.text })}>Go on in the chat</GlassButton>}
        </div>
      )}
    </div>,
    host,
  );
};

/** Its answer, written out as it comes. */
const Told: React.FC<{ text: string; more: boolean }> = ({ text, more }) => {
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const follow = useCallback(() => {
    const list = box.current?.parentElement;
    if (list && list.scrollHeight - list.scrollTop - list.clientHeight < 60) list.scrollTop = list.scrollHeight;
  }, []);
  const end = useCallback(() => setDone(true), []);
  return <div ref={box}>{done ? <Rich text={text} /> : <Writing text={text} more={more} onGrow={follow} onDone={end} />}</div>;
};
