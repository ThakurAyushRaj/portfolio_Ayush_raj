import React, { useId, useRef } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SubjectArt, type Subject } from '@/components/ui/SubjectArt';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { gridStagger, riseItemGpu, calm } from '@/lib/motionVariants';
import { useLit } from '@/lib/lit';
import { GraduationCap, MapPin, CheckCircle2, Check } from 'lucide-react';

/**
 * Education as paper: the degree is a sheet in a double frame with a seal
 * that is stamped on as it comes into view. The two school years beside it are
 * the same paper in small, each with the seal of its class. What was studied is
 * drawn in pen on squared paper, on all three (ui/SubjectArt.tsx). Styles:
 * "Education" in index.css. The seal is after 21st "Rubber stamp" (xevrion) and
 * the badge of "Card Stack" (MotionUI Kit).
 */

type Subjects = [name: string, art: Subject][];

const DEGREE = {
  title: 'Bachelor of Technology (B.Tech), Computer Science',
  school: 'IIMT College of Engineering',
  years: [2021, 2022, 2023, 2024, 2025],
  place: 'Greater Noida, Uttar Pradesh, India',
  courses: [
    ['Data Structures & Algorithms', 'tree'],
    ['Database Management Systems', 'database'],
    ['Operating Systems', 'schedule'],
    ['Computer Networks', 'network'],
    ['Object-Oriented Programming', 'classes'],
    ['Full Stack Web Architecture', 'layers'],
  ] as Subjects,
};

const SCHOOL: { grade: string; stage: string; board: string; year: number; place: string; subjects: Subjects }[] = [
  {
    grade: 'XII',
    stage: 'Senior Secondary, Science',
    board: 'Bihar School Examination Board (BSEB)',
    year: 2021,
    place: 'Patna, Bihar, India',
    subjects: [['Mathematics', 'curve'], ['Physics', 'atom'], ['Chemistry', 'flask'], ['Computer Applications', 'code']],
  },
  {
    grade: 'X',
    stage: 'Secondary Education',
    board: 'Central Board of Secondary Education (CBSE)',
    year: 2019,
    place: 'New Delhi, India',
    subjects: [['Science', 'sprout'], ['Mathematics', 'angle'], ['Computer Science fundamentals', 'prompt']],
  },
];

