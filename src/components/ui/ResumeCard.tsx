import React, { useRef, useState } from 'react';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { DotPhoto } from '@/components/ui/DotPhoto';
import { useSeenAtRest } from '@/lib/useFlow';
import { useLean } from '@/lib/useLean';

/**
 * The CV to take along, in its folder. The page in it is the first half of the
 * real one (public/Ayush_Raj_CV.pdf) with bars for its lines, and on the folder
 * is the portrait of the first screen, in the same dust and the same colours
 * (DotPhoto.tsx): in front of a red disc, and a little taller than the folder,
 * so the head stands out over its edge.
 *
 * Under the pointer the folder leans over and opens: the page comes up, and the
 * part about experience, the section this stands in, is marked on it. Whoever
 * downloads it sees that page fly off to where browsers show their downloads,
 * and the next one comes up from inside.
 *
 * After 21st "Frosted Folder Lookbook" (kedhareswer) and "Memo Folder"
 * (emiralbayrak038) for a folder that gives its pages away.
 */

/** The page, in millimetres: what stands where in the PDF. */
const line = (y: number, ...runs: [from: number, to: number][]) => runs.map(([from, to]) => `M${from} ${y}H${to}`).join('');
const lines = (from: number, rows: [y: number, to: number][]) => rows.map(([y, to]) => line(y, [from, to])).join('');
const HEADINGS = lines(13, [[32.4, 30.5], [52.5, 41.7], [80.8, 57.6], [104.9, 28.5]]);
const RULES = lines(13, [[34.8, 197.1], [54.6, 197.1], [83.2, 197.1], [107.3, 197.1]]);
/** Telephone and mail, and on the right the portfolio, LinkedIn and GitHub. */
const LINKS = line(25.9, [47, 73], [76.6, 113.6], [153.6, 166.8], [170.5, 183.2], [186.4, 197.1]);
/** Each skill, the job and each project begin with their name, set in bold; so does what a project is built with. */
const NAMED: [y: number, bold: number, to: number][] = [
  [58, 29.1, 75.8], [62, 41.6, 123.8], [66.2, 45.2, 180.9], [70.4, 29.1, 179.1], [74.8, 43, 193.1], [86.4, 61.1, 100.3],
  [110.4, 38.6, 170.5], [143.7, 20.5, 95.4], [148.8, 50.9, 195.2], [174, 20.5, 92.2], [179, 38.9, 181.8], [187.4, 20.5, 118.8],
  [192.6, 46.8, 192.2], [205, 20.5, 63.1], [210.3, 44.3, 170.2], [226.8, 20.5, 134.9], [231.9, 77.5, 191.7], [240.2, 20.5, 59.8],
  [245.5, 43.9, 185.4], [253.7, 20.5, 89.3], [259, 53.2, 194.9],
];
const POINTS: [y: number, to: number][] = [
  [90.6, 194.3], [94.6, 155.7], [98.8, 92.3], [114.7, 187.7], [122.9, 180.9], [127.2, 195.1], [135.6, 195.2], [139.6, 188.4],
  [153.1, 178.4], [157.4, 196.9], [165.4, 192.3], [169.8, 189.7], [214.3, 192.2], [218.5, 188.7], [222.8, 189.6],
];
const BOLD = NAMED.map(([y, bold]) => line(y, [13, bold])).join('') + line(86.4, [169.7, 197.1]);
const TEXT = line(20.2, [13.3, 46.1], [48.7, 49.3], [51.9, 57.9]) + line(25.9, [13.1, 44])
  + NAMED.map(([y, bold, to]) => line(y, [bold + 1.6, to])).join('')
  + lines(13.1, [[38, 194.5], [42.2, 196.9], [46.4, 94], [183.3, 182.9], [196.8, 194.9], [201, 82.2], [236.2, 153.7], [249.8, 135.5]])
  + POINTS.map(([y, to]) => line(y, [13.2, 14.3], [17.4, to])).join('') + lines(17.4, [[119, 60.5], [131.4, 73.5], [161.6, 58.3]]);

