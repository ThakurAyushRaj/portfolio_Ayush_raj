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
const HEADINGS = line(34.7, [14.2, 31.7]) + line(57.1, [14.2, 45.2]) + line(92.7, [14.2, 59.8]) + line(123.7, [14.2, 29.9]);
const RULES = [37.7, 60, 95.4, 126.5].map((y) => line(y, [14.2, 197])).join('');
/** Each skill and project begins with its name, set in bold. */
const NAMED: [y: number, bold: number, to: number][] = [
  [63.2, 30.1, 76.7], [67.8, 41.8, 124.9], [72.1, 46.3, 181.7], [76.5, 29.9, 113.7], [81, 32.4, 187], [85.4, 33.1, 91.1],
  [98.8, 50.4, 101.4], [129.9, 41.8, 192.4], [145, 45.4, 196.5], [164.1, 39.3, 180.6], [179, 51.6, 196.5], [193.6, 48.8, 193],
  [208.4, 79, 192.4], [223.2, 46.3, 193.8], [237.9, 53, 193], [252.7, 44.7, 171.9],
];
const BOLD = NAMED.map(([y, bold]) => line(y, [14.2, bold])).join('') + line(98.8, [132.2, 159.8]);
const TEXT = line(21.7, [14.2, 94.5]) + line(27.9, [14.2, 196.8]) + line(98.8, [161.5, 197])
  + NAMED.map(([y, bold, to]) => line(y, [bold + 1.6, to])).join('')
  + [[41.3, 186], [45.7, 191.7], [49.8, 143.4], [134.2, 161], [138.8, 96.6], [149.3, 195], [153.6, 73.7], [158.2, 110.5], [168.5, 139.2], [172.8, 96.6], [183.3, 180], [187.9, 93.4], [197.9, 172], [202.5, 64.4], [212.7, 154.5], [217, 61], [227.6, 121.4], [231.9, 90.4], [242.2, 66.2], [246.8, 87.7], [257, 79.9]].map(([y, to]) => line(y, [14.2, to])).join('')
  + [[103.4, 160.9], [108, 169.1], [112.3, 180.3], [116.6, 93.6]].map(([y, to]) => line(y, [18.5, to])).join('');

const POCKET = 'M16 36H146C174 36 174 0.5 202 0.5H320A15.5 15.5 0 0 1 335.5 16V180A15.5 15.5 0 0 1 320 195.5H16A15.5 15.5 0 0 1 0.5 180V51.5A15.5 15.5 0 0 1 16 36Z';

const Page: React.FC = () => (
  <svg viewBox="0 0 210 262" fill="none">
    <text x="14.2" y="16.6" className="cvf__title">AYUSH RAJ</text>
    <rect x="149" y="9.6" width="48" height="13.4" rx="1.4" className="cvf__link" />
    <path className="cvf__on-link" d={line(14, [155, 191]) + line(18.7, [153.6, 192.5])} />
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
