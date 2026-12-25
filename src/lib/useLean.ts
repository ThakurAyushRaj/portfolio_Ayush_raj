import { useEffect, useMemo, useRef, type PointerEvent, type RefObject } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Lets things lean towards the pointer. Where that is over the element comes
 * into --lean-x and --lean-y, from -0.5 to 0.5, and 0 again once it has left.
 * Not at once but on a spring, so they have some weight: they swing a little
 * too far and come back. What has data-lean="0" in the element goes with the
 * pointer, "1" hangs on that by a softer spring, and "2" on "1": what lies
 * further back follows later. One loop does it all, and only while something
 * still moves.
 *
 * Each of them gets the two values for itself, and they are not inherited
 * (@property in index.css): set on the whole card, they made the browser work
 * out the style of everything on it again in every frame.
 */
const PULL = [170, 120, 85];
const DRAG = [18, 14, 11.5];
/** Small steps, as springs go wrong on a slow frame. */
const STEP = 1 / 240;

export function useLean(ref: RefObject<HTMLElement>) {
  const reduce = useReducedMotion();
  const still = useRef(reduce);
  still.current = reduce;
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return useMemo(() => {
    const goal = [0, 0];
    const links = PULL.map(() => ({ at: [0, 0], speed: [0, 0] }));
    let last = 0;

    const run = (now: number) => {
      const el = ref.current;
      if (!el) return;
      let time = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (; time > 0; time -= STEP) {
        const dt = Math.min(time, STEP);
        links.forEach((link, i) => [0, 1].forEach((way) => {
          const to = i ? links[i - 1].at[way] : goal[way];
          link.speed[way] += ((to - link.at[way]) * PULL[i] - link.speed[way] * DRAG[i]) * dt;
          link.at[way] += link.speed[way] * dt;
        }));
      }
      const moving = links.some(({ at, speed }) => at.some((n, way) => Math.abs(n - goal[way]) > 0.0008 || Math.abs(speed[way]) > 0.004));
      if (!moving) links.forEach((link) => { link.at = [...goal]; });
      el.querySelectorAll<HTMLElement>('[data-lean]').forEach((part) => {
        const { at } = links[Number(part.dataset.lean)];
        part.style.setProperty('--lean-x', at[0].toFixed(4));
        part.style.setProperty('--lean-y', at[1].toFixed(4));
      });
      frame.current = moving ? requestAnimationFrame(run) : 0;
    };
    const go = (x: number, y: number) => {
      [goal[0], goal[1]] = [x, y];
      if (frame.current) return;
      last = performance.now();
      frame.current = requestAnimationFrame(run);
    };

    return {
      // Measured on the element that stands still, so that what leans never moves its own target.
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (still.current || event.pointerType === 'touch') return;
        const box = event.currentTarget.getBoundingClientRect();
        const share = (n: number) => Math.min(0.5, Math.max(-0.5, n - 0.5));
        go(share((event.clientX - box.left) / box.width), share((event.clientY - box.top) / box.height));
      },
      onPointerLeave: () => go(0, 0),
    };
  }, [ref]);
}
