import React, { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { ChikuAnswer } from '@/components/ui/ChikuAnswer';
import { PROJECTS } from '@/data/projects';
import { ASSISTANT } from '@/data/site';
import { TOOLS, type PlacedTool } from '@/data/skills';
import { askTool, byHeart } from '@/lib/byHeart';
import { CHIKU, FEET } from '@/lib/chikuBody';
import { createMoves, type Moves } from '@/lib/chikuMoves';
import { pace } from '@/lib/pace';
import { isPageMoving } from '@/lib/viewport';

/**
 * Chiku at the keyboard (Skills.tsx): it lives on the space bar and is the one
 * who types. For each tool of the tour it throws a light over the keys, and where
 * that comes down the key goes down. It looks at the key somebody points at, has
 * a word to say about it, and explains the tool when the space bar is pressed: at
 * once, by heart (lib/byHeart.ts), in a bubble over the keys.
 *
 * While it is on the screen the one that is out on the page stays in
 * (ChikuGuide.tsx): there is only one Chiku. "The space bar" in index.css.
 */

export interface KeyboardChikuHandle {
  /** Throws a light to the key of that tool. Resolves when it is there, or at once if nobody could see it. */
  type: (tool: PlacedTool) => Promise<void>;
}

const name = (tool: PlacedTool) => tool.short ?? tool.name;
const uses = ({ usedIn }: PlacedTool) => (usedIn.length === 1 ? `one project: ${usedIn[0].title.replace(/\s*\(.*\)$/, '')}` : `${usedIn.length} of these ${PROJECTS.length} projects`);
/** A few ways of putting it, in turn: by the tool's place on the board, so that a tool always gets the same. */
const wordsFor = (tool: PlacedTool, inHand: boolean) => {
  const turn = TOOLS.indexOf(tool) % 4;
  const known = tool.usedIn.length > 0;
  if (inHand) return known ? [`${name(tool)}? It is in ${uses(tool)}.`, `Good pick! He used it in ${uses(tool)}.`, `Ooh, ${name(tool)}! It is in ${uses(tool)}.`, `Guess where that is: in ${uses(tool)}.`][turn] : [`${name(tool)}? I can tell you more.`, `Good pick! Shall I explain?`, `Ooh, ${name(tool)}! Ask me.`, `That one? I know it well.`][turn];
  return known ? [`Tap! ${name(tool)}, in ${uses(tool)}.`, `Next I type ${name(tool)}. Shall I explain it?`, `${name(tool)} is in ${uses(tool)}.`, `Do you know where he used ${name(tool)}?`][turn] : [`Tap! That was ${name(tool)}.`, `And ${name(tool)}. Shall I explain it?`, `${name(tool)}, too. Ask me about it!`, `Do you know what he does with ${name(tool)}?`][turn];
};

const HALF_LIGHT = 9;

export const KeyboardChiku = React.forwardRef<KeyboardChikuHandle, { tool: PlacedTool; inHand: boolean; calm: boolean; /** The tool it explains stays in hand until it is done. */ onTell: (tool: PlacedTool | null) => void }>(({ tool, inHand, calm, onTell }, ref) => {
  const bar = useRef<HTMLDivElement>(null);
  const stand = useRef<HTMLDivElement>(null);
  const jump = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const moves = useRef<Moves | null>(null);
  const [told, setTold] = useState<{ question: string; text: string } | null>(null);

  useLayoutEffect(() => {
    if (!stand.current || !jump.current) return;
    moves.current = createMoves(stand.current, jump.current, calm);
    moves.current.wear('calm');
  }, [calm]);

  /** Where a key is, seen from Chiku. */
  const keyOf = useCallback((of: PlacedTool) => bar.current?.closest('.kb-keys')?.querySelector<HTMLElement>(`[data-tool="${CSS.escape(of.name)}"]`) ?? null, []);
  const lookAt = useCallback((of: PlacedTool) => {
    const key = keyOf(of);
    const box = bar.current?.parentElement;
    if (!key || !box) return;
    const [dx, dy] = [key.offsetLeft - box.offsetLeft, key.offsetTop - box.offsetTop];
    const far = Math.max(1, Math.hypot(dx, dy));
    moves.current?.lookTo((dx / far) * 1.2, (dy / far) * 1.4);
  }, [keyOf]);

  // The key in hand: a glance, and a little joy when somebody chose it.
  useEffect(() => {
    if (isPageMoving()) return undefined;
    lookAt(tool);
    if (!inHand) return undefined;
    moves.current?.wear('happy');
    moves.current?.nod();
    const timer = window.setTimeout(() => moves.current?.wear('calm'), 900);
    return () => window.clearTimeout(timer);
  }, [tool, inHand, lookAt]);

  useImperativeHandle(ref, () => ({
    async type(next) {
      const [box, key, me] = [bar.current?.parentElement, keyOf(next), moves.current];
      const board = box?.parentElement;
      const seen = box?.getBoundingClientRect();
      if (!box || !key || !me || !board || !seen || calm || pace().level > 1 || seen.top > window.innerHeight - 30 || seen.bottom < 60) return;
      lookAt(next);
      me.wear('happy');
      const [x0, y0] = [box.offsetLeft + (stand.current?.parentElement?.offsetLeft ?? 0), box.offsetTop + 18];
      const [x1, y1] = [key.offsetLeft + key.offsetWidth / 2, key.offsetTop + key.offsetHeight / 2];
      me.reach(x1 < x0 ? -1 : 1, 620, 34);
      me.nod();
      const light = document.createElement('i');
      light.className = 'kb-throw kb-tone';
      light.style.cssText = `--day:${key.style.getPropertyValue('--day')};--night:${key.style.getPropertyValue('--night')}`;
      board.append(light);
      const high = 46 + Math.abs(x1 - x0) * 0.09;
      const STEPS = 16;
      const ms = 420 + Math.hypot(x1 - x0, y1 - y0) * 0.32;
      const run = light.animate(Array.from({ length: STEPS + 1 }, (_, i) => {
        const part = i / STEPS;
        return { transform: `translate(${(x0 + (x1 - x0) * part - HALF_LIGHT).toFixed(1)}px, ${(y0 + (y1 - y0) * part - 4 * high * part * (1 - part) - HALF_LIGHT).toFixed(1)}px) rotate(${45 + 405 * part}deg) scale(${(0.6 + 0.5 * part).toFixed(2)})` };
      }), { duration: ms, delay: 130, fill: 'both' });
      await run.finished.catch(() => undefined);
      light.remove();
      window.setTimeout(() => me.wear('calm'), 500);
    },
  }), [calm, keyOf, lookAt]);

  const explain = () => {
    const question = askTool(tool.name);
    moves.current?.wear('happy');
    moves.current?.bounce();
    setTold({ question, text: byHeart(question) ?? '' });
    onTell(tool);
    window.setTimeout(() => moves.current?.wear('calm'), 1200);
  };
  const close = useCallback(() => {
    if (bubble.current?.contains(document.activeElement)) bar.current?.querySelector<HTMLElement>('.kb-space')?.focus({ preventScroll: true });
    setTold(null);
    onTell(null);
  }, [onTell]);
  const isOpen = Boolean(told);
  useEffect(() => {
    if (!isOpen) return undefined;
    bubble.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      close();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, close]);

  const words = wordsFor(tool, inHand);
  return (
    <div ref={bar} className="kb-bar">
      <button type="button" className="kb-key kb-space" onClick={explain} aria-label={`Ask ${ASSISTANT}, the AI, about ${tool.name}`}>
        <span className="kb-key__cap">
          <span key={words} className="kb-space__says">{words}</span>
          <span className="kb-space__do">Press the space bar, {ASSISTANT} explains it</span>
        </span>
      </button>
      <div className="kb-chiku" aria-hidden="true" style={{ '--feet': FEET } as React.CSSProperties}>
        <div ref={stand} className="kb-chiku__stand">
          <i className="guide__shade" />
          <div ref={jump}><div className="kb-chiku__body" dangerouslySetInnerHTML={{ __html: CHIKU }} /></div>
        </div>
      </div>
      {told && (
        <div ref={bubble} className="guide__bubble is-answer kb-told" data-side="over" tabIndex={-1} role="group" aria-label={`${ASSISTANT} answers`}>
          <ChikuAnswer key={told.question} {...told} state="there" onClose={close} />
        </div>
      )}
    </div>
  );
});
KeyboardChiku.displayName = 'KeyboardChiku';
