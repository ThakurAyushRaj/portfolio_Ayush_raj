import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { useLit } from '@/lib/lit';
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
 * ::after on some cards), and the card gets a hover lift (CSS) and an optional
 * small 3D tilt. A card that slides under a
 * still pointer in the middle of a scroll lights up too, so the light is a
 * layer that is moved, never repainted.
 */

type Props = {
  children: React.ReactNode;
  className?: string;
  /** Max tilt in degrees; 0 turns tilt off. */
  tilt?: number;
  as?: 'div' | 'article' | 'li';
  style?: React.CSSProperties;
};

export const SpotlightCard: React.FC<Props> = ({ children, className = '', tilt = 4, as = 'div', style }) => {
  const ref = useRef<HTMLElement>(null);
  const lightRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 22, mass: 0.6 };
  const rx = useSpring(useTransform(py, [0, 1], [tilt, -tilt]), spring);
  const ry = useSpring(useTransform(px, [0, 1], [-tilt, tilt]), spring);

  const pointer = useRef<{ x: number; y: number } | null>(null);

  // Turns the card and its light to the pointer.
  const aim = (arriving = false) => {
    const el = ref.current;
    if (!el || !pointer.current) return;
    const r = el.getBoundingClientRect();
    const x = pointer.current.x - r.left;
    const y = pointer.current.y - r.top;
    if (lightRef.current) lightRef.current.style.transform = `translate(${x}px, ${y}px)`;
    // The ring is painted, so during a scroll it stays where it lit up. Set on
    // the ring itself: everything in the card would inherit it from the card.
    if (arriving || !isPageMoving()) {
      ringRef.current?.style.setProperty('--sx', `${x}px`);
      ringRef.current?.style.setProperty('--sy', `${y}px`);
    }
    // It does not tilt in the middle of a scroll either: that is a movement of
    // the page's own making, and it costs the scroll frames.
    if (isPageMoving()) return;
    px.set(x / r.width);
    py.set(y / r.height);
  };
  const track = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    pointer.current = { x: e.clientX, y: e.clientY };
    aim();
  };
  const hover = useLit((_, lit) => {
    if (lit) return aim(true);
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
      style={{
        ...style,
        ...(tilting ? { rotateX: rx, rotateY: ry, transformPerspective: 1100 } : null),
      }}
    >
      <span className="spot-card__light" aria-hidden="true"><i ref={lightRef} /></span>
      <span ref={ringRef} className="spot-card__ring" aria-hidden="true" />
      <div className="spot-card__body">{children}</div>
    </Tag>
  );
};
