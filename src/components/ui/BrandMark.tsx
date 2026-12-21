import React, { useId } from 'react';

// The AR monogram, drawn as strokes so it takes the palette and can draw
// itself in. The A is an open chevron whose right foot is also the foot of
// the R's stem; the A's crossbar and the whole R are the accent.
// viewBox 60x48 (the old PNG's proportions, which the splash flight uses).
// public/ar-mark.svg is the same drawing as a file (favicon, splash glint).
//
// `anchor` marks the navbar's copy as the place the splash logo lands on
// (SplashScreen looks up [data-brand-logo]); only one element may carry it.

interface ARMarkProps {
  className?: string;
  /** Skip the draw-in (the splash's flying copy). */
  still?: boolean;
}

const d = (n: number) => ({ '--d': n }) as React.CSSProperties;

export const ARMark: React.FC<ARMarkProps> = ({ className = '', still = false }) => {
  const id = `ar-r-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 60 48"
      className={`ar-mark ${still ? 'is-still' : ''} ${className}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="14" y1="6" x2="54" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0" className="ar-mark__stop-hi" />
          <stop offset="1" className="ar-mark__stop" />
        </linearGradient>
      </defs>
      <g className="ar-mark__a">
        <path d="M8 42 L21 6" pathLength={1} style={d(0)} />
        <path d="M21 6 L34 42" pathLength={1} style={d(1)} />
      </g>
      <g className="ar-mark__r" stroke={`url(#${id})`}>
        <path d="M14.5 29 H26" pathLength={1} style={d(2)} />
        <path d="M34 42 V6" pathLength={1} style={d(3)} />
        <path d="M34 6 H42.5 A8.5 8.5 0 0 1 42.5 23 H34" pathLength={1} style={d(4)} />
        <path d="M40 23 L52 42" pathLength={1} style={d(5)} />
      </g>
    </svg>
  );
};

interface BrandMarkProps {
  className?: string;
  anchor?: boolean;
  label?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = '', anchor = false, label }) => (
  <span
    className={`brand-mark ${className}`}
    {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    {...(anchor ? { 'data-brand-logo': '' } : {})}
  >
    <ARMark />
  </span>
);

// The tile the mark sits in (after 21st "Stroke Interlock Logo"): a
// hairline frame draws itself in, and an accent stroke keeps circling it;
// on hover the stroke speeds up and the tile tilts (index.css, .brand-tile).
export const BrandTile: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="brand-tile">
    <svg className="brand-tile__frame" viewBox="0 0 52 52" aria-hidden="true" preserveAspectRatio="none">
      <rect className="brand-tile__base" x="1" y="1" width="50" height="50" rx="14" pathLength={100} />
      <rect className="brand-tile__run" x="1" y="1" width="50" height="50" rx="14" pathLength={100} />
    </svg>
    {children}
  </span>
);

export default BrandMark;
