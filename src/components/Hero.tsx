import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useInView, useReducedMotion, type Variants } from 'framer-motion';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { EASE_OUT } from '@/lib/motionVariants';
import { ArrowRight, Download, Smartphone } from 'lucide-react';
import { SocialLinksGroup } from '@/components/ui/SocialButton';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { appSignals } from '@/lib/appSignals';
import { smoothScrollTo } from '@/lib/smoothScroll';

const STACK = [
  'React.js',
  'Node.js & Express',
  'TypeScript',
  'MongoDB & MySQL',
  'CRM, EMR & HRMS',
  'React Native & Flutter',
  'Voice & WhatsApp APIs',
  'AWS & Cloud',
];

// ---- Live visuals for the three hero cards (decorative, aria-hidden) ----
// Each pauses off screen and stands still under reduced motion.

// "Now": a pulse line that keeps redrawing, with a live dot.
const PulseVisual: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <div className="flex items-center gap-3 w-full" aria-hidden="true">
      <span className="relative flex h-2 w-2 shrink-0">
        {!reduce && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-fam-accent opacity-60" />}
        <span className="relative inline-flex rounded-full h-2 w-2 bg-fam-accent" />
      </span>
      <svg viewBox="0 0 160 32" className="w-full h-8 overflow-visible" fill="none">
        <path d="M0 16 H46 L54 6 L62 27 L70 3 L78 22 L84 16 H160" stroke="rgba(var(--fam-text-rgb),0.12)" strokeWidth="1.5" />
        {/* Redrawn by a CSS animation (.hero-pulse-line in index.css): the same
            draw and fade framer-motion did, without a script and a layout of
            the path every frame. */}
        <path
          className="hero-pulse-line"
          d="M0 16 H46 L54 6 L62 27 L70 3 L78 22 L84 16 H160"
          stroke="var(--fam-accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
        />
      </svg>
    </div>
  );
};

// "Stack": M E R N, the third letter flipping between R and A (MERN / MEAN).
const StackVisual: React.FC = () => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const [mean, setMean] = useState(false);
  useEffect(() => {
    if (reduce || !inView) return;
    const t = setInterval(() => setMean((m) => !m), 1900);
    return () => clearInterval(t);
  }, [reduce, inView]);
  const letters = ['M', 'E', mean ? 'A' : 'R', 'N'];
  return (
    <div ref={ref} className="flex gap-1.5" aria-hidden="true">
      {letters.map((l, i) => (
        <span
          key={i}
          className={`relative grid place-items-center w-8 h-9 rounded-md border font-mono text-sm overflow-hidden transition-colors duration-500 ${
            i === 2 ? 'border-fam-accent/60 text-fam-accent bg-fam-accent/5' : 'border-fam-line text-fam-text'
          }`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={l}
              initial={{ y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -18, opacity: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
            >
              {l}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </div>
  );
};

// "Also": a phone sending out signal rings.
const SignalVisual: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <div className="relative grid place-items-center w-14 h-10" aria-hidden="true">
      {!reduce &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute w-8 h-8 rounded-full border border-fam-accent/50"
            // A transform string (not scale) runs as a browser animation on the GPU.
            initial={{ transform: 'scale(0.6)', opacity: 0.9 }}
            animate={{ transform: 'scale(2.1)', opacity: 0 }}
            transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: 'easeOut' }}
          />
        ))}
      <Smartphone className="relative w-5 h-5 text-fam-text" />
    </div>
  );
};

const LEDGER = [
  { label: 'Now', value: 'SDE @ aNquest', note: 'CRM & EMR products', visual: <PulseVisual /> },
  { label: 'Stack', value: 'MERN & MEAN', note: 'Full-stack engineering', visual: <StackVisual /> },
  { label: 'Also', value: 'Mobile & APIs', note: 'React Native, Flutter, APIs', visual: <SignalVisual /> },
];

// The hero copy enters line by line once the splash opens.
const heroStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.3 } },
};
const heroLine: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_OUT } },
};
const chipStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035 } },
};
const chip: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

const cardStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};
const cardRise: Variants = {
  hidden: { opacity: 0, y: 26, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.75, ease: EASE_OUT } },
};

const ROLES = [
  'Software Development Engineer @ aNquest Media',
  'Full-Stack MERN & MEAN Developer',
  'CRM, EMR & HRMS Product Engineer',
  'React Native & Flutter Mobile Engineer',
  'Voice & WhatsApp API Integration Specialist',
];

