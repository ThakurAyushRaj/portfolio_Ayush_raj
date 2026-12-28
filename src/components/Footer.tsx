import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Send } from 'lucide-react';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { VisitingCard } from '@/components/ui/VisitingCard';
import { AiFace } from '@/components/ui/AiFace';
import { ASSISTANT } from '@/data/site';
import { SECTION_LINKS, goToSection } from '@/lib/sections';
import { EASE_OUT, calm, riseItemGpu } from '@/lib/motionVariants';
import { askAssistant } from '@/lib/assistant';
import { smoothScrollTo } from '@/lib/smoothScroll';
import { useLit } from '@/lib/lit';

const EMAIL = 'rajayush226@gmail.com';

const LINKS: { label: string; href: string; external?: boolean; download?: string }[] = [
  { label: 'Email', href: `mailto:${EMAIL}` },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ayush-raj-8348a9260', external: true },
  { label: 'GitHub', href: 'https://github.com/ThakurAyushRaj', external: true },
  { label: 'Resume', href: '/Ayush_Raj_CV.pdf', download: 'Ayush_Raj_CV.pdf' },
];

const WORDMARK = 'Ayush Raj';

// Transform strings, so these entrances run on the GPU: they play while the
// last scroll of the page is still going on.
const dealt: Variants = {
  hidden: { opacity: 0, transform: 'translateY(70px) rotate(7deg)' },
  show: { opacity: 1, transform: 'translateY(0px) rotate(0deg)', transition: { duration: 0.9, ease: EASE_OUT, delay: 0.1 } },
};
const letterStagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const letter: Variants = {
  hidden: { transform: 'translateY(105%)' },
  show: { transform: 'translateY(0%)', transition: { duration: 0.9, ease: EASE_OUT } },
};
const MOVING = { rise: riseItemGpu, dealt, letter };
const CALM = { rise: calm(riseItemGpu), dealt: calm(dealt), letter: calm(letter) };

export const Footer: React.FC = () => {
  const reduce = useReducedMotion();
  const moves = reduce ? CALM : MOVING;
  const wordmarkHover = useLit();

  return (
    <footer className="site-footer border-t border-fam-line bg-fam-surface-2 pt-16 md:pt-24 pb-10 relative overflow-hidden">
      <motion.div
        className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-fam-accent/60 to-transparent origin-center"
        initial={reduce ? false : { transform: 'scaleX(0)' }}
        whileInView={{ transform: 'scaleX(1)' }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: EASE_OUT }}
      />

      <div className="max-w-6xl mx-auto px-4 md:px-6">
        {/* No box round it: the visiting card is the one object here */}
        <div className="ft-stage">
          <motion.div variants={moves.rise} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
            <p className="ft-kicker">
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                {!reduce && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-fam-accent opacity-60" />}
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-fam-accent" />
              </span>
              Open to remote work
            </p>
            <p data-dial-avoid="dial" className="ft-title">Take <em>my card</em></p>
            <p className="ft-text">
              Software Development Engineer and full-stack developer building MERN platforms, React Native solutions, and EMR, HRMS, and CRM products.
            </p>
            <a href={`mailto:${EMAIL}`} className="ft-mail">
              {EMAIL}
              <ArrowUpRight aria-hidden="true" />
            </a>
            <div className="ft-go">
              <CreepyButton onClick={() => goToSection('contact')} coverClassName="px-5">
                <Send aria-hidden="true" />
                Send me a message
              </CreepyButton>
              <GlassButton size="lg" icon={<AiFace />} onClick={() => askAssistant()}>Ask {ASSISTANT}, my AI assistant</GlassButton>
            </div>
          </motion.div>
          <motion.div variants={moves.dealt} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.25 }}>
            <VisitingCard />
          </motion.div>
        </div>

        {/* Where to on this page, and where else */}
        <div className="ft-index">
          <nav aria-label="Footer">
            <ol>
              {SECTION_LINKS.map(({ id, name }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      goToSection(id);
                    }}
                  >
                    {name}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <ul>
            {LINKS.map(({ label, href, external, download }) => (
              <li key={label}>
                <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})} {...(download ? { download } : {})}>
                  {label}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Wordmark: outlined letters that rise into place. Under the pointer ink
            runs up inside each of them. */}
        <motion.p
          className="footer-wordmark select-none flex justify-center pt-8 font-display leading-none tracking-[-0.05em] text-[clamp(4.5rem,19vw,15rem)]"
          variants={letterStagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          aria-hidden="true"
          {...wordmarkHover}
        >
          {WORDMARK.split('').map((ch, i) => (
            <span key={i} className={`ft-letter ${i < WORDMARK.indexOf(' ') ? 'is-ink' : ''}`} style={{ '--i': i } as React.CSSProperties}>
              <motion.span variants={moves.letter} className="inline-block">
                {ch === ' ' ? '\u00a0' : ch}
              </motion.span>
              {ch !== ' ' && <span className="ft-letter__ink"><span>{ch}</span></span>}
            </span>
          ))}
        </motion.p>

        {/* Bottom bar */}
        <div data-dial-avoid className="mt-5 pt-6 border-t border-fam-line flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-fam-muted">
          <p className="ft-thanks">
            <span className="ft-thanks__rule" aria-hidden="true" />
            <span>
              Thanks for visiting! I hope you enjoyed the tour, and{' '}
              <em className="not-italic text-fam-accent">I'd love to hear from you.</em>
            </span>
          </p>

          <GlassButton size="sm" atEnd icon={<ArrowUp />} does="up" onClick={() => smoothScrollTo(0)} aria-label="Scroll back to top">Back to top</GlassButton>
        </div>
      </div>
    </footer>
  );
};
