import { useMemo, useRef, type MouseEvent } from 'react';

// Hover for the cards and tiles, marked on the element as [data-lit].
//
// It comes on the moment the pointer is over the card, in the middle of a
// scroll too: a card that slides under a still pointer lights up as it passes.
// Whatever lights up therefore has to be cheap to draw while the page moves:
// styles behind [data-lit] fade and move layers (opacity, transform) and leave
// large repaints out.
//
// Mouse events, not pointer ones: a finger that scrolls lights nothing, a tap
// does, the same as :hover.
export function useLit(onChange?: (el: HTMLElement, lit: boolean) => void) {
  const changed = useRef(onChange);
  changed.current = onChange;
  return useMemo(() => {
    const set = (el: HTMLElement, lit: boolean) => {
      if (el.hasAttribute('data-lit') === lit) return;
      el.toggleAttribute('data-lit', lit);
      changed.current?.(el, lit);
    };
    return {
      onMouseEnter: (event: MouseEvent<HTMLElement>) => set(event.currentTarget, true),
      onMouseLeave: (event: MouseEvent<HTMLElement>) => set(event.currentTarget, false),
    };
  }, []);
}
