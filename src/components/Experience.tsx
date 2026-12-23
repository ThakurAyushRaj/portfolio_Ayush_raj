import React, { useEffect, useRef, useState } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { gridStagger, riseItem, EASE_OUT } from '@/lib/motionVariants';
import { Briefcase, Code, Cpu, Server, MapPin } from 'lucide-react';
import { ResumeCard } from '@/components/ui/ResumeCard';

interface ExperienceItem {
  role: string;
  type: 'SDE Role' | 'Internship' | 'Engineering Focus';
  company: string;
  location: string;
  period: string;
  description: string;
  achievements: string[];
  skills: string[];
}

// ---- Small live visuals for the focus cards (decorative, aria-hidden) ----
// Each runs only while on screen and stands still under reduced motion.

// The three products, lit one after another.
const ModulesVisual: React.FC = () => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (reduce || !inView) return;
    const t = setInterval(() => setActive((a) => (a + 1) % 3), 1400);
    return () => clearInterval(t);
  }, [reduce, inView]);
  return (
    <div ref={ref} className="flex flex-col gap-2 w-full max-w-[220px]" aria-hidden="true">
      {['CRM', 'EMR', 'HRMS'].map((m, i) => (
        <motion.div
          key={m}
          className={`flex items-center justify-between rounded-md border px-3 py-2 font-mono text-[11px] tracking-[0.14em] transition-colors duration-500 ${i === active ? 'border-fam-accent/70 bg-fam-accent/5' : 'border-fam-line'}`}
          animate={{ x: i === active ? 6 : 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
        >
          <span className={i === active ? 'text-fam-text' : 'text-fam-muted'}>{m}</span>
          <motion.span
            className="h-1.5 rounded-full bg-fam-accent"
            animate={{ width: i === active ? 36 : 8, opacity: i === active ? 1 : 0.35 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
          />
        </motion.div>
      ))}
    </div>
  );
};

// A request travelling client -> server -> database and back.
const FlowVisual: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <div className="relative w-full max-w-[240px] h-16 flex items-center justify-between" aria-hidden="true">
      <span className="absolute left-5 right-5 top-1/2 h-px bg-fam-line" />
      {['React', 'Node', 'DB'].map((n) => (
        <span
          key={n}
          className="relative z-10 grid place-items-center w-11 h-11 rounded-full border border-fam-line bg-fam-surface font-mono text-[10px] text-fam-text"
        >
          {n}
        </span>
      ))}
      {!reduce && (
        // The dot rides a full-width rail moved with translateX, so its left
        // edge goes 12% -> 86% -> 12% of the row as before, on the GPU
        // instead of a layout of the row every frame.
        <motion.span
          className="absolute inset-x-0 top-1/2 h-0"
          initial={{ transform: 'translateX(12%)' }}
          animate={{ transform: ['translateX(12%)', 'translateX(86%)', 'translateX(12%)'] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span className="absolute left-0 -top-1 w-2 h-2 rounded-full bg-fam-accent shadow-[0_0_12px_rgba(var(--fam-accent-rgb),0.9)]" />
        </motion.span>
      )}
    </div>
  );
};

// A voice waveform.
const WAVE = [0.35, 0.7, 0.45, 0.95, 0.55, 0.8, 0.3, 0.65, 0.9, 0.4, 0.75, 0.5, 0.85, 0.35];
const WaveVisual: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <div className="flex items-center gap-[5px] h-16" aria-hidden="true">
      {WAVE.map((h, i) => (
        <motion.span
          key={i}
          className="w-[4px] rounded-full bg-fam-accent origin-center"
          // Transform strings (not scaleY) run as browser animations on the GPU.
          style={{ height: 56, opacity: 0.45 + h * 0.55, transform: `scaleY(${h})` }}
          animate={reduce ? undefined : { transform: [`scaleY(${h})`, `scaleY(${0.15 + (1 - h) * 0.8})`, `scaleY(${h})`] }}
          transition={{ duration: 1.1 + (i % 4) * 0.18, repeat: Infinity, ease: 'easeInOut', delay: i * 0.06 }}
        />
      ))}
    </div>
  );
};

// Three focus areas as bento cards, each with its own live visual.
const FOCUS = [
  {
    n: '01',
    kicker: 'Work products',
    icon: <Server className="w-4 h-4" />,
    visual: <ModulesVisual />,
    title: 'CRM, EMR & HRMS Systems',
    body: 'Building full-stack products for lead, patient, and HR workflows at aNquest Media.',
    tags: ['CRM', 'EMR', 'HRMS', 'REST APIs'],
    span: 'md:col-span-2',
  },
  {
    n: '02',
    kicker: 'Full stack',
    icon: <Cpu className="w-4 h-4" />,
    visual: <FlowVisual />,
    title: 'Full-Stack React & Node',
    body: 'Full-stack features with React.js, TypeScript and Node.js, on Supabase (PostgreSQL) and MongoDB.',
    tags: ['React.js', 'TypeScript', 'Node.js', 'Supabase'],
    span: 'md:col-span-2',
  },
  {
    n: '03',
    kicker: 'AI & voice',
    icon: <Code className="w-4 h-4" />,
    visual: <WaveVisual />,
    title: 'AI Voice & Communication',
    body: 'AI voice calling with OpenAI, Sarvam AI and LiveKit, plus Vobiz calling and WhatsApp automation.',
    tags: ['OpenAI', 'Sarvam AI', 'LiveKit', 'WhatsApp API'],
    span: 'md:col-span-2',
  },
];

const listStagger = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } };
const listItem = {
  hidden: { opacity: 0, x: -14 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

// One role as a spotlight card: meta rail on the left, the work on the right.
const ExperienceEntry: React.FC<{ exp: ExperienceItem; index: number }> = ({ exp, index }) => {
  const current = /present/i.test(exp.period);
  return (
    <SpotlightCard as="article" tilt={1.5}>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-x-8 gap-y-6 p-5 sm:p-6 md:p-10">
        <div className="md:col-span-4 lg:col-span-3 flex md:flex-col gap-4 md:gap-6 justify-between md:justify-start md:border-r md:border-fam-line md:pr-8 min-w-0">
          <span className="spot-numeral text-[5rem] md:text-[6.5rem]" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <div className="space-y-2 font-mono text-xs">
            {current && (
              <p className="inline-flex items-center gap-2 rounded-full border border-fam-accent/40 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-fam-accent">
                <motion.span
                  className="w-1.5 h-1.5 rounded-full bg-fam-accent"
                  animate={{ transform: ['scale(1)', 'scale(1.6)', 'scale(1)'], opacity: [1, 0.4, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  aria-hidden="true"
                />
                Current
              </p>
            )}
            <p className="uppercase tracking-[0.16em] text-fam-accent">{exp.period}</p>
            <p className="uppercase tracking-[0.16em] text-fam-text">{exp.type}</p>
            <p className="flex items-center gap-1.5 text-fam-muted">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              {exp.location}
            </p>
          </div>
        </div>

        <div className="md:col-span-8 lg:col-span-9 space-y-6 min-w-0">
          <div className="space-y-1">
            <h4 className="font-display text-[1.9rem] md:text-[2.5rem] leading-[1.04] tracking-[-0.025em] text-fam-text">{exp.role}</h4>
            <p className="font-display italic text-xl md:text-2xl text-fam-accent">{exp.company}</p>
          </div>
          <p className="text-fam-muted max-w-2xl leading-relaxed">{exp.description}</p>

          <motion.ol
            className="grid gap-2.5"
            variants={listStagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
          >
            {exp.achievements.map((item, i) => (
              <motion.li
                key={i}
                variants={listItem}
                className="grid grid-cols-[2.25rem_1fr] gap-3 items-start rounded-lg border border-fam-line bg-fam-bg/40 px-4 py-3 text-sm md:text-[0.95rem] leading-relaxed text-fam-text transition-colors hover:border-fam-accent/40"
              >
                <span className="font-mono text-xs text-fam-accent tabular-nums pt-0.5">{String(i + 1).padStart(2, '0')}</span>
                <span>{item}</span>
              </motion.li>
            ))}
          </motion.ol>

          <ul className="flex flex-wrap gap-1.5" aria-label="Stack">
            {exp.skills.map((s) => (
              <li key={s} className="spot-chip">{s}</li>
            ))}
          </ul>
        </div>
      </div>
    </SpotlightCard>
  );
};

export const Experience: React.FC = () => {
  const experiences: ExperienceItem[] = [
    {
      role: 'Software Development Engineer',
      type: 'SDE Role',
      company: 'aNquest Media',
      location: 'Ghaziabad, India',
      period: 'May 2026 – Present',
      description: 'Build production CRM (real estate), EMR (healthcare) and HRMS products at aNquest Media with React.js, TypeScript, Node.js, Supabase and MongoDB.',
      achievements: [
        'Build full-stack features for the CRM (real estate) and EMR (healthcare) products using React.js, TypeScript and Node.js, with Supabase (PostgreSQL) as the database.',
        'Develop the HRMS (Human Resource Management System) end to end with React.js, Node.js, Express.js and MongoDB.',
        'Built an AI voice-calling agent (OpenAI + Sarvam AI + LiveKit): Sarvam AI for speech-to-text and text-to-speech, OpenAI as the brain, and LiveKit for low-latency audio.',
        'Integrated calling (Vobiz in-app and number-masked bridge calls) and WhatsApp automation (Meta WhatsApp Business API) into the CRM.',
        'Work in an agile team with code reviews and sprints.'
      ],
      skills: ['React.js', 'TypeScript', 'Node.js', 'Express.js', 'Supabase', 'MongoDB', 'OpenAI', 'Sarvam AI', 'LiveKit', 'Vobiz Voice API', 'WhatsApp Business API', 'REST APIs']
    },
    {
      role: 'Software Development Engineer Intern',
      type: 'Internship',
      company: 'aNquest Media',
      location: 'Ghaziabad, India',
      period: 'Feb 2026 – Apr 2026',
      description: 'Worked on the CRM/EMR platform, building reusable UI components and APIs.',
      achievements: [
        'Built reusable UI components and APIs on the CRM/EMR platform.',
        'Converted to a full-time Software Development Engineer role after the internship.'
      ],
      skills: ['React.js', 'TypeScript', 'Node.js', 'REST APIs']
    }
  ];

  return (
    <section id="experience" className="py-12 md:py-16 border-t border-fam-line">
      <div className="space-y-10 md:space-y-12">
        {/* Section Header with 3D Resume Card */}
        <SectionHeader
          index="01"
          label="Work history"
          icon={<Briefcase />}
          lead="Professional"
          accent="Experience"
          aside={
            /* 3D Perspective Resume Download Card from Uiverse by Javierrocadev */
            <div className="flex justify-center lg:justify-end shrink-0">
              <ResumeCard
                nameMonogram="Ayush"
                role="Software Development Engineer"
                resumeUrl="/Ayush_Raj_CV.pdf"
              />
            </div>
          }
        >
          Software Development Engineer at <strong className="text-fam-text font-semibold">aNquest Media</strong> building production CRM, EMR, and HRMS products alongside communication API integrations.
        </SectionHeader>

        {/* Focus areas: bento cards with live visuals */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-6 gap-5"
          variants={gridStagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
        >
          {FOCUS.map((f) => (
            <motion.div key={f.n} variants={riseItem} className={f.span}>
              <SpotlightCard reveal={false} className="h-full">
                <div className="flex flex-col h-full">
                  <div className="h-40 grid place-items-center border-b border-fam-line px-6 bg-[radial-gradient(rgba(var(--fam-text-rgb),0.07)_1px,transparent_1px)] [background-size:14px_14px] rounded-t-[inherit]">
                    {f.visual}
                  </div>
                  <div className="p-6 md:p-7 space-y-3 flex-1 flex flex-col">
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
                      <span className="text-fam-accent tabular-nums">{f.n}</span>
                      <span className="flex items-center gap-2 text-fam-muted">
                        {f.icon}
                        {f.kicker}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl md:text-[1.7rem] leading-[1.1] tracking-[-0.02em] text-fam-text">{f.title}</h3>
                    <p className="text-sm text-fam-muted leading-relaxed">{f.body}</p>
                    <ul className="flex flex-wrap gap-1.5 pt-2 mt-auto">
                      {f.tags.map((t) => (
                        <li key={t} className="spot-chip">{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </SpotlightCard>
            </motion.div>
          ))}
        </motion.div>

        {/* Roles */}
        <div className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-3xl md:text-4xl tracking-[-0.02em] text-fam-text">
              Work <em className="italic text-fam-accent">experience</em>
            </h3>
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-fam-muted">
              {String(experiences.length).padStart(2, '0')} roles
            </span>
          </div>
          {experiences.map((exp, idx) => (
            <ExperienceEntry key={idx} exp={exp} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
};
