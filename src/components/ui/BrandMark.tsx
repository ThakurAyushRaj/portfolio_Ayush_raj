import React, { useId } from 'react';

// The AR monogram, set in the site's display face so it reads as the
// wordmark's initials ("Ayush *Raj*"): an upright A in the text colour and
// an italic R in an accent gradient tucked into it, with an accent full stop.
// The letters write themselves as outlines, then fill; hovering the brand
// writes them again. viewBox 60x48 (the old PNG's proportions, which the
// splash flight uses). public/ar-mark.svg is the same mark as a file.
//
// `anchor` marks the navbar's copy as the place the splash logo lands on
// (SplashScreen looks up [data-brand-logo]); only one element may carry it.

interface ARMarkProps {
  className?: string;
  /** Skip the draw-in (the splash's flying copy). */
  still?: boolean;
}

export const ARMark: React.FC<ARMarkProps> = ({ className = '', still = false }) => {
  const id = `ar-r-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 60 48" className={`ar-mark ${still ? 'is-still' : ''} ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="24" y1="6" x2="52" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0" className="ar-mark__stop-hi" />
          <stop offset="1" className="ar-mark__stop" />
        </linearGradient>
      </defs>
      <text x="3" y="40.5" className="ar-mark__a">A</text>
      <text x="24.5" y="40.5" className="ar-mark__r" fill={`url(#${id})`} stroke={`url(#${id})`}>R</text>
      <circle cx="57.5" cy="38.6" r="2.5" className="ar-mark__dot" />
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

// The tile the mark sits in: a hairline frame draws itself in, then four
// accent corner brackets close in on the mark like a viewfinder. On hover
// the brackets open outward and the tile tilts (index.css, .brand-tile).
const CORNERS = [
  ['tl', 'M1 13V9a8 8 0 0 1 8-8h4'],
  ['tr', 'M39 1h4a8 8 0 0 1 8 8v4'],
  ['br', 'M51 39v4a8 8 0 0 1-8 8h-4'],
  ['bl', 'M13 51H9a8 8 0 0 1-8-8v-4'],
] as const;

export const BrandTile: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="brand-tile">
    <svg className="brand-tile__frame" viewBox="0 0 52 52" aria-hidden="true" preserveAspectRatio="none">
      <rect className="brand-tile__base" x="1" y="1" width="50" height="50" rx="9" pathLength={100} />
      {CORNERS.map(([k, d]) => (
        <path key={k} className={`brand-tile__corner is-${k}`} d={d} pathLength={1} />
      ))}
    </svg>
    {children}
  </span>
);

export default BrandMark;
