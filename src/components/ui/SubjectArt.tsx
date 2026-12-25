import React from 'react';

/**
 * A subject as a small drawing in pen, on squared paper: at school a point that
 * rides a curve, an atom, a flask that bubbles; for the degree a search down a
 * tree, records on their way into a database, processes that take turns, packets
 * in a network, what classes inherit, a request through the stack. What moves is always a piece of its own, over the still part of the drawing, so
 * the browser only has to move it ("Education" in index.css).
 *
 * Every drawing is 64 x 48 units; --u is one of them.
 */
export type Subject =
  | 'curve' | 'atom' | 'flask' | 'code' | 'sprout' | 'angle' | 'prompt'
  | 'tree' | 'database' | 'schedule' | 'network' | 'classes' | 'layers';

const Pen: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
  <svg className={className} viewBox="0 0 64 48">{children}</svg>
);

// Four periods, each 26 units long.
const SINE = `M0 24${Array.from({ length: 8 }, (_, i) => `Q${i * 13 + 6.5} ${i % 2 ? 48 : 0} ${(i + 1) * 13} 24`).join('')}`;

/** The turns that three processes get: row, from, to. */
const TURNS = [[0, 9, 20], [1, 20, 29], [2, 29, 38], [0, 38, 47], [1, 47, 56]];
const turns = TURNS.map(([row, from, to]) => `M${from + 1.5} ${10 + row * 12}H${to - 1.5}v7H${from + 1.5}Z`).join('');

/** Something small that moves: where it starts, how large it is, and which one of its kind. */
const at = (x: number, y: number, w: number, i = 0) => ({ '--x': x, '--y': y, '--w': w, '--i': i }) as React.CSSProperties;

