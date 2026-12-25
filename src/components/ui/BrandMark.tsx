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
  /** Skip the draw-in. */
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

// The four brackets of the tile, closing in on the mark like a viewfinder.
const CORNERS = [
  ['tl', 'M1 13V9a8 8 0 0 1 8-8h4'],
  ['tr', 'M39 1h4a8 8 0 0 1 8 8v4'],
  ['br', 'M51 39v4a8 8 0 0 1-8 8h-4'],
  ['bl', 'M13 51H9a8 8 0 0 1-8-8v-4'],
] as const;

interface BrandTileProps {
  /** Side of the tile, or --bt from around it; the header's size when neither is given. */
  size?: string;
  /** Drawn at once, for the small copies in the chats. */
  still?: boolean;
  anchor?: boolean;
  label?: string;
  className?: string;
}

/**
 * The logo, the same wherever it stands: header, loading screen, assistant,
 * contact and footer. A hairline frame draws itself, then four accent brackets
 * close in on the mark. In a .brand link, hovering opens them again and tilts
 * the tile (index.css, .brand-tile).
 */
export const BrandTile: React.FC<BrandTileProps> = ({ size, still = false, anchor = false, label, className = '' }) => (
  <span
    className={`brand-tile ${still ? 'is-still' : ''} ${className}`}
    style={size ? ({ '--bt': size } as React.CSSProperties) : undefined}
    {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    {...(anchor ? { 'data-brand-logo': '' } : {})}
  >
    <svg className="brand-tile__frame" viewBox="0 0 52 52" aria-hidden="true">
      <rect className="brand-tile__base" x="1" y="1" width="50" height="50" rx="9" pathLength={100} />
      {CORNERS.map(([k, d]) => (
        <path key={k} className={`brand-tile__corner is-${k}`} d={d} pathLength={1} />
      ))}
    </svg>
    <ARMark still={still} />
  </span>
);
