import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

// One tooltip for the whole site, in place of the browser's title box. Any
// element with data-tip="…" gets it: on hover after a short delay (at once
// when moving from one tipped element to the next), or when Tab reaches it.
// Touch never shows it, and typing in a field never does either. The look is
// per theme (.tip in index.css). It is visual only: every tipped control
// already has an accessible name, so the tooltip is hidden from screen readers.

const GAP = 10; // between the element and the tooltip
const EDGE = 8; // from the viewport edge
const DELAY = 320;

type Place = 'top' | 'bottom';
interface TipState {
  text: string;
  rect: DOMRect;
  place: Place;
}

const tipped = (node: EventTarget | null) =>
  node instanceof Element ? (node.closest('[data-tip]') as HTMLElement | null) : null;

const FIELD = 'textarea, input:not([type="checkbox"]):not([type="radio"]), [contenteditable="true"]';

export const TooltipLayer: React.FC = () => {
  const reduce = useReducedMotion();
  const [tip, setTip] = useState<TipState | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLElement | null>(null);
  const suppressed = useRef<HTMLElement | null>(null);
  // Focus that a dialog sets by itself, while it still moves in, shows none.
  const tabbed = useRef(false);
  const timer = useRef<number>();
  const watcher = useRef<MutationObserver>();

  useEffect(() => {
    const show = (el: HTMLElement) => {
      const text = el.getAttribute('data-tip');
      if (!text) return;
      target.current = el;
      // Labels that change while shown (Copy → Copied, the theme switch) update in place.
      watcher.current?.disconnect();
      watcher.current = new MutationObserver(() => {
        const next = el.getAttribute('data-tip');
        if (target.current === el && next) setTip((t) => (t ? { ...t, text: next } : t));
      });
      watcher.current.observe(el, { attributes: true, attributeFilter: ['data-tip'] });
      const rect = el.getBoundingClientRect();
      setTip({ text, rect, place: rect.top - GAP - 34 < EDGE ? 'bottom' : 'top' });
    };
    const hide = () => {
      window.clearTimeout(timer.current);
      watcher.current?.disconnect();
      target.current = null;
      setTip(null);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = tipped(e.target);
      if (!el || el === target.current || el === suppressed.current) return;
      if (el.matches(FIELD) && el === document.activeElement) return; // already typing there
      window.clearTimeout(timer.current);
      if (target.current) show(el);
      else timer.current = window.setTimeout(() => show(el), DELAY);
    };
    const onOut = (e: PointerEvent) => {
      const el = tipped(e.target);
      if (!el) return;
      const to = tipped(e.relatedTarget);
      if (to === el) return;
      if (el === suppressed.current) suppressed.current = null;
      window.clearTimeout(timer.current);
      if (!to) hide();
    };
    // A click hides it, and it stays hidden until the pointer leaves that element.
    const onDown = (e: PointerEvent) => {
      suppressed.current = tipped(e.target);
      tabbed.current = false;
      hide();
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = tipped(e.target);
      const node = e.target as HTMLElement;
      if (!el || node.matches(FIELD)) return;
      if (!tabbed.current || !node.matches(':focus-visible')) return;
      window.clearTimeout(timer.current);
      show(el);
    };
    const onFocusOut = (e: FocusEvent) => {
      if (tipped(e.target) === target.current) hide();
    };
    // Any key hides it, as the browser's own does. Tab shows the next one on focus.
    const onKey = (e: KeyboardEvent) => {
      tabbed.current = e.key === 'Tab';
      hide();
    };

    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', hide, { passive: true, capture: true });
    window.addEventListener('resize', hide);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', hide, { capture: true });
      window.removeEventListener('resize', hide);
      window.clearTimeout(timer.current);
      watcher.current?.disconnect();
    };
  }, []);

  // Place it once its size is known: centred on the element, kept inside the
  // viewport, with the arrow still pointing at the element's centre.
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el || !tip) return;
    const { rect, place } = tip;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const centre = rect.left + rect.width / 2;
    const left = Math.max(EDGE, Math.min(centre - w / 2, vw - EDGE - w));
    const top = place === 'top' ? rect.top - GAP - h : rect.bottom + GAP;
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
    el.style.setProperty('--tip-arrow', `${Math.max(12, Math.min(centre - Math.round(left), w - 12)).toFixed(1)}px`);
  }, [tip]);

  if (typeof document === 'undefined') return null;
  const dy = tip?.place === 'bottom' ? -4 : 4;
  // In a box of its own that always stays: one that goes away beside something
  // else in <body> has the browser work out the style of the whole page again.
  return createPortal(
    <div>
    <AnimatePresence>
      {tip && (
        <motion.div
          key="tip"
          ref={tipRef}
          className="tip"
          data-place={tip.place}
          role="tooltip"
          aria-hidden="true"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: dy, scale: 0.96 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ type: 'spring', stiffness: 520, damping: 32 }}
        >
          {tip.text}
          <span className="tip__arrow" />
        </motion.div>
      )}
    </AnimatePresence>
    </div>,
    document.body,
  );
};
