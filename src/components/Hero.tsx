import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Code2, Download } from 'lucide-react';
import { SocialLinksGroup } from '@/components/ui/SocialButton';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { appSignals } from '@/lib/appSignals';
import { smoothScrollTo } from '@/lib/smoothScroll';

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
  const shown = revealed ? { opacity: 1, y: 0 } : undefined;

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
    <section id="hero" className="relative pt-28 md:pt-36 pb-20 min-h-[92vh] flex flex-col justify-center overflow-hidden">
      {/* Soft Ambient Background Glow Spheres */}
      <div className="absolute top-10 left-10 w-96 h-96 glow-orb glow-cyan rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-10 right-10 w-96 h-96 glow-orb glow-purple rounded-full pointer-events-none z-0" />

      <div className="max-w-6xl mx-auto px-4 md:px-6 relative z-10 w-full">
        {/* Main Content */}
        <div className="max-w-3xl space-y-8 pointer-events-auto">
          {/* Status Badge */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={shown}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-fam-accent/10 border border-fam-accent/25 text-xs font-mono text-fam-accent shadow-sm"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-fam-accent opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-fam-accent" />
            </span>
            <span className="font-semibold tracking-wide">Software Development Engineer @ aNquest Media</span>
          </motion.div>

          {/* Headline. The name is not animated here: the splash screen's
              "Ayush Raj" flies into this exact spot and hands over to it, so
              it must already sit at its final position (see SplashScreen). */}
          <div className="space-y-3">
            <h1 className="text-4xl sm:text-6xl font-display font-extrabold tracking-tight text-fam-text leading-[1.1]">
              <motion.span
                className="inline-block"
                initial={{ opacity: 0, x: -14 }}
                animate={revealed ? { opacity: 1, x: 0 } : undefined}
                transition={{ duration: 0.55, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                Hi, I'm
              </motion.span>{' '}
              <span
                data-hero-name
                className="inline-block whitespace-nowrap text-transparent bg-clip-text bg-gradient-to-r from-fam-accent-hi via-fam-accent-hi to-fam-accent"
              >
                Ayush Raj
              </span>
            </h1>

            {/* Dynamic Animated Role Rotator */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={shown}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="min-h-[3.6rem] sm:min-h-[4.2rem] xl:min-h-12 overflow-hidden flex items-center"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={roleIndex}
                  initial={{ opacity: 0, y: 20 }}
                  animate={shown}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="text-lg sm:text-2xl leading-snug font-mono text-fam-accent font-bold tracking-tight flex items-center gap-2"
                >
                  <Code2 className="w-5 h-5 text-fam-accent shrink-0" />
                  <span>{ROLES[roleIndex]}</span>
                  <span className="w-2 h-6 shrink-0 bg-fam-accent animate-pulse ml-1 inline-block" />
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Description from CV */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={shown}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-fam-muted text-base sm:text-lg leading-relaxed max-w-xl font-sans"
          >
            Full-stack developer experienced in building and shipping production features across the MERN and MEAN stacks, React Native, and Flutter. Currently at <span className="text-fam-text font-semibold">aNquest Media</span>, developing CRM, EMR, and HRMS products for real estate, healthcare, and HR workflows. Strong foundation in REST API design and relational and NoSQL databases, with an expanding focus on AWS and system design.
          </motion.p>

          {/* Core Tech Stack Chips from CV */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={shown}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-wrap gap-2 pt-1"
          >
            {[
              'React.js',
              'Node.js & Express',
              'TypeScript',
              'MongoDB & MySQL',
              'CRM, EMR & HRMS',
              'React Native & Flutter',
              'Voice & WhatsApp APIs',
              'AWS & Cloud',
            ].map((name) => (
              <span
                key={name}
                className="px-3 py-1 rounded-lg text-xs font-mono font-semibold border border-fam-accent/30 text-fam-accent bg-fam-accent/[0.06] shadow-sm transition-colors hover:border-fam-accent/60 hover:bg-fam-accent/10"
              >
                {name}
              </span>
            ))}
          </motion.div>

          {/* CTA Buttons & Rotating Gradient Social Stack */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={shown}
            transition={{ duration: 0.6, delay: 0.5 }}
            data-dial-avoid
            className="flex flex-wrap items-center gap-4 pt-2"
          >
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

            {/* Social Buttons */}
            <div className="flex items-center">
              <SocialLinksGroup />
            </div>
          </motion.div>

          {/* Key Metrics Cards Grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={shown}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t border-fam-line"
          >
            <div className="p-4 rounded-xl glass-panel space-y-1 hover:border-fam-accent/30 transition-colors">
              <div className="text-xl sm:text-2xl font-bold font-display text-fam-text">SDE @ aNquest</div>
              <div className="text-xs text-fam-muted font-mono">CRM & EMR Products</div>
            </div>
            <div className="p-4 rounded-xl glass-panel space-y-1 hover:border-fam-accent/30 transition-colors">
              <div className="text-xl sm:text-2xl font-bold font-display text-fam-accent">MERN & MEAN</div>
              <div className="text-xs text-fam-muted font-mono">Full Stack Engineering</div>
            </div>
            <div className="p-4 rounded-xl glass-panel space-y-1 col-span-2 sm:col-span-1 hover:border-fam-accent/30 transition-colors">
              <div className="text-xl sm:text-2xl font-bold font-display text-fam-accent">Mobile & APIs</div>
              <div className="text-xs text-fam-muted font-mono">React Native, Flutter, APIs</div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
