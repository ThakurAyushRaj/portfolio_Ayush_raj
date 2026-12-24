import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion, type Variants } from 'framer-motion';
import { useLitAtRest } from '@/lib/litAtRest';
import { isPageMoving } from '@/lib/viewport';

/**
 * Spotlight card, adapted from the 21st.dev "Spotlight Card" (EaseMize UI,
 * https://21st.dev/@jahed/components/spotlight-card).
 *
 * Kept from it: a soft light that follows the pointer across the face and
 * a brighter ring that lights the edge nearest the pointer.
 * Changed: the light is tracked per card (local coordinates, so it works
 * inside transformed parents), coloured from the Ink & Signal accent rather
 * than a rainbow hue, drawn with real elements (older CSS hides ::before and
 * ::after on some cards), and the card gets a framer-motion entrance, a
 * hover lift (CSS) and an optional small 3D tilt. The hover waits until the
 * page is at rest (see litAtRest).
 */

type Props = {
  children: React.ReactNode;
  className?: string;
  /** Max tilt in degrees; 0 turns tilt off. */
  tilt?: number;
  /** Variants for staggered entrance from a parent; when left out the card reveals itself in view. */
  variants?: Variants;
  as?: 'div' | 'article' | 'li';
  /** false: no entrance of its own (a parent motion element animates it). */
  reveal?: boolean;
  style?: React.CSSProperties;
};

export const SpotlightCard: React.FC<Props> = ({ children, className = '', tilt = 4, variants, as = 'div', style, reveal = true }) => {
  const ref = useRef<HTMLElement>(null);
  const lightRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 22, mass: 0.6 };
  const rx = useSpring(useTransform(py, [0, 1], [tilt, -tilt]), spring);
  const ry = useSpring(useTransform(px, [0, 1], [-tilt, tilt]), spring);

  const pointer = useRef<{ x: number; y: number } | null>(null);

  // Turns the card and its light to the pointer. Not while the page scrolls:
  // the light would repaint the whole card for every small move of the hand.
  const aim = () => {
    const el = ref.current;
    if (!el || !pointer.current || isPageMoving()) return;
    const r = el.getBoundingClientRect();
    const x = pointer.current.x - r.left;
    const y = pointer.current.y - r.top;
    // On the two spans that use it, not on the card: everything in the card
    // would inherit it, and be restyled for every move of the pointer.
    for (const span of [lightRef.current, ringRef.current]) {
      span?.style.setProperty('--sx', `${x}px`);
      span?.style.setProperty('--sy', `${y}px`);
    }
    px.set(x / r.width);
    py.set(y / r.height);
  };
  const track = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    pointer.current = { x: e.clientX, y: e.clientY };
    aim();
  };
  const hover = useLitAtRest((_, lit) => {
    if (lit) return aim();
    px.set(0.5);
    py.set(0.5);
  });

  const Tag = motion[as] as typeof motion.div;
  const tilting = tilt > 0 && !reduce;

  return (
    <Tag
      ref={ref as React.Ref<HTMLDivElement>}
      onPointerEnter={track}
      onPointerMove={track}
      {...hover}
      className={`spot-card group/spot ${className}`}
      style={{ ...style, ...(tilting ? { rotateX: rx, rotateY: ry, transformPerspective: 1100 } : null) }}
      {...(!reveal
        ? {}
        : variants
        ? { variants }
        : {
            initial: { opacity: 0, y: 28 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 0.15 },
            transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
          })}
    >
      <span ref={lightRef} className="spot-card__light" aria-hidden="true" />
      <span ref={ringRef} className="spot-card__ring" aria-hidden="true" />
      <div className="spot-card__body">{children}</div>
    </Tag>
  );
};
