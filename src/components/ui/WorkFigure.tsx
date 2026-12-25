import React from 'react';

/**
 * Small line drawings beside each piece of work in Experience: what it was, in
 * a glance. They draw themselves once when their row comes on screen ([data-in]
 * on the list) and act once more under the pointer ([data-lit] on the item).
 * All of them share one box of 104 x 64 and four classes ("Work figures" in
 * index.css): is-line and is-tone are strokes, is-soft and is-full are fills.
 */

const nth = (i: number) => ({ '--k': i }) as React.CSSProperties;
const times = (n: number) => Array.from({ length: n }, (_, i) => i);

const BARS = [0.3, 0.55, 0.4, 0.85, 0.6, 1, 0.5, 0.9, 0.65, 0.35, 0.7, 0.45, 0.25];
// The days of a month: three out of eighteen are off.
const OFF = [4, 9, 16];

const FIGURES = {
  /** A list of records, and a patient's pulse. */
  records: (
    <>
      <rect className="is-line" x="3" y="8" width="42" height="48" rx="7" />
      {[24, 30, 18].map((w, i) => <rect key={w} className={i ? 'wf-pop is-soft' : 'wf-pop is-full'} style={nth(i)} x="10" y={18 + i * 11} width={w} height="5" rx="2.5" />)}
      <path className="wf-draw is-tone" pathLength={1} d="M45 34H57l6-15 9 31 8-23 5 7h16" />
    </>
  ),
  /** Attendance: a day after another is ticked off. */
  days: times(18).map((i) => (
    <rect key={i} className={OFF.includes(i) ? 'wf-pop is-soft' : 'wf-pop is-full'} style={nth(i * 0.6)} x={6 + (i % 6) * 16} y={9 + Math.floor(i / 6) * 17} width="11" height="12" rx="3.2" />
  )),
  /** A voice. */
  voice: BARS.map((h, i) => <path key={i} className="wf-beat is-tone" style={nth(i)} d={`M${7 + i * 7.5} ${32 - h * 24}V${32 + h * 24}`} strokeWidth={3.6} />),
  /** A call, and the message that follows it. */
  call: (
    <>
      <path className="is-line" d="M37 43.5v5a3.4 3.4 0 0 1-3.7 3.4 33.6 33.6 0 0 1-14.6-5.2 33.1 33.1 0 0 1-10.2-10.2A33.6 33.6 0 0 1 3.3 21.8 3.4 3.4 0 0 1 6.7 18h5.1a3.4 3.4 0 0 1 3.4 2.9c.2 1.6.6 3.2 1.2 4.8a3.4 3.4 0 0 1-.8 3.6l-2.2 2.1a27.2 27.2 0 0 0 10.2 10.2l2.2-2.1a3.4 3.4 0 0 1 3.6-.8c1.5.6 3.1 1 4.8 1.2A3.4 3.4 0 0 1 37 43.5Z" />
      <path className="wf-ring is-tone" style={nth(0)} d="M25 25a9 9 0 0 1 6.5 6.5" />
      <path className="wf-ring is-tone" style={nth(1)} d="M25 16.5a17.5 17.5 0 0 1 15 15" />
      <path className="is-line" d="M61 8h32a7 7 0 0 1 7 7v16a7 7 0 0 1-7 7H72l-9 8v-8h-2a7 7 0 0 1-7-7V15a7 7 0 0 1 7-7Z" />
      {times(3).map((i) => <circle key={i} className="wf-pop is-full" style={nth(i * 2)} cx={67 + i * 10} cy="23" r="3" />)}
    </>
  ),
  /** Work on a branch, reviewed and merged. */
  team: (
    <>
      <path className="is-line" d="M4 46h96" />
      <path className="wf-draw is-tone" pathLength={1} d="M16 46c14 0 12-28 26-28h20c14 0 12 28 26 28" />
      {[[16, 46], [52, 18], [88, 46]].map(([x, y], i) => <circle key={x} className={i === 1 ? 'wf-pop is-full' : 'wf-pop is-node'} style={nth(i * 3)} cx={x} cy={y} r="5.5" />)}
    </>
  ),
  /** A component, and the endpoint it talks to. */
  parts: (
    <>
      <rect className="is-line" x="4" y="9" width="40" height="46" rx="7" />
      <rect className="is-soft" x="12" y="18" width="24" height="10" rx="5" />
      <circle className="wf-slide is-full" cx="31" cy="23" r="5" />
      <rect className="is-soft" x="12" y="36" width="24" height="10" rx="4" />
      <path className="is-line" strokeDasharray="1 6" d="M50 32h12" />
      <path className="wf-draw is-tone" pathLength={1} d="M78 12c-6 0-7 4-7 9s-1 11-7 11c6 0 7 6 7 11s1 9 7 9" />
      <path className="wf-draw is-tone" pathLength={1} d="M89 12c6 0 7 4 7 9s1 11 6 11c-5 0-6 6-6 11s-1 9-7 9" />
    </>
  ),
  /** A step up. */
  steps: (
    <>
      <path className="is-line" d="M4 56h96" />
      <path className="wf-draw is-tone" pathLength={1} d="M4 56h18V42h22V28h22V14h26" />
      <path className="wf-pop is-tone" style={nth(5)} d="m86 7 8 7-8 7" />
    </>
  ),
};

export type WorkFigureKind = keyof typeof FIGURES;

export const WorkFigure: React.FC<{ kind: WorkFigureKind }> = ({ kind }) => (
  <svg className="wf" viewBox="0 0 104 64" aria-hidden="true">{FIGURES[kind]}</svg>
);
