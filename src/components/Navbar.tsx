import React, { useState, useEffect } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Download, Search } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { RollText } from '@/components/ui/RollText';
import { SectionNav } from '@/components/ui/SectionNav';
import { useActiveSection, type SectionId } from '@/lib/activeSection';
import { askAssistant } from '@/lib/assistant';
import { SECTION_LINKS, goToSection } from '@/lib/sections';
import { SEARCH_SHORTCUT, SEARCH_SHORTCUT_ARIA } from '@/lib/shortcut';
import { onViewportScroll, viewport } from '@/lib/viewport';
import { BrandTile } from '@/components/ui/BrandMark';
import { GlassButton } from '@/components/ui/GlassButton';
import { AiTag } from '@/components/ui/AiTag';
import { AiFace } from '@/components/ui/AiFace';
import { ASSISTANT } from '@/data/site';

// Lines that take turns under the name in the navbar brand.
const ROLES = ['SDE · aNquest Media', 'Full-stack · MERN', 'Open to SDE roles'];

// Cycles ROLES with a short vertical slide (the browser's own: index.css);
// holds the first line for visitors who prefer less motion.
const RotatingRole: React.FC = () => {
  const reduce = useReducedMotion();
  const [[now, was], turn] = useState([0, -1]);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => {
      if (!document.hidden) turn(([at]) => [(at + 1) % ROLES.length, at]);
    }, 2800);
    return () => window.clearInterval(t);
  }, [reduce]);
  return (
    <span className="brand-role" aria-hidden="true">
      <span className="brand-role__dot" />
      {/* All of them stand on each other, as wide as the longest: nothing beside them moves. */}
      <span className="brand-role__line">
        {ROLES.map((role, i) => <span key={role} data-now={i === now || undefined} data-was={i === was || undefined}>{role}</span>)}
      </span>
    </span>
  );
};

interface NavbarProps {
  onOpenCommandPalette: () => void;
  isDark?: boolean;
  onToggleTheme?: (isDark: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCommandPalette,
  isDark = true,
  onToggleTheme,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeSection = useActiveSection();

  // The header's backdrop, from the shared scroll position: nothing reads
  // layout, and React renders only when the answer changes.
  useEffect(() => {
    const onScroll = () => setIsScrolled(viewport.scrollY > 20);
    onScroll();
    return onViewportScroll(onScroll);
  }, []);

  // Close the mobile menu on Escape, and when the screen grows past the
  // breakpoint where the full navigation shows.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const wide = window.matchMedia('(min-width: 1024px)');
    const onWide = () => {
      if (wide.matches) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (section: SectionId) => {
    setMobileMenuOpen(false);
    goToSection(section);
  };

  return (
    <header data-top={!isScrolled || undefined} className="fixed top-0 left-0 right-0 z-40 pt-2.5 pb-[11px]">
      <span className="nav-sheet" aria-hidden="true" />
      <div className="nav-row max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            goToSection('hero');
          }}
          className="brand flex items-center gap-2.5 min-[400px]:gap-3 group text-fam-text focus:outline-none focus-visible:ring-2 focus-visible:ring-fam-accent rounded-lg p-1"
          aria-label="Ayush Raj Portfolio Home"
        >
          <BrandTile anchor label="AR logo" />
          <span data-part className="flex flex-col gap-1 leading-none">
            <span className="font-display font-normal text-[1.2rem] min-[400px]:text-[1.4rem] tracking-[-0.02em] whitespace-nowrap text-fam-text">
              <RollText text="Ayush " />
              <em className="italic text-fam-accent"><RollText text="Raj" from={6} /></em>
            </span>
            <RotatingRole />
          </span>
        </a>

        <div className="hidden lg:block">
          <SectionNav />
        </div>

        {/* Right CTA Actions. Like the names of the sections they come out of
            the loading screen's lens (lib/opening.ts). */}
        <div data-parts className="flex items-center gap-2 min-[400px]:gap-3">
          {/* The assistant, always one click away, on the same button as search.
              Phones have it in the corner and in the menu. */}
          <GlassButton className="nav-search nav-search--ask hidden sm:inline-flex" icon={<AiFace />} onClick={() => askAssistant()} aria-label={`Ask ${ASSISTANT}, my AI assistant`} data-tip={`Ask ${ASSISTANT}, my AI assistant`}>
            Ask {ASSISTANT}<AiTag />
          </GlassButton>

          {/* Search opens the command palette. Its width never changes, so the
              header stays still. */}
          <GlassButton
            className="nav-search hidden sm:inline-flex"
            icon={<Search />}
            keys={SEARCH_SHORTCUT}
            onClick={onOpenCommandPalette}
            aria-label="Search the portfolio"
            aria-keyshortcuts={SEARCH_SHORTCUT_ARIA}
            data-tip={`Search · ${SEARCH_SHORTCUT}`}
          >
            Search
          </GlassButton>

          <GlassButton
            className="hidden sm:inline-flex"
            icon={<Download />}
            does="down"
            href="/Ayush_Raj_CV.pdf"
            download="Ayush_Raj_CV.pdf"
            aria-label="Download Official Resume"
            data-tip="Download Official Resume"
          />

          {/* Theme switch: a small landscape (the sun over its hills, or the moon) */}
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme || (() => {})} />

          {/* Mobile Menu Button */}
          <GlassButton
            className="burger lg:hidden"
            on={mobileMenuOpen}
            icon={<span className="burger__lines"><span /><span /><span /></span>}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
          />
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={`mnav-scrim lg:hidden ${mobileMenuOpen ? 'is-open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />
      <div
        id="mobile-nav"
        className={`mnav lg:hidden ${mobileMenuOpen ? 'is-open' : ''}`}
        data-lenis-prevent
      >
        <div className="mnav__inner">
          <nav className="mnav__list" aria-label="Sections">
            {SECTION_LINKS.map((link, index) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                style={{ '--i': index } as React.CSSProperties}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.id);
                }}
                className={`mnav__link ${activeSection === link.id ? 'is-active' : ''}`}
                aria-current={activeSection === link.id ? 'location' : undefined}
              >
                <span className="mnav__num">{String(index + 1).padStart(2, '0')}</span>
                <span className="mnav__name">{link.name}</span>
                <span className="mnav__arrow" aria-hidden="true">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </a>
            ))}
          </nav>

          <div className="mnav__foot" style={{ '--i': SECTION_LINKS.length } as React.CSSProperties}>
            <div className="mnav__theme">
              <span>{isDark ? 'Dark mode' : 'Light mode'}</span>
              <ThemeToggle isDark={isDark} onToggle={onToggleTheme || (() => {})} />
            </div>
            <div className="mnav__actions">
              <GlassButton
                size="lg"
                icon={<AiFace />}
                onClick={() => {
                  setMobileMenuOpen(false);
                  askAssistant();
                }}
              >
                Ask {ASSISTANT}, my AI assistant
              </GlassButton>
              <GlassButton
                size="lg"
                icon={<Search />}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCommandPalette();
                }}
              >
                Search
              </GlassButton>
              <GlassButton size="lg" icon={<Download />} does="down" href="/Ayush_Raj_CV.pdf" download="Ayush_Raj_CV.pdf">Download CV</GlassButton>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