// The degree's years on one line (after 21st "Product Timeline" /
// "Milestone Timeline"): the track runs exactly between the first and last
// year's markers, the accent fills it once in view with a glowing head, and
// each marker lights as the fill passes it. Between markers sit the years of
// study; the last marker is the graduation, with a check.
const FILL_S = 1.8;
const YearTrack: React.FC<{ years: number[] }> = ({ years }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const n = years.length;
  const edge = `${50 / n}%`; // centre of the first and last column
  const at = (i: number) => ({ '--at': `${(0.2 + (FILL_S * i) / (n - 1)).toFixed(2)}s` }) as React.CSSProperties;
  return (
    <div ref={ref} className="edu-track" data-on={inView || undefined} style={{ '--edge': edge, '--fill': `${FILL_S}s` } as React.CSSProperties}>
      <span className="sr-only">{`${years[0]} to ${years[n - 1]}`}</span>
      <div className="edu-track__line" aria-hidden="true">
        <span className="edu-track__fill" />
        <span className="edu-track__head" />
      </div>
      <ol className="edu-track__years" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} aria-hidden="true">
        {years.map((y, i) => {
          const last = i === n - 1;
          return (
            <li key={y} className="edu-track__year">
              {i > 0 && <span className="edu-track__span" style={at(i - 0.5)}>Year {i}</span>}
              <span className={`edu-track__node ${last ? 'is-last' : ''}`} style={at(i)}>
                <span className="edu-track__node-fill">
                  {last && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
              </span>
              <span className={`edu-track__label ${last ? 'is-last' : ''}`}>{y}</span>
              {(i === 0 || last) && (
                <span className="edu-track__note">{i === 0 ? 'Started' : 'Graduated'}</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};

// The edge of the seal: a circle with 28 soft teeth.
const TEETH = Array.from({ length: 28 * 8 }, (_, i) => {
  const angle = (i / (28 * 8)) * Math.PI * 2;
  const r = 56 + 2.6 * Math.cos(angle * 28);
  return `${(60 + r * Math.cos(angle)).toFixed(2)} ${(60 + r * Math.sin(angle)).toFixed(2)}`;
}).join('L');

const Seal: React.FC<{ words: string; children: React.ReactNode }> = ({ words, children }) => {
  const ring = `ed-seal-${useId().replace(/:/g, '')}`;
  return (
    <div className="ed-seal" aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <path className="ed-seal__edge" d={`M${TEETH}Z`} />
        <circle className="ed-seal__ring" cx="60" cy="60" r="49" />
        <circle className="ed-seal__ring" cx="60" cy="60" r="31" />
      </svg>
      {/* The lettering turns, so it is a drawing (and a layer) of its own. */}
      <svg className="ed-seal__words" viewBox="0 0 120 120">
        <defs><path id={ring} d="M60 60m-37 0a37 37 0 1 1 74 0a37 37 0 1 1 -74 0" /></defs>
        <text><textPath href={`#${ring}`} textLength="230">{words}</textPath></text>
      </svg>
      <span className="ed-seal__mark">{children}</span>
    </div>
  );
};

const Corners: React.FC = () => <span className="ed-corners" aria-hidden="true"><i /><i /><i /><i /></span>;

const Foot: React.FC<{ place: string }> = ({ place }) => (
  <p className="ed-foot">
    <span><MapPin aria-hidden="true" />{place}</span>
    <span><CheckCircle2 aria-hidden="true" />Completed &amp; Verified</span>
  </p>
);

export const Education: React.FC = () => {
  const reduce = useReducedMotion();
  const rise = reduce ? calm(riseItemGpu) : riseItemGpu;
  const lift = useLit();
  return (
    <section id="education" className="py-12 md:py-16 border-t border-fam-line relative">
      <div className="space-y-8 md:space-y-10">
        {/* Section Header */}
        <SectionHeader index="04" label="B.Tech, Computer Science" icon={<GraduationCap />} lead="Where I" accent="Studied" ask="What did Ayush study?">
          My engineering degree, and the school years before it.
        </SectionHeader>

        <motion.div className="ed" variants={gridStagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }}>
          {/* The degree */}
          <motion.article className="ed-degree" data-stop variants={rise} {...lift}>
            <Corners />
            <span className="spot-numeral" aria-hidden="true">{DEGREE.years[DEGREE.years.length - 1]}</span>
            <div className="ed-head">
              <p className="ed-kicker"><b>Degree</b>{`${DEGREE.years[0]} – ${DEGREE.years[DEGREE.years.length - 1]}`}</p>
              <Seal words="B.TECH · COMPUTER SCIENCE · 2021–2025 · "><GraduationCap /></Seal>
              <h3>{DEGREE.title}</h3>
              <p className="ed-school">{DEGREE.school}</p>
            </div>

            <div>
              <h4 className="ed-label">Coursework</h4>
              <ol className="ed-desk ed-desk--degree">
                {DEGREE.courses.map(([name, art], i) => (
                  <li key={name}><b aria-hidden="true">{String(i + 1).padStart(2, '0')}</b><SubjectArt of={art} /><span>{name}</span></li>
                ))}
              </ol>
            </div>

            <YearTrack years={DEGREE.years} />
            <Foot place={DEGREE.place} />
          </motion.article>

          {/* School */}
          <div className="ed-cards">
            {SCHOOL.map((school) => (
              <motion.article key={school.grade} className="ed-card" variants={rise} {...lift}>
                <Corners />
                <div className="ed-card__head">
                  <h3 className="ed-kicker"><b>Class {school.grade}</b></h3>
                  <p className="ed-card__stage">{school.stage}</p>
                  <p className="ed-school">{school.board}</p>
                </div>
                <Seal words={`COMPLETED · VERIFIED · ${school.year} · `}><b>{school.grade}</b></Seal>
                <ul className="ed-desk" style={{ '--n': school.subjects.length } as React.CSSProperties}>
                  {school.subjects.map(([name, art]) => <li key={name}><SubjectArt of={art} />{name}</li>)}
                </ul>
                <p className="ed-card__place"><MapPin aria-hidden="true" />{school.place}<span className="sr-only">. Completed and verified</span></p>
                <p className="spot-numeral">{school.year}</p>
              </motion.article>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};