const POCKET = 'M16 36H146C174 36 174 0.5 202 0.5H320A15.5 15.5 0 0 1 335.5 16V180A15.5 15.5 0 0 1 320 195.5H16A15.5 15.5 0 0 1 0.5 180V51.5A15.5 15.5 0 0 1 16 36Z';

const Page: React.FC = () => (
  <svg viewBox="0 0 210 262" fill="none">
    <text x="13" y="15.4" className="cvf__title">AYUSH RAJ</text>
    <path className="cvf__links" d={LINKS} />
    <path className="cvf__text" d={TEXT} />
    <path className="cvf__bold" d={BOLD} />
    <path className="cvf__heads" d={HEADINGS} />
    <path className="cvf__rules" d={RULES} />
  </svg>
);

export const ResumeCard: React.FC = () => {
  const scene = useRef<HTMLDivElement>(null);
  const lean = useLean(scene);
  const seen = useSeenAtRest(scene, 0.7);
  const [taken, setTaken] = useState(0);
  return (
    <div ref={scene} className="cvf" data-seen={seen || undefined} {...lean}>
      <span className="cvf__shadow" data-lean="1" aria-hidden="true" />
      <div className="cvf__lean" data-lean="0">
        <div className="cvf__back" aria-hidden="true">
          <svg viewBox="0 0 336 264"><path d="M16 44H184C202 44 202 20 220 20H320A16 16 0 0 1 336 36V248A16 16 0 0 1 320 264H16A16 16 0 0 1 0 248V60A16 16 0 0 1 16 44Z" /></svg>
          <span>Ayush_Raj_CV.pdf</span>
        </div>
        <div className="cvf__inside" aria-hidden="true">
          <div key={taken} className="cvf__page" data-lean="1" data-next={taken > 0 || undefined}><i className="cvf__mark" /><Page /></div>
          {taken > 0 && <div key={`off-${taken}`} className="cvf__page cvf__page--off" data-lean="1"><Page /></div>}
        </div>
        <div className="cvf__front">
          <svg className="cvf__pocket" viewBox="0 0 336 196" aria-hidden="true">
            <defs>
              <linearGradient id="cvf-stock" x1="0" y1="0" x2="1" y2="1"><stop offset="0.3" /><stop offset="0.72" /><stop offset="1" /></linearGradient>
              <clipPath id="cvf-pocket"><path d={POCKET} /></clipPath>
            </defs>
            <path d={POCKET} />
            <g className="cvf__disc" clipPath="url(#cvf-pocket)">
              {[62, 71, 80, 89, 98].map((r) => <circle key={r} cx="271" cy="62" r={r} />)}
            </g>
          </svg>
          <span className="cvf__face" aria-hidden="true"><DotPhoto card={scene} seen={seen} /></span>
          <p className="cvf__name">Ayush <em>Raj</em></p>
          <p className="cvf__role">Software Development Engineer</p>
          <CreepyButton
            href="/Ayush_Raj_CV.pdf"
            download="Ayush_Raj_CV.pdf"
            data-tip="Download Ayush Raj's Resume / CV"
            className="text-[0.85rem] font-bold"
            coverClassName="px-4 py-2.5"
            onClick={() => setTaken((n) => n + 1)}
          >
            <span>Download CV</span>
            <svg viewBox="0 0 100 100" className="w-5 h-5 fill-current" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M22.1,77.9a4,4,0,0,1,4-4H73.9a4,4,0,0,1,0,8H26.1A4,4,0,0,1,22.1,77.9ZM35.2,47.2a4,4,0,0,1,5.7,0L46,52.3V22.1a4,4,0,1,1,8,0V52.3l5.1-5.1a4,4,0,0,1,5.7,0,4,4,0,0,1,0,5.6l-12,12a3.9,3.9,0,0,1-5.6,0l-12-12A4,4,0,0,1,35.2,47.2Z"
              />
            </svg>
          </CreepyButton>
        </div>
      </div>
    </div>
  );
};
