import React, { Suspense, lazy, memo, useEffect, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { Experience } from '@/components/Experience';
import { Projects } from '@/components/Projects';
import { Skills } from '@/components/Skills';
import { Education } from '@/components/Education';
import { Contact } from '@/components/Contact';
import { Footer } from '@/components/Footer';
import { AssistantBot } from '@/components/AssistantBot';
import { AiFaceInks } from '@/components/ui/AiFace';
import { ScrollConnector } from '@/components/ui/ScrollConnector';
import { ScrollDial } from '@/components/ui/ScrollDial';
import { SplashCursor } from '@/components/ui/SplashCursor';
import { TechMarquee } from '@/components/ui/TechMarquee';
import { TooltipLayer } from '@/components/ui/Tooltip';
import { appSignals } from '@/lib/appSignals';
import { startMotion } from '@/lib/motion';
import { startOffscreenAnimations } from '@/lib/offscreenAnimations';
import { startOffscreenSections, startWarmingSections } from '@/lib/offscreenSections';
import { startPaceWatch } from '@/lib/pace';
import { startSmoothScroll } from '@/lib/smoothScroll';

// Loaded the first time it is opened (Ctrl/Cmd+K or the search button).
const CommandPalette = lazy(() =>
  import('@/components/CommandPalette').then((m) => ({ default: m.CommandPalette })),
);

// The fluid cursor is pure decoration: skip it for reduced motion and on
// touch-only screens, where there is no cursor to follow.
const showFluidCursor =
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.matchMedia('(any-pointer: fine)').matches;

// Kept outside the page so the connector measures once, not on every render.
const CONNECTOR_STOPS = [
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Toolkit' },
  { id: 'education', label: 'Education' },
  { id: 'contact', label: 'Contact' },
];

// Kept out of the page's renders, like the backdrop (App.tsx).
const PageContent = memo(function PageContent() {
  return (
    <>
      {/* Main Page Layout Container */}
      <main id="main" tabIndex={-1} className="max-w-7xl mx-auto px-4 md:px-6 relative z-10 focus:outline-none">
        <Hero />
        <TechMarquee />
        {/* One line of ink runs from Experience down to Contact */}
        <ScrollConnector stops={CONNECTOR_STOPS}>
          <Experience />
          <Projects />
          <Skills />
          <Education />
          <Contact />
        </ScrollConnector>
      </main>

      {/* Footer */}
      <Footer />

      {/* The splash dial lands here and becomes the scroll gauge */}
      <ScrollDial />
    </>
  );
});

const Fluid = memo(SplashCursor);
const Assistant = memo(AssistantBot);
const Tooltips = memo(TooltipLayer);

interface PageProps {
  /** The loading screen is gone. */
  opened: boolean;
  isDark: boolean;
  onToggleTheme: (dark: boolean) => void;
}

/** All that stands behind the loading screen, and is built behind it (App.tsx). */
const Page: React.FC<PageProps> = ({ opened, isDark, onToggleTheme }) => {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  // Keep the palette mounted after its first open so reopening is instant.
  const [paletteMounted, setPaletteMounted] = useState(false);
  useEffect(() => {
    if (commandPaletteOpen) setPaletteMounted(true);
  }, [commandPaletteOpen]);

  // Eased wheel scrolling for the whole page (see src/lib/smoothScroll.ts),
  // from the moment the loading screen opens: nothing scrolls behind it.
  useEffect(() => appSignals.start('splash-reveal', startSmoothScroll), []);
  // Where the page cannot keep up with a scroll, less of it moves.
  useEffect(() => appSignals.start('splash-reveal', startPaceWatch), []);

  // Sections further down are made ready while nothing else goes on, after the
  // opening and after every change of theme.
  useEffect(() => (opened ? startWarmingSections() : undefined), [opened, isDark]);

  // Set up behind the loading screen, as soon as every section stands, so that
  // none of it falls into the opening. Sections far off screen stop rendering
  // until they come near, and loops in them pause, so each scroll frame stays
  // cheap; headings further down wait to be reached.
  useEffect(() => appSignals.start('page-built', startOffscreenSections), []);
  useEffect(() => appSignals.start('page-built', startOffscreenAnimations), []);
  useEffect(() => appSignals.start('page-built', startMotion), []);
  useEffect(() => appSignals.emit('page-mounted'), []);

  // Keyboard shortcut listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      {/* React Bits: Optimized Hardware-Accelerated Fluid Splash Cursor */}
      {showFluidCursor && <Fluid />}

      <AiFaceInks />

      {/* Global Navbar with the sky theme switch */}
      <Navbar
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
      />

      <PageContent />

      {/* Portfolio assistant (Gemini via /api/chat), shown once the splash is gone */}
      <Assistant hidden={!opened} />
      <Tooltips />

      {/* Global Command Palette Modal */}
      {paletteMounted && (
        <Suspense fallback={null}>
        <CommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />
        </Suspense>
      )}
    </>
  );
};

export default Page;
