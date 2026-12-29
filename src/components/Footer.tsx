import React from 'react';
import { ArrowUp, ArrowUpRight, Send } from 'lucide-react';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { VisitingCard } from '@/components/ui/VisitingCard';
import { AiFace } from '@/components/ui/AiFace';
import { ASSISTANT } from '@/data/site';
import { SECTION_LINKS, goToSection } from '@/lib/sections';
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

export const Footer: React.FC = () => {
  const wordmarkHover = useLit();

  return (
    <footer className="site-footer border-t border-fam-line bg-fam-surface-2 pt-16 md:pt-24 pb-10 relative overflow-clip" data-arrives>
      <div data-arrive="line" className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-fam-accent/60 to-transparent origin-center" />

      <div className="max-w-6xl mx-auto px-4 md:px-6">
        {/* No box round it: the visiting card is the one object here */}
        <div className="ft-stage" data-arrives>
          <div data-arrive="up">
            <p className="ft-kicker">
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-fam-accent opacity-60" />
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
          </div>
          <VisitingCard />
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
        <p
          data-arrives
          className="footer-wordmark select-none flex justify-center pt-8 font-display leading-none tracking-[-0.05em] text-[clamp(4.5rem,19vw,15rem)]"
          aria-hidden="true"
          {...wordmarkHover}
        >
          {WORDMARK.split('').map((ch, i) => (
            <span key={i} className={`ft-letter ${i < WORDMARK.indexOf(' ') ? 'is-ink' : ''}`} style={{ '--i': i, '--from': 14 + i * 5, '--over': 42 } as React.CSSProperties}>
              <span data-arrive="letter" className="inline-block">
                {ch === ' ' ? '\u00a0' : ch}
              </span>
              {ch !== ' ' && <span className="ft-letter__ink"><span>{ch}</span></span>}
            </span>
          ))}
        </p>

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
