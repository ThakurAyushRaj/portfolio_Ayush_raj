import React from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { motion } from 'framer-motion';
import { EASE_OUT, riseItem } from '@/lib/motionVariants';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { GraduationCap, MapPin, CheckCircle2 } from 'lucide-react';

interface EducationItem {
  degree: string;
  institution: string;
  period: string;
  location: string;
  details?: string;
  highlight?: boolean;
  score?: string;
}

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
                  viewport={{ once: true, amount: 0.3 }}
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
                    <motion.div variants={riseItem} className="relative max-w-xl" aria-hidden="true">
                      <div className="relative h-px bg-fam-line">
                        <motion.span
                          className="absolute inset-y-0 left-0 w-full bg-fam-accent origin-left"
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: 1 }}
                          viewport={{ once: true }}
                          transition={{ duration: 1.6, ease: EASE_OUT, delay: 0.3 }}
                        />
                      </div>
                      <div className="flex justify-between pt-3">
                        {span.map((y, i) => (
                          <motion.span
                            key={y}
                            className="flex flex-col items-center gap-2 -mt-[1.05rem] font-mono text-[10px] text-fam-muted"
                            initial={{ opacity: 0, y: 6 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.4, delay: 0.3 + i * (1.6 / span.length) }}
                          >
                            <span className="w-2 h-2 rounded-full border border-fam-accent bg-fam-surface" />
                            {y}
                          </motion.span>
                        ))}
                      </div>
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
