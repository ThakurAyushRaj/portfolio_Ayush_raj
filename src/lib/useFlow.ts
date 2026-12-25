import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useReducedMotion } from 'framer-motion';
import { whenAtRest } from '@/lib/viewport';

/**
 * Whether at least `amount` of the element is on screen. The answer changes
 * only once the page is at rest: a scene that starts redraws a good part of
 * itself, and a page scrolled past a dozen of them has no time for that.
 */
export function useSeenAtRest(ref: RefObject<Element>, amount: number) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancel: (() => void) | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        cancel?.();
        cancel = whenAtRest(() => setSeen(last.isIntersecting && last.intersectionRatio >= amount));
      },
      { threshold: amount },
    );
    observer.observe(el);
    return () => {
      cancel?.();
      observer.disconnect();
    };
  }, [ref, amount]);
  return seen;
}

// Which step of a project's flow its scene is acting out.
//
// It starts at -1 (nothing lit yet) and goes to the first step when `running`
// first turns true, so the scene draws itself in where it can be seen. There
// is no timer here: the bar that fills under the current step is a CSS
// animation, and `next` is called when it ends. Pausing that one animation
// therefore pauses everything, and it goes on from where it stopped.
//
// Under reduced motion nothing plays by itself; the scene stands still at
// `restAt`.
export function useFlow(count: number, running: boolean, restAt = count - 1) {
  const reduce = useReducedMotion() ?? false;
  const [step, setStep] = useState(reduce ? restAt : -1);
  const cancel = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    if (running) setStep((now) => Math.max(now, 0));
  }, [running]);
  useEffect(() => () => cancel.current?.(), []);

  // A step redraws part of the scene, so it waits for a scroll to end.
  const next = useCallback(() => {
    cancel.current?.();
    cancel.current = whenAtRest(() => setStep((now) => (now + 1) % count));
  }, [count]);

  return { step, setStep, next, reduce };
}
