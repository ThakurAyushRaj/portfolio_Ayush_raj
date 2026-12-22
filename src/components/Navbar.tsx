import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Code2, Briefcase, Sparkles, Mail, Download, Search, GraduationCap } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { smoothScrollTo } from '@/lib/smoothScroll';
import { SEARCH_SHORTCUT, SEARCH_SHORTCUT_ARIA } from '@/lib/shortcut';
import { BrandMark, BrandTile } from '@/components/ui/BrandMark';

// Lines that take turns under the name in the navbar brand.
const ROLES = ['SDE · aNquest Media', 'Full-stack · MERN', 'Open to SDE roles'];

// Letters that roll up to a fresh copy of themselves when the brand is
// hovered (after 21st "Hover Brand Logo"). `from` offsets the stagger.
const RollText: React.FC<{ text: string; from?: number }> = ({ text, from = 0 }) => (
  <>
    {[...text].map((c, i) => (
      <span key={i} className="roll" style={{ '--i': from + i } as React.CSSProperties} aria-hidden="true">
        <span>{c === ' ' ? '\u00a0' : c}</span>
        <span>{c === ' ' ? '\u00a0' : c}</span>
      </span>
    ))}
  </>
);

// Cycles ROLES with a short vertical slide; holds the first line for
// visitors who prefer less motion.
const RotatingRole: React.FC = () => {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => {
      if (!document.hidden) setI((n) => (n + 1) % ROLES.length);
    }, 2800);
    return () => window.clearInterval(t);
  }, [reduce]);
  return (
    <span className="brand-role" aria-hidden="true">
      <span className="brand-role__dot" />
      <span className="relative inline-block h-[1.2em] overflow-hidden align-bottom">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={ROLES[i]}
            className="block whitespace-nowrap"
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {ROLES[i]}
          </motion.span>
        </AnimatePresence>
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
  const [activeSection, setActiveSection] = useState<'hero' | 'experience' | 'projects' | 'skills' | 'education' | 'contact'>('hero');
  const isClickScrollingRef = React.useRef(false);
  const scrollTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // 1. Lightweight requestAnimationFrame scroll listener ONLY for header backdrop
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrolled = window.scrollY > 20;
          setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    // 2. High-performance IntersectionObserver for Section Scroll-Spy (zero layout reflows)
    const sections: Array<'hero' | 'experience' | 'projects' | 'skills' | 'education' | 'contact'> = [
      'hero',
      'experience',
      'projects',
      'skills',
      'education',
      'contact',
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        if (isClickScrollingRef.current) return;

        // Find visible sections
        const visibleEntries = entries.filter((e) => e.isIntersecting);
        if (visibleEntries.length > 0) {
          visibleEntries.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          const currentId = visibleEntries[0].target.id as 'experience' | 'projects' | 'skills' | 'education' | 'contact';
          if (sections.includes(currentId)) {
            setActiveSection(currentId);
          }
        }
      },
      {
        root: null,
        rootMargin: '-20% 0px -40% 0px',
        threshold: [0.15, 0.4],
      }
    );

    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, []);

  const navLinks = [
    { id: 'rd-1', section: 'experience' as const, name: 'Experience', href: '#experience', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'rd-2', section: 'projects' as const, name: 'Projects', href: '#projects', icon: <Code2 className="w-4 h-4" /> },
    { id: 'rd-3', section: 'skills' as const, name: 'Skills', href: '#skills', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'rd-4', section: 'education' as const, name: 'Education', href: '#education', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'rd-5', section: 'contact' as const, name: 'Contact', href: '#contact', icon: <Mail className="w-4 h-4" /> },
  ];

  const mobileLinks = [
    { section: 'hero' as const, name: 'About', href: '#hero' },
    ...navLinks.map(({ section, name, href }) => ({ section, name, href })),
  ];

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

  const handleNavClick = (section: 'hero' | 'experience' | 'projects' | 'skills' | 'education' | 'contact') => {
    setActiveSection(section);
    setMobileMenuOpen(false);

    // Lock scroll spy listener while smooth scrolling completes
    isClickScrollingRef.current = true;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => {
      isClickScrollingRef.current = false;
    }, 1250);

    const element = document.getElementById(section);
    if (element) smoothScrollTo(section === 'hero' ? 0 : element);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-[padding,background-color,border-color,box-shadow] duration-300 ${
        isScrolled
          ? 'bg-fam-bg/90 backdrop-blur-md border-b border-fam-line shadow-lg py-2.5'
          : 'bg-transparent py-4 border-b border-transparent'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 md:px-6 flex items-center justify-between">
        {/* Brand Logo */}
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            smoothScrollTo(0);
          }}
          className="brand flex items-center gap-2.5 min-[400px]:gap-3 group text-fam-text focus:outline-none focus-visible:ring-2 focus-visible:ring-fam-accent rounded-lg p-1"
          aria-label="Ayush Raj Portfolio Home"
        >
          <BrandTile>
            <BrandMark anchor label="AR logo" className="w-[2.05rem] h-[2.05rem] min-[400px]:w-[2.4rem] min-[400px]:h-[2.4rem]" />
          </BrandTile>
          <span className="flex flex-col gap-1 leading-none">
            <span className="font-display font-normal text-[1.2rem] min-[400px]:text-[1.4rem] tracking-[-0.02em] whitespace-nowrap text-fam-text">
              <RollText text="Ayush " />
              <em className="italic text-fam-accent"><RollText text="Raj" from={6} /></em>
            </span>
            <RotatingRole />
          </span>
        </a>

        {/* Desktop Sliding Nav - From Uiverse.io by ilkhoeri */}
        <div className="hidden lg:flex items-center">
          <div className="wrap">
            {/* Radio 1: About */}
            <input
              type="radio"
              name="header-nav"
              id="rd-1"
              className="rd-1"
              checked={activeSection === 'hero'}
              onChange={() => handleNavClick('hero')}
            />
            <label htmlFor="rd-1" className="label" onClick={() => handleNavClick('hero')}>
              <span>About</span>
            </label>

            {/* Radio 2: Experience */}
            <input
              type="radio"
              name="header-nav"
              id="rd-2"
              className="rd-2"
              checked={activeSection === 'experience'}
              onChange={() => handleNavClick('experience')}
            />
            <label htmlFor="rd-2" className="label" onClick={() => handleNavClick('experience')}>
              <span>Experience</span>
            </label>

            {/* Radio 3: Projects */}
            <input
              type="radio"
              name="header-nav"
              id="rd-3"
              className="rd-3"
              checked={activeSection === 'projects'}
              onChange={() => handleNavClick('projects')}
            />
            <label htmlFor="rd-3" className="label" onClick={() => handleNavClick('projects')}>
              <span>Projects</span>
            </label>

            {/* Radio 4: Skills */}
            <input
              type="radio"
              name="header-nav"
              id="rd-4"
              className="rd-4"
              checked={activeSection === 'skills'}
              onChange={() => handleNavClick('skills')}
            />
            <label htmlFor="rd-4" className="label" onClick={() => handleNavClick('skills')}>
              <span>Skills</span>
            </label>

            {/* Radio 5: Contact */}
            <input
              type="radio"
              name="header-nav"
              id="rd-5"
              className="rd-5"
              checked={activeSection === 'contact'}
              onChange={() => handleNavClick('contact')}
            />
            <label htmlFor="rd-5" className="label" onClick={() => handleNavClick('contact')}>
              <span>Contact</span>
            </label>

            {/* Sliding Top/Bottom Bars and Slidebar Indicator */}
            <div className="bar" />
            <div className="slidebar" />
          </div>
        </div>

        {/* Right CTA Actions */}
        <div className="flex items-center gap-2 min-[400px]:gap-3">
          {/* Theme switch: a small sky (sun by day, red crescent by night) */}
          <div className="flex items-center">
            <ThemeToggle
              isDark={isDark}
              onToggle={onToggleTheme || (() => {})}
              size="6px"
            />
          </div>

          {/* Search: opens the command palette. The same glass tile as the
              download button beside it; from 1280px it widens into a
              field-like trigger with "Search" and the shortcut in a key chip.
              Its width never changes on hover, so the navbar stays still. */}
          <button
            type="button"
            className="Btn nav-search hidden sm:inline-flex"
            onClick={onOpenCommandPalette}
            aria-label="Search the portfolio"
            aria-keyshortcuts={SEARCH_SHORTCUT_ARIA}
            data-tip={`Search · ${SEARCH_SHORTCUT}`}
          >
            <span className="BG bg-download" aria-hidden="true" />
            <span className="svgContainer">
              <Search className="nav-search__icon w-4 h-4 text-fam-text" aria-hidden="true" />
              <span className="nav-search__label" aria-hidden="true">Search</span>
              <kbd className="nav-search__kbd" aria-hidden="true">{SEARCH_SHORTCUT}</kbd>
            </span>
          </button>

          {/* Uiverse Emerald Rotating Download/Resume Button (Gaurang7717) */}
          <a
            href="/Ayush_Raj_CV.pdf"
            download="Ayush_Raj_CV.pdf"
            className="Btn hidden sm:inline-flex"
            aria-label="Download Official Resume"
            data-tip="Download Official Resume"
          >
            <div className="BG bg-download" />
            <div className="svgContainer">
              <Download className="w-4 h-4 text-fam-text" />
            </div>
          </a>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`burger lg:hidden ${mobileMenuOpen ? 'is-open' : ''}`}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
          >
            {/* Burger lines adapted from Uiverse.io by tarantino421 */}
            <span className="burger__lines" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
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
            {mobileLinks.map((link, index) => (
              <a
                key={link.section}
                href={link.href}
                style={{ '--i': index } as React.CSSProperties}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.section);
                }}
                className={`mnav__link ${activeSection === link.section ? 'is-active' : ''}`}
                aria-current={activeSection === link.section ? 'true' : undefined}
              >
                <span className="mnav__num">{String(index + 1).padStart(2, '0')}</span>
                <span className="mnav__name">{link.name}</span>
                <span className="mnav__arrow" aria-hidden="true">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </a>
            ))}
          </nav>

          <div className="mnav__foot" style={{ '--i': mobileLinks.length } as React.CSSProperties}>
            <div className="mnav__theme">
              <span>{isDark ? 'Dark mode' : 'Light mode'}</span>
              <ThemeToggle
                isDark={isDark}
                onToggle={onToggleTheme || (() => {})}
                size="5px"
              />
            </div>
            <div className="mnav__actions">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCommandPalette();
                }}
                className="mnav__btn"
              >
                <Search className="w-4 h-4" />
                Search
              </button>
              <a
                href="/Ayush_Raj_CV.pdf"
                download="Ayush_Raj_CV.pdf"
                className="mnav__btn mnav__btn--primary"
              >
                <Download className="w-4 h-4" />
                Download CV
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

