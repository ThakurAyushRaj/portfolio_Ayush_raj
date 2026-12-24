import { useEffect, useMemo, useRef, type MouseEvent } from 'react';
import { whenAtRest } from '@/lib/viewport';

// Hover for things that are costly to light up (the cards' light and ring, the
// footer wordmark). While the page scrolls, everything on it passes under a
// pointer that is not moving, and each of them would start its hover in the
// middle of the scroll: a repaint the size of the card, exactly when there is
// no time for one. That made the end of the page, where the largest cards are,
// shake most.
//
// So hover follows the pointer only while the page is at rest. When a scroll
// ends, whatever is under the pointer lights up then. Styles use [data-lit]
// in place of :hover. Clicks, links and focus are not touched.
export function useLitAtRest(onChange?: (el: HTMLElement, lit: boolean) => void) {
  const changed = useRef(onChange);
  changed.current = onChange;
  // What each element is waiting to become; one hook can serve a whole list.
  const waiting = useRef(new Map<HTMLElement, () => void>());
  useEffect(() => {
    const map = waiting.current;
    return () => map.forEach((cancel) => cancel());
  }, []);

  return useMemo(() => {
    const set = (el: HTMLElement, lit: boolean) => {
      waiting.current.get(el)?.();
      const cancel = whenAtRest(() => {
        waiting.current.delete(el);
        if (el.hasAttribute('data-lit') === lit) return;
        el.toggleAttribute('data-lit', lit);
        changed.current?.(el, lit);
      });
      waiting.current.set(el, cancel);
    };
    // Mouse events, not pointer ones: a finger that scrolls lights nothing, a
    // tap does, the same as :hover.
    return {
      onMouseEnter: (event: MouseEvent<HTMLElement>) => set(event.currentTarget, true),
      onMouseLeave: (event: MouseEvent<HTMLElement>) => set(event.currentTarget, false),
    };
  }, []);
}
