import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion, type Variants } from 'framer-motion';
import { Github, Mail, ArrowUp, ArrowUpRight, FileText, MapPin } from 'lucide-react';
import { SocialLinksGroup } from '@/components/ui/SocialButton';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { EASE_OUT, gridStagger, riseItem } from '@/lib/motionVariants';
import { smoothScrollTo } from '@/lib/smoothScroll';

const NAV = [
  { href: '#hero', label: 'Home' },
  { href: '#experience', label: 'Experience' },
  { href: '#projects', label: 'Projects' },
  { href: '#skills', label: 'Skills' },
  { href: '#education', label: 'Education' },
  { href: '#contact', label: 'Contact' },
];

const LINKS = [
  { href: 'https://github.com/ThakurAyushRaj', label: 'github.com/ThakurAyushRaj', icon: Github, external: true },
  { href: 'mailto:rajayush226@gmail.com', label: 'rajayush226@gmail.com', icon: Mail },
  { href: '/Ayush_Raj_CV.pdf', label: 'Download resume', icon: FileText, download: 'Ayush_Raj_CV.pdf' },
];

const WORDMARK = 'Ayush Raj';

const navStagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } } };
const navItem: Variants = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};
const letterStagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const letter: Variants = {
  hidden: { y: '105%' },
  show: { y: '0%', transition: { duration: 0.9, ease: EASE_OUT } },
};

const istTime = () =>
  new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());

// Local time in Greater Noida, refreshed while the footer is on screen.
const LocalTime: React.FC = () => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const [time, setTime] = useState(istTime);
  useEffect(() => {
    if (!inView) return;
    setTime(istTime());
    const t = setInterval(() => setTime(istTime()), 30_000);
    return () => clearInterval(t);
  }, [inView]);
  const [hh, mm] = time.split(':');
  return (
    <span ref={ref} className="tabular-nums text-fam-text">
      {hh}
      <motion.span
        animate={reduce ? undefined : { opacity: [1, 0.2, 1] }}
        transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      >
        :
      </motion.span>
      {mm} <span className="text-fam-muted">IST</span>
    </span>
  );
};