export const Hero: React.FC = () => {
  const [roleIndex, setRoleIndex] = useState(0);
  // Hold the entrance until the splash opens, so it plays where it can be seen
  // instead of finishing behind the loading screen.
  const [revealed, setRevealed] = useState(() => appSignals.has('splash-reveal'));
  useEffect(() => appSignals.on('splash-reveal', () => setRevealed(true)), []);

  // Dynamic Role Rotator Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % ROLES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const handleScrollTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) smoothScrollTo(element);
  };

  return (
    <section id="hero" className="relative pt-28 md:pt-32 pb-10 min-h-[92vh] flex flex-col justify-center overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 md:px-6 relative z-10 w-full">
        <motion.div
          className="max-w-4xl space-y-8 md:space-y-9 pointer-events-auto"
          variants={heroStagger}
          initial="hidden"
          animate={revealed ? 'show' : 'hidden'}
        >
          {/* Kicker: index, live signal, current role */}
          <motion.p
            variants={heroLine}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] sm:text-xs uppercase tracking-[0.18em] text-fam-muted"
          >
            <span className="text-fam-accent tabular-nums">00</span>
            <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
              <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-fam-accent opacity-60" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-fam-accent" />
            </span>
            <span>Software Development Engineer @ aNquest Media</span>
          </motion.p>

          {/* Headline. The name itself is not animated here: the splash
              screen's "Ayush Raj" flies into this exact spot and hands over
              to it, so it must already sit at its final position. */}
          <div className="space-y-5">
            <h1 className="hero-title font-display font-normal text-fam-text">
              <motion.span variants={heroLine} className="hero-title__greet block italic text-fam-muted">
                Hi, I&rsquo;m
              </motion.span>
              <span data-hero-name className="inline-block whitespace-nowrap">
                Ayush <em className="italic text-fam-accent">Raj</em>
              </span>
            </h1>

            {/* Role rotator */}
            <motion.div
              variants={heroLine}
              className="min-h-[2.75rem] sm:min-h-8 overflow-hidden flex items-center border-l-2 border-fam-accent pl-4"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={roleIndex}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.4, ease: EASE_OUT }}
                  className="text-sm sm:text-lg leading-snug font-mono text-fam-text flex items-center gap-1"
                >
                  <span>{ROLES[roleIndex]}</span>
                  <span className="w-[0.55em] h-[1.1em] shrink-0 bg-fam-accent motion-safe:animate-pulse ml-1 inline-block" aria-hidden="true" />
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Description from CV */}
          <motion.p variants={heroLine} className="text-fam-muted text-base sm:text-lg leading-relaxed max-w-2xl">
            Full-stack developer experienced in building and shipping production features across the MERN and MEAN stacks, React Native, and Flutter. Currently at <span className="text-fam-text font-medium">aNquest Media</span>, developing CRM, EMR, and HRMS products for real estate, healthcare, and HR workflows. Strong foundation in REST API design and relational and NoSQL databases, with an expanding focus on AWS and system design.
          </motion.p>

          {/* Core stack from CV, set as an index line rather than chips */}
          <motion.ul
            variants={chipStagger}
            aria-label="Core stack"
            className="flex flex-wrap gap-x-2.5 gap-y-1.5 font-mono text-xs text-fam-muted"
          >
            {STACK.map((name, i) => (
              <motion.li key={name} variants={chip} className="flex items-center gap-2.5">
                {i > 0 && <span className="text-fam-accent/60" aria-hidden="true">/</span>}
                <span className="hover:text-fam-text transition-colors">{name}</span>
              </motion.li>
            ))}
          </motion.ul>

          {/* Calls to action and social links */}
          <motion.div variants={heroLine} data-dial-avoid className="flex flex-wrap items-center gap-4 pt-1">
            <CreepyButton
              href="#projects"
              onClick={(e: React.MouseEvent<HTMLAnchorElement>) => handleScrollTo(e, 'projects')}
              className="text-sm font-semibold"
              coverClassName="px-7 py-3.5"
            >
              <span>See my projects</span>
              <ArrowRight className="w-4 h-4" />
            </CreepyButton>

            <CreepyButton
              href="/Ayush_Raj_CV.pdf"
              download="Ayush_Raj_CV.pdf"
              variant="ghost"
              className="text-sm font-semibold"
              coverClassName="px-6 py-3.5"
            >
              <Download className="w-4 h-4" />
              <span>Download CV</span>
            </CreepyButton>

            <div className="flex items-center">
              <SocialLinksGroup />
            </div>
          </motion.div>

          {/* Three facts as spotlight cards, each with a small live visual */}
          <motion.div variants={cardStagger} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {LEDGER.map((row, i) => (
              <motion.div key={row.label} variants={cardRise}>
                <SpotlightCard reveal={false} tilt={5} className="h-full">
                  <div className="relative flex flex-col h-full p-5 gap-4 overflow-hidden rounded-[inherit]">
                    <span className="spot-numeral absolute -right-1 -top-3 text-[4.5rem] select-none" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <p className="relative font-mono text-[10px] uppercase tracking-[0.2em] text-fam-accent">{row.label}</p>
                    <div className="relative h-10 flex items-center">{row.visual}</div>
                    <div className="relative mt-auto space-y-1 pt-3 border-t border-fam-line">
                      <p className="font-display text-2xl text-fam-text leading-tight">{row.value}</p>
                      <p className="font-mono text-xs text-fam-muted">{row.note}</p>
                    </div>
                  </div>
                </SpotlightCard>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
