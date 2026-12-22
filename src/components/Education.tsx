import React, { useRef } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { riseItem } from '@/lib/motionVariants';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { GraduationCap, MapPin, CheckCircle2, Check } from 'lucide-react';

interface EducationItem {
  degree: string;
  institution: string;
  period: string;
  location: string;
  details?: string;
  highlight?: boolean;
  score?: string;
}

// The degree's years on one line (after 21st "Product Timeline" /
// "Milestone Timeline"): the track runs exactly between the first and last
// year's markers, the accent fills it once in view with a glowing head, and
// each marker lights as the fill passes it. Between markers sit the years of
// study; the last marker is the graduation, with a check.
const FILL_S = 1.8;
const YearTrack: React.FC<{ years: number[] }> = ({ years }) => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const n = years.length;
  const edge = `${50 / n}%`; // centre of the first and last column
  const at = (i: number) => (reduce ? 0 : 0.2 + (FILL_S * i) / (n - 1));
  return (
    <div ref={ref} className="edu-track" style={{ '--edge': edge } as React.CSSProperties}>
      <span className="sr-only">{`${years[0]} to ${years[n - 1]}`}</span>
      <div className="edu-track__line" aria-hidden="true">
        <motion.span
          className="edu-track__fill"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: inView ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : FILL_S, ease: [0.45, 0, 0.25, 1], delay: reduce ? 0 : 0.2 }}
        />
        {!reduce && (
          <motion.span
            className="edu-track__head"
            initial={{ left: '0%', opacity: 0 }}
            animate={inView ? { left: '100%', opacity: [0, 1, 1, 0] } : {}}
            transition={{ duration: FILL_S, ease: [0.45, 0, 0.25, 1], delay: 0.2, opacity: { duration: FILL_S + 0.3, times: [0, 0.1, 0.85, 1], delay: 0.2 } }}
          />
        )}
      </div>
      <ol className="edu-track__years" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} aria-hidden="true">
        {years.map((y, i) => {
          const last = i === n - 1;
          return (
            <li key={y} className="edu-track__year">
              {i > 0 && (
                <motion.span
                  className="edu-track__span"
                  initial={{ opacity: 0, y: 4 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.4, delay: at(i - 0.5) }}
                >
                  Year {i}
                </motion.span>
              )}
              <motion.span
                className={`edu-track__node ${last ? 'is-last' : ''}`}
                initial={false}
                animate={inView ? 'on' : 'off'}
                variants={{
                  off: { scale: 1 },
                  on: { scale: [1, 1.35, 1], transition: { duration: 0.45, delay: at(i) } },
                }}
              >
                <motion.span
                  className="edu-track__node-fill"
                  initial={{ scale: 0 }}
                  animate={{ scale: inView ? 1 : 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20, delay: at(i) }}
                >
                  {last && <Check className="w-3 h-3" strokeWidth={3} />}
                </motion.span>
              </motion.span>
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

export const Education: React.FC = () => {
  const educationList: EducationItem[] = [
    {
      degree: 'Bachelor of Technology (B.Tech), Computer Science',
      institution: 'IIMT College of Engineering',
      period: '2021 – 2025',
      location: 'Greater Noida, Uttar Pradesh, India',
      details: 'Core engineering coursework in Data Structures & Algorithms, Database Management Systems, Operating Systems, Computer Networks, Object-Oriented Programming, and Full Stack Web Architecture.',
      highlight: true
    },
    {
      degree: 'Class XII (Senior Secondary — Science)',
      institution: 'Bihar School Examination Board (BSEB)',
      period: '2021',
      location: 'Patna, Bihar, India',
      details: 'Specialization in Mathematics, Physics, Chemistry, and Computer Applications with foundational problem-solving principles.',
      highlight: false
    },
    {
      degree: 'Class X (Secondary Education)',
      institution: 'Central Board of Secondary Education (CBSE)',
      period: '2019',
      location: 'New Delhi, India',
      details: 'Comprehensive foundational curriculum in Science, Mathematics, and Computer Science fundamentals.',
      highlight: false
    }
  ];

  return (
    <section id="education" className="py-12 md:py-16 border-t border-fam-line relative">

      <div className="space-y-8 md:space-y-10">
        {/* Section Header */}
        <SectionHeader index="04" label="B.Tech, Computer Science" icon={<GraduationCap />} lead="Where I" accent="Studied">
          My engineering degree, and the school years before it.
        </SectionHeader>

        {/* Bento: the degree large, school years stacked beside it */}
        <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-2 gap-5">
          {educationList.map((edu, idx) => {
            const lead = idx === 0;
            const years = edu.period.match(/\d{4}/g)?.map(Number) ?? [];
            const span = years.length === 2 ? Array.from({ length: years[1] - years[0] + 1 }, (_, i) => years[0] + i) : [];
            return (
              <SpotlightCard
                key={idx}
                as="article"
                tilt={lead ? 2 : 3}
                className={lead ? 'lg:col-span-2 lg:row-span-2' : ''}
              >
                <motion.div
                  className={`relative flex flex-col h-full overflow-hidden rounded-[inherit] ${lead ? 'p-7 md:p-10 gap-7' : 'p-6 md:p-7 gap-4'}`}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, amount: 0.12 }}
                  variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 + idx * 0.08 } } }}
                >
                  <span
                    className={`spot-numeral absolute -right-2 select-none ${lead ? '-bottom-6 text-[9rem] md:text-[12rem]' : '-top-4 text-[6rem]'}`}
                    aria-hidden="true"
                  >
                    {years[years.length - 1] ?? ''}
                  </span>

                  <motion.div variants={riseItem} className="relative flex items-center justify-between gap-3">
                    <span className={`spot-chip ${edu.highlight ? '!text-fam-accent !border-fam-accent/40' : ''}`}>
                      {lead ? 'Degree' : 'Secondary'}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-fam-muted tabular-nums">{edu.period}</span>
                  </motion.div>

                  <motion.div variants={riseItem} className="relative space-y-2">
                    <h3
                      className={`font-display leading-[1.08] tracking-[-0.025em] text-fam-text ${lead ? 'text-[2rem] md:text-[2.8rem] max-w-xl' : 'text-[1.45rem]'}`}
                    >
                      {edu.degree}
                    </h3>
                    <p className={`font-display italic text-fam-accent ${lead ? 'text-xl' : 'text-base'}`}>{edu.institution}</p>
                  </motion.div>

                  {edu.details && (
                    <motion.p
                      variants={riseItem}
                      className={`relative text-fam-muted leading-relaxed ${lead ? 'max-w-xl' : 'text-sm'}`}
                    >
                      {edu.details}
                    </motion.p>
                  )}

                  {lead && span.length > 1 && (
                    <motion.div variants={riseItem} className="relative max-w-xl">
                      <YearTrack years={span} />
                    </motion.div>
                  )}

                  <motion.div
                    variants={riseItem}
                    className="relative mt-auto pt-4 border-t border-fam-line flex flex-wrap items-center justify-between gap-x-4 gap-y-2 font-mono text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 text-fam-muted">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {edu.location}
                    </span>
                    <span className="flex items-center gap-1.5 text-fam-text">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-fam-accent" />
                      Completed &amp; Verified
                    </span>
                  </motion.div>
                </motion.div>
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
};