export const Footer: React.FC = () => {
  const reduce = useReducedMotion();

  return (
    <footer className="site-footer border-t border-fam-line bg-fam-surface-2 pt-16 pb-10 relative overflow-hidden">
      <motion.div
        className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-fam-accent/60 to-transparent origin-center"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: EASE_OUT }}
      />

      <div className="max-w-6xl mx-auto px-4 md:px-6 space-y-5">
        {/* Call to action */}
        <SpotlightCard tilt={1.2}>
          <a
            href="mailto:rajayush226@gmail.com"
            className="relative flex flex-col md:flex-row md:items-end justify-between gap-6 p-7 md:p-10 overflow-hidden rounded-[inherit]"
          >
            <div className="space-y-3 min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-fam-muted flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                  {!reduce && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-fam-accent opacity-60" />}
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-fam-accent" />
                </span>
                Open to remote work
              </p>
              <p className="font-display text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.95] tracking-[-0.035em] text-fam-text">
                Let&apos;s build <em className="italic text-fam-accent">together</em>
              </p>
              <p className="font-mono text-xs sm:text-sm text-fam-muted [overflow-wrap:anywhere]">rajayush226@gmail.com</p>
            </div>
            <span className="spot-arrow !w-16 !h-16 md:!w-20 md:!h-20 shrink-0" aria-hidden="true">
              <ArrowUpRight className="w-7 h-7" />
            </span>
          </a>
        </SpotlightCard>

        {/* Bento: brand, navigation, connect */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-12 gap-5"
          variants={gridStagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
        >
          {/* Brand */}
          <motion.div variants={riseItem} className="md:col-span-5">
            <SpotlightCard reveal={false} className="h-full">
              <div className="flex flex-col h-full p-6 md:p-7 gap-5">
                <div className="flex items-center gap-3">
                  <motion.img
                    src="/image_77dcd00e-removebg-preview.png"
                    alt="AR Logo"
                    className="w-[3.2rem] h-[3.2rem] object-contain"
                    whileHover={reduce ? undefined : { rotate: -10, scale: 1.08 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                  />
                  <span className="font-display text-[1.5rem] tracking-tight text-fam-text">Ayush Raj</span>
                </div>
                <p className="text-fam-muted text-sm leading-relaxed max-w-sm">
                  Software Development Engineer and full-stack developer building MERN platforms, React Native solutions, and CRM, EMR, and HRMS products.
                </p>
                <div className="mt-auto pt-4 border-t border-fam-line flex flex-wrap items-center justify-between gap-3 font-mono text-[11px]">
                  <span className="flex items-center gap-1.5 text-fam-muted">
                    <MapPin className="w-3.5 h-3.5 text-fam-accent" />
                    Greater Noida, UP, India
                  </span>
                  <LocalTime />
                </div>
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Navigation */}
          <motion.div variants={riseItem} className="md:col-span-3">
            <SpotlightCard reveal={false} className="h-full">
              <nav aria-label="Footer" className="p-6 md:p-7 space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-fam-muted">Navigation</p>
                <motion.ul
                  className="divide-y divide-fam-line border-y border-fam-line"
                  variants={navStagger}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true }}
                >
                  {NAV.map((n, i) => (
                    <motion.li key={n.href} variants={navItem}>
                      <a
                        href={n.href}
                        className="group/nav flex items-center gap-3 py-2 text-sm text-fam-muted hover:text-fam-text transition-colors"
                      >
                        <span className="font-mono text-[10px] text-fam-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                        <span className="transition-transform duration-300 group-hover/nav:translate-x-1.5">{n.label}</span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 ml-auto text-fam-accent opacity-0 -translate-x-1 transition-all duration-300 group-hover/nav:opacity-100 group-hover/nav:translate-x-0"
                          aria-hidden="true"
                        />
                      </a>
                    </motion.li>
                  ))}
                </motion.ul>
              </nav>
            </SpotlightCard>
          </motion.div>

          {/* Connect */}
          <motion.div variants={riseItem} className="md:col-span-4">
            <SpotlightCard reveal={false} className="h-full">
              <div className="p-6 md:p-7 space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-fam-muted">Connect</p>
                <div className="pt-1 pb-1">
                  <SocialLinksGroup />
                </div>
                <ul className="space-y-2">
                  {LINKS.map(({ href, label, icon: Icon, external, download }) => (
                    <li key={href}>
                      <a
                        href={href}
                        {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                        {...(download ? { download } : {})}
                        className="group/link flex items-center gap-3 rounded-lg border border-fam-line px-3 py-2.5 min-h-[42px] font-mono text-xs text-fam-muted hover:text-fam-text hover:border-fam-accent/40 transition-colors"
                      >
                        <Icon className="w-4 h-4 text-fam-accent shrink-0" />
                        <span className="truncate">{label}</span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 ml-auto shrink-0 transition-transform duration-300 group-hover/link:rotate-45"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </SpotlightCard>
          </motion.div>
        </motion.div>

        {/* Wordmark: letters rise into place */}
        <motion.p
          className="footer-wordmark select-none flex justify-center pt-4 font-display leading-none tracking-[-0.05em] text-[clamp(4.5rem,19vw,15rem)]"
          variants={letterStagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          aria-hidden="true"
        >
          {WORDMARK.split('').map((ch, i) => (
            <span key={i} className="inline-block overflow-hidden pt-[0.08em] pb-[0.26em] -mb-[0.12em]">
              <motion.span variants={letter} className="inline-block">
                {ch === ' ' ? '\u00a0' : ch}
              </motion.span>
            </span>
          ))}
        </motion.p>

        {/* Bottom bar */}
        <div data-dial-avoid className="pt-6 border-t border-fam-line flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-fam-muted">
          <p>© {new Date().getFullYear()} Ayush Raj. Engineered with React, TypeScript & Tailwind CSS.</p>

          <CreepyButton
            onClick={() => smoothScrollTo(0)}
            variant="ghost"
            className="creepy-btn--sm text-xs font-mono"
            coverClassName="px-4"
            aria-label="Scroll back to top"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </CreepyButton>
        </div>
      </div>
    </footer>
  );
};
