import React, { forwardRef } from 'react';

// Shared geometry for the brass dial: the splash screen draws it large, and the
// scroll dial draws the same bezel small, so one can hand over to the other.
export const DIAL_CENTER = 120;
export const DIAL_RING_R = 96;
export const DIAL_RING_C = 2 * Math.PI * DIAL_RING_R;
export const DIAL_TICKS = 60;
// The broken line outside the bezel: five dashes of 120 and gaps of 40.
export const DIAL_ORBIT_R = 124;
export const DIAL_ORBIT = 800;

const TICK_LINES = Array.from({ length: DIAL_TICKS }, (_, i) => {
  const major = i % 5 === 0;
  const angle = (i / DIAL_TICKS) * Math.PI * 2;
  const inner = major ? 101 : 105;
  const outer = 112;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return {
    major,
    x1: DIAL_CENTER + inner * sin,
    y1: DIAL_CENTER - inner * cos,
    x2: DIAL_CENTER + outer * sin,
    y2: DIAL_CENTER - outer * cos,
  };
});

interface BezelTicksProps {
  className: string;
}

/** The 60 bezel ticks; every fifth is a longer major tick. */
export const BezelTicks = forwardRef<SVGGElement, BezelTicksProps>(({ className }, ref) => (
  <g ref={ref}>
    {TICK_LINES.map((line, i) => (
      <line
        key={i}
        className={line.major ? `${className} dial-tick--major` : className}
        x1={line.x1}
        y1={line.y1}
        x2={line.x2}
        y2={line.y2}
        style={{ '--i': i } as React.CSSProperties}
      />
    ))}
  </g>
));
BezelTicks.displayName = 'BezelTicks';