const ART: Record<Subject, React.ReactNode> = {
  // Mathematics
  curve: (
    <>
      <Pen><path className="sa-thin" d="M32 4v40" /><path d="M6 24h53M8 42V5M5.500 8 8 4.500 10.500 8M56 21.500l3.500 2.500-3.500 2.500" /></Pen>
      <span className="sa-window"><svg className="sa-wave" viewBox="0 0 104 48"><path d={SINE} /></svg></span>
      <i className="sa-dot sa-rider" />
    </>
  ),
  // Physics
  atom: (
    <>
      <Pen>
        {[0, 60, 120].map((turn) => <ellipse key={turn} className="sa-soft" cx="32" cy="24" rx="23" ry="8.6" transform={`rotate(${turn} 32 24)`} />)}
        <circle className="sa-red" cx="32" cy="24" r="4" />
      </Pen>
      {[0, 60, 120].map((turn, i) => (
        <span key={turn} className="sa-orbit" style={{ '--r': `${turn}deg`, '--i': i } as React.CSSProperties}><span><i className="sa-dot" /></span></span>
      ))}
    </>
  ),
  // Chemistry
  flask: (
    <>
      <Pen>
        <path className="sa-fill" d="M22.200 29h19.600l5.700 10.200A3.200 3.200 0 0 1 44.700 44H19.300a3.200 3.200 0 0 1-2.800-4.800z" />
        <path d="M26 5h12M28 5v13.500L16.500 39.200A3.200 3.200 0 0 0 19.300 44h25.400a3.200 3.200 0 0 0 2.800-4.800L36 18.500V5" /><path className="sa-red-line" d="M22.200 29h19.600" />
      </Pen>
      {[0, 1, 2].map((i) => <i key={i} className="sa-bubble" style={{ '--i': i } as React.CSSProperties} />)}
    </>
  ),
  // Computer Applications
  code: (
    <>
      <Pen><rect x="8" y="6" width="48" height="36" rx="4" /><path d="M8 15h48" /><path className="sa-dots" d="M13 10.600h.01M17 10.600h.01M21 10.600h.01" /></Pen>
      {[[14, 21, 16], [14, 28, 30], [20, 35, 20]].map(([x, y, w], i) => (
        <i key={i} className="sa-line" style={{ '--x': x, '--y': y, '--w': w, '--i': i } as React.CSSProperties} />
      ))}
    </>
  ),
  // Science
  sprout: (
    <>
      <Pen>
        <path className="sa-fill" d="M23 31h18v4a9 9 0 0 1-18 0z" /><path d="M23 18v17a9 9 0 0 0 18 0V18M20 18h24M23 31h18" /><path className="sa-red-line" d="M32 31V13" />
      </Pen>
      <Pen className="sa-leaf"><path className="sa-red" d="M32 14C32 8 26 4 18.500 5 19 12 25 16 32 14Z" /></Pen>
      <Pen className="sa-leaf sa-leaf--b"><path className="sa-red" d="M32 19c0-6 5-10 13-9.500C45 16 39.500 20.500 32 19Z" /></Pen>
    </>
  ),
  // Mathematics
  angle: (
    <>
      <Pen><circle cx="32" cy="24" r="18" /><path className="sa-soft" d="M32 24h18M14 24h18M32 6v36" /><circle className="sa-ink" cx="32" cy="24" r="1.600" /></Pen>
      <span className="sa-hand"><i className="sa-dot" /></span>
    </>
  ),
  // Computer Science fundamentals
  prompt: (
    <>
      <Pen><rect x="11" y="5" width="42" height="28" rx="3.500" /><path d="M32 33v8M22 42.500h20" /><path className="sa-red-line" d="m18 13 6 6-6 6" /></Pen>
      <i className="sa-caret" />
    </>
  ),
  // Data Structures & Algorithms
  tree: (
    <>
      <Pen>
        <path className="sa-soft" d="M29 10 20.500 18.500M35 10l8.500 8.500M16 24.500l-4.500 9M20 24.500l4.500 9M44 24.500l-4.500 9M48 24.500l4.500 9" />
        {[[32, 7.5], [18, 21], [46, 21], [10, 37], [26, 37], [38, 37], [54, 37]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" />)}
      </Pen>
      <i className="sa-dot sa-seek" />
    </>
  ),
  // Database Management Systems
  database: (
    <>
      <Pen>
        <path className="sa-fill" d="M22 9.500v29c0 3 5.800 5 13 5s13-2 13-5v-29c0 3-5.800 5-13 5s-13-2-13-5Z" />
        <ellipse cx="35" cy="9.500" rx="13" ry="5" /><path d="M22 9.500v29c0 3 5.800 5 13 5s13-2 13-5v-29M22 19.200c0 3 5.800 5 13 5s13-2 13-5M22 28.900c0 3 5.800 5 13 5s13-2 13-5" />
      </Pen>
      {[17.5, 27, 36.5].map((y, i) => <i key={y} className="sa-row" style={at(2, y, 12, i)} />)}
    </>
  ),
  // Operating Systems
  schedule: (
    <>
      <Pen><path className="sa-soft" d={turns} /><path d="M6 5v38h53" /></Pen>
      <span className="sa-window sa-done"><span><Pen><path className="sa-red" d={turns} /></Pen></span></span>
      <i className="sa-now" />
    </>
  ),
  // Computer Networks
  network: (
    <>
      <Pen>
        <path className="sa-soft" d="M12.500 11.500 27 21M12.500 36.500 27 27M51.500 11.500 37 21M51.500 36.500 37 27M9 14v20M55 14v20" />
        <rect x="26" y="18" width="12" height="12" rx="2.500" />
        {[[9, 9.5], [9, 38.5], [55, 9.5], [55, 38.5]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="4.300" />)}
      </Pen>
      <i className="sa-dot sa-packet" /><i className="sa-dot sa-packet sa-packet--b" />
    </>
  ),
  // Object-Oriented Programming
  classes: (
    <>
      <Pen>
        <path className="sa-soft" d="M32 23.500v4M15 31v-3.500h34V31" /><path d="M29 23.500h6L32 19z" />
        <rect x="20" y="3" width="24" height="16" rx="2" /><path d="M20 8.500h24" />
        <rect x="4" y="31" width="22" height="14" rx="2" /><rect x="38" y="31" width="22" height="14" rx="2" /><path d="M4 36h22M38 36h22" />
      </Pen>
      <i className="sa-trait" style={at(25, 12.4, 14)} />
      <i className="sa-trait sa-trait--heir" style={at(25, 12.4, 14)} /><i className="sa-trait sa-trait--heir sa-trait--b" style={at(25, 12.4, 14)} />
    </>
  ),
  // Full Stack Web Architecture
  layers: (
    <>
      {[2, 1, 0].map((i) => (
        <Pen key={i} className={`sa-layer sa-layer--${i}`}>
          <path className="sa-paper" d={`M32 ${4 + i * 12}l21 8-21 8-21-8Z`} /><path className={i === 1 ? 'sa-red-line' : undefined} d={`M32 ${4 + i * 12}l21 8-21 8-21-8Z`} />
        </Pen>
      ))}
      <i className="sa-dot sa-request" />
    </>
  ),
};

export const SubjectArt: React.FC<{ of: Subject }> = ({ of }) => <span className="sa" aria-hidden="true">{ART[of]}</span>;
