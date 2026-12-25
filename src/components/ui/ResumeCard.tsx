import React, { useRef, useState } from 'react';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { DotPhoto } from '@/components/ui/DotPhoto';
import { useSeenAtRest } from '@/lib/useFlow';
import { useLean } from '@/lib/useLean';

/**
 * The CV to take along, in its folder. The page in it is the first half of the
 * real one (public/Ayush_Raj_CV.pdf) with bars for its lines, and on the folder
 * is the photo behind the portrait of the first screen, cut out and printed in
 * dots, in ink and with the shirt in its own blue (DotPhoto.tsx): in front of a
 * red disc, and a little taller than the folder, so the head stands out over
 * its edge.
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
const HEADINGS = line(38, [15, 38.6]) + line(64.4, [15, 55.7]) + line(101.6, [15, 58.2]);
const RULES = line(41.1, [15, 195.7]) + line(67.6, [15, 195.7]) + line(104.7, [15, 195.7]);
const BOLD = [[71, 31.5], [75.6, 42.5], [80.4, 29], [85.2, 31.5], [90, 32.6], [94.7, 36.5], [108.2, 38], [113.4, 63], [145.6, 72.6]].map(([y, to]) => line(y, [15, to])).join('')
  + line(108.2, [160, 183.6]) + line(113.4, [156, 183.6]) + line(145.6, [155, 183.6]);
const TEXT = line(23.2, [15, 98]) + line(29, [15, 186]) + line(33, [15, 72.6])
  + line(44.8, [15, 194.5]) + line(49.1, [15, 187]) + line(53.4, [15, 187]) + line(57.8, [15, 49.8])
  + line(71, [34, 78]) + line(75.6, [45, 128.5]) + line(80.4, [31.5, 94.5]) + line(85.2, [34, 107.8]) + line(90, [35, 160.7]) + line(94.7, [39, 94.3])
  + [[117.8, 187], [121.9, 105], [126.5, 183.6], [130.6, 40.6], [135.2, 193], [139.4, 117.6], [150, 194.5]].map(([y, to]) => line(y, [28, to])).join('');

const POCKET = 'M16 36H146C174 36 174 0.5 202 0.5H320A15.5 15.5 0 0 1 335.5 16V180A15.5 15.5 0 0 1 320 195.5H16A15.5 15.5 0 0 1 0.5 180V51.5A15.5 15.5 0 0 1 16 36Z';

const Page: React.FC = () => (
  <svg viewBox="0 0 210 262" fill="none">
    <text x="15" y="17" className="cvf__title">AYUSH RAJ</text>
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
