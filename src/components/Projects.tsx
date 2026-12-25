import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { createPortal, flushSync } from 'react-dom';
import { motion, AnimatePresence, useDragControls, useInView, useReducedMotion, type Variants, type PanInfo } from 'framer-motion';
import { EASE_OUT } from '@/lib/motionVariants';
import { Github, Check, ArrowUpRight, ArrowLeft, ArrowRight, AlertTriangle, ShieldCheck, Cpu, Copy, Layers, Maximize2, BookOpen, ExternalLink, Smartphone, LayoutGrid, Building2, Bot, Code2, Sparkles, Workflow } from 'lucide-react';
import { GlassIcons, GlassIconsItem } from '@/components/ui/glass-icons';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { CloseButton } from '@/components/ui/CloseButton';
import { CardScene, HowItWorks } from '@/components/ui/ProjectScene';
import { askAssistant } from '@/lib/assistant';
import { onShowProject } from '@/lib/projectLink';
import { smoothScrollTo } from '@/lib/smoothScroll';
import { PROJECTS, type ProjectCaseStudy, type ProjectCategory } from '@/data/projects';

/** Opens the assistant with this project's question already asked. */
const askAbout = (project: ProjectCaseStudy) => askAssistant({ question: `Tell me about the ${project.title} project.` });

interface ProjectCardProps {
  project: ProjectCaseStudy;
  /** A row of its own: the description and the facts too, and from 1024px the
      scene stands beside the text. */
  wide: boolean;
  /** Wide cards take turns with the scene on the left and on the right. */
  flip: boolean;
  /** Right-hand cards play a little slower, so a pair never ticks together. */
  offbeat: boolean;
  /** `from` is the control that opened it: the dialog grows out of its card. */
  onOpenModal: (project: ProjectCaseStudy, from?: HTMLElement) => void;
}

// -------------------------------------------------------------
// Project card: a SpotlightCard (pointer light + edge ring, framer-motion
// lift/tilt). On top the project acts out how it works (ProjectScene); below
// it are the meta line, serif title, what it does, tag chips and the actions,
// with "Ask AI" first: it opens the assistant on this project.
// -------------------------------------------------------------
const ProjectCard: React.FC<ProjectCardProps> = React.memo(({ project, wide, flip, offbeat, onOpenModal }) => {
  const meta = project.company && project.company !== project.category
    ? `${project.category} · ${project.company}`
    : project.category;
  const features = wide ? project.features : project.features.slice(0, 3);
  return (
    <SpotlightCard as="article" tilt={wide ? 1.5 : 3} reveal={false} className="h-full">
      <div className={`pc ${wide ? 'pc--wide' : ''} ${wide && flip ? 'pc--flip' : ''}`}>
        <div className="pc-side">
          <CardScene id={project.id} flow={project.flow} offbeat={offbeat} />
          {wide && (
            <dl className="pc-facts">
              {project.metrics.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className={`pc-body flex flex-col flex-1 min-w-0 p-6 gap-5 ${wide ? 'md:p-8 lg:p-10' : 'md:p-7'}`}>
          {/* The number has a column of its own, so a long title never runs under it. */}
          <div className="pc-top">
            <div>
            <p className="pc-meta">
              <span>{meta}</span>
              {project.isProduction && (
                <span className="pc-meta__live">
                  <span className="pc-live" aria-hidden="true" />
                  Production
                </span>
              )}
            </p>
            <h3 className={`font-display text-balance leading-[1.05] tracking-[-0.025em] text-fam-text ${wide ? 'text-[1.9rem] md:text-[2.4rem] lg:text-[2.75rem]' : 'text-[1.75rem] md:text-[2.1rem]'}`}>
              <button type="button" onClick={(e) => onOpenModal(project, e.currentTarget)} className="pc-open">
                {project.title}
              </button>
            </h3>
            </div>
            <span className="spot-numeral" aria-hidden="true">{project.indexNum}</span>
            <p className="pc-sub">{project.subtitle}</p>
          </div>

          {wide && <p className="pc-story">{project.description}</p>}

          <ul className="pc-feats">
            {features.map((feature) => (
              <li key={feature}>
                <Check aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>

          <ul className="flex flex-wrap gap-1.5">
            {project.tags.slice(0, 5).map((t) => (
              <li key={t} className="spot-chip">{t}</li>
            ))}
            {project.tags.length > 5 && <li className="spot-chip">+{project.tags.length - 5}</li>}
          </ul>

          <div className="pc-foot mt-auto">
          <div className="pc-actions flex items-center gap-2">
            <GlassButton icon={<Sparkles />} onClick={() => askAbout(project)} aria-label={`Ask AI about ${project.title}`}>Ask AI</GlassButton>
            <GlassButton icon={<Maximize2 />} onClick={(e) => onOpenModal(project, e.currentTarget)} aria-label={`More info about ${project.title}`}>More info</GlassButton>
            {project.liveUrl && (
              <GlassButton icon={<ExternalLink />} does="out" href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={`Live demo of ${project.title}`} data-tip="Live demo" />
            )}
            <GlassButton icon={<Github />} href={project.github} target="_blank" rel="noreferrer" aria-label="GitHub repository" data-tip="GitHub repository" />
            {/* The corner arrow opens the same details as More info. */}
            <GlassButton
              className="pc-arrow ml-auto"
              icon={<ArrowUpRight />}
              onClick={(e) => onOpenModal(project, e.currentTarget)}
              aria-label={`Open details for ${project.title}`}
              data-tip="Project details"
            />
          </div>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
});
ProjectCard.displayName = 'ProjectCard';

// -------------------------------------------------------------
// Detailed Project Modal Dialog
//
// On wider screens it grows out of the card that opened it and shrinks back
// into it on close, after 21st "Morphing Dialog" from Motion Primitives: it
// starts at the card's place and width (one scale, so nothing stretches) and
// settles on a quick spring with almost no bounce, measured by how long it
// looks (visualDuration). The sections rise one after another as it lands.
// Closing is quicker: the contents fade first, then the clean panel glides
// back to the card and fades into it. The arrow keys and the two buttons at
// the end move on to the next project in the list; it then closes into that
// project's card. On phones it is a bottom sheet that
// slides up, and down again; drag its header down to close it. Only opacity
// and transforms move (the backdrop's blur is fixed in CSS and fades with
// it), so it stays smooth on slower devices.
// -------------------------------------------------------------
/** Where the dialog comes from and goes back to, fixed when it opens/closes. */
type From =
  | { kind: 'card'; x: number; y: number; s: number; r: number }
  | { kind: 'sheet'; vh: number }
  | { kind: 'fade' };

const SHEET_MQ = '(max-width: 639.98px)';
const PANEL_MAX_W = 768; // max-w-3xl
const PANEL_RADIUS = 16;

/** Measures the card around `el` against the dialog's final place. */
const fromCard = (el: HTMLElement | null): From => {
  if (window.matchMedia(SHEET_MQ).matches) return { kind: 'sheet', vh: window.innerHeight };
  const card = el?.closest('article');
  if (!card) return { kind: 'fade' };
  const box = card.getBoundingClientRect();
  // The dialog sits centred, as wide as the screen allows (24px padding).
  const panelW = Math.min(window.innerWidth - 48, PANEL_MAX_W);
  const s = Math.min(1, Math.max(0.3, box.width / panelW));
  const cardRadius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || PANEL_RADIUS;
  return {
    kind: 'card',
    x: box.left + box.width / 2 - window.innerWidth / 2,
    y: box.top + box.height / 2 - window.innerHeight / 2,
    s,
    r: cardRadius / s,
  };
};

const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
const EASE_IN = [0.32, 0, 0.67, 0] as const;
const scrimV: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.26, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: 0.28, ease: EASE_IN_OUT, delay: 0.04 } },
};
const panelV: Variants = {
  hidden: (f: From) =>
    f.kind === 'card'
      ? { opacity: 0, x: f.x, y: f.y, scale: f.s, borderRadius: f.r }
      : f.kind === 'sheet'
        ? { opacity: 0, y: f.vh }
        : { opacity: 0, y: 24, scale: 0.96 },
  show: (f: From) => ({
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    ...(f.kind === 'card' ? { borderRadius: PANEL_RADIUS } : {}),
    transition: {
      type: 'spring',
      bounce: f.kind === 'sheet' ? 0 : 0.1,
      visualDuration: f.kind === 'sheet' ? 0.36 : 0.42,
      opacity: { duration: f.kind === 'sheet' ? 0.12 : 0.16, ease: 'linear' },
      borderRadius: { duration: 0.3, ease: EASE_OUT },
      delayChildren: f.kind === 'sheet' ? 0.12 : 0.16,
      staggerChildren: 0.035,
    },
  }),
  exit: (f: From) =>
    f.kind === 'card'
      ? {
          opacity: 0,
          x: f.x,
          y: f.y,
          scale: f.s,
          borderRadius: f.r,
          transition: { duration: 0.3, ease: EASE_IN_OUT, opacity: { duration: 0.12, delay: 0.18, ease: 'linear' } },
        }
      : f.kind === 'sheet'
        ? { y: f.vh, transition: { duration: 0.28, ease: EASE_IN } }
        : { opacity: 0, y: 16, scale: 0.97, transition: { duration: 0.2, ease: EASE_IN } },
};
const pmItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: 0.1, ease: 'linear' } },
};
const pmGroup: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};
/** Another project comes in from the side it lies on (-1 before, 1 after). */
const pmSwap: Variants = {
  hidden: (way: number) => ({ opacity: 0, transform: `translateX(${way * 28}px)` }),
  show: { opacity: 1, transform: 'translateX(0px)', transition: { duration: 0.38, ease: EASE_OUT } },
};

const ProjectDetailModal: React.FC<{
  project: ProjectCaseStudy | null;
  /** The projects on the page, in order, to move through. */
  list: ProjectCaseStudy[];
  from: From;
  onMove: (project: ProjectCaseStudy) => void;
  onClose: () => void;
}> = ({ project, list, from, onMove, onClose }) => {
  const [copied, setCopied] = useState(false);
  const reduce = useReducedMotion();
  // Which way the last move went; 0 while the project it opened with shows.
  const [way, setWay] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragControls = useDragControls();
  const isOpen = project !== null;
  const isSheet = from.kind === 'sheet';

  const place = project ? list.indexOf(project) : -1;
  const many = list.length > 1 && place >= 0;
  const previous = many ? list[(place + list.length - 1) % list.length] : null;
  const following = many ? list[(place + 1) % list.length] : null;
  const move = useCallback((to: ProjectCaseStudy | null, direction: number) => {
    if (!to) return;
    setWay(direction);
    setCopied(false);
    onMove(to);
  }, [onMove]);
  useEffect(() => {
    if (!isOpen) setWay(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        if (e.key === 'ArrowLeft') move(previous, -1);
        else move(following, 1);
        return;
      }
      // Keep Tab inside the dialog while it is open.
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, move, previous, following]);

  // The page behind does not scroll, and its scenes stand still (index.css).
  useEffect(() => {
    if (!isOpen) return undefined;
    document.body.style.overflow = 'hidden';
    document.documentElement.classList.add('has-project-dialog');
    return () => {
      document.body.style.overflow = 'unset';
      document.documentElement.classList.remove('has-project-dialog');
    };
  }, [isOpen]);

  // Focus starts on the close button when the dialog opens.
  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  // The sheet follows a drag that starts on its header (not on its buttons),
  // so the body still scrolls by touch; pulled far or flicked, it closes.
  const startDrag = (e: React.PointerEvent) => {
    if (!isSheet || (e.target as HTMLElement).closest('button, a')) return;
    dragControls.start(e);
  };
  const endDrag = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 650) onClose();
  };

  const handleCopyClone = () => {
    if (!project) return;
    const targetClone = project.cloneUrl || (project.github.endsWith('.git') ? project.github : `${project.github}.git`);
    navigator.clipboard.writeText(`git clone ${targetClone}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return createPortal(
    <AnimatePresence custom={from}>
      {project && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-6">
          <motion.div
            variants={scrimV}
            initial="hidden"
            animate="show"
            exit="exit"
            onClick={onClose}
            className="fixed inset-0 project-modal-scrim"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`pm-title-${project.id}`}
            custom={from}
            variants={panelV}
            initial="hidden"
            animate="show"
            exit="exit"
            drag={isSheet ? 'y' : false}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.75 }}
            onDragEnd={endDrag}
            style={{ willChange: 'transform, opacity' }}
            className="project-modal relative w-full max-w-3xl overflow-hidden z-10"
          >
          {/* Modal Header */}
          <div className="pm-head p-6 sm:p-8 flex items-start justify-between gap-4" onPointerDown={startDrag}>
            <span className="pm-grab" aria-hidden="true" />
            <motion.div variants={pmItem} aria-live="polite">
              <motion.div key={project.id} custom={reduce ? 0 : way} variants={pmSwap} initial={way ? 'hidden' : false} animate="show" className="space-y-2">
                <p className="pm-muted font-mono text-[11px] uppercase tracking-[0.14em]">
                  <span className="pm-accent mr-2 tabular-nums">{project.indexNum}</span>
                  {project.category}
                  {project.isProduction && <span className="pm-accent ml-3">Production</span>}
                </p>
                <h3 id={`pm-title-${project.id}`} className="pm-title text-2xl sm:text-3xl font-display font-medium">
                  {project.title}
                </h3>
                <p className="pm-muted text-sm">
                  {project.subtitle}
                </p>
              </motion.div>
            </motion.div>

            <CloseButton ref={closeRef} label="Close project details" tip="Close" hint delay={0.2} onClick={onClose} />
          </div>

          {/* Modal Content */}
          {/* Keyed by project: the next one starts at the top. */}
          <motion.div
            key={project.id}
            custom={reduce ? 0 : way}
            variants={way ? pmSwap : pmGroup}
            {...(way ? { initial: 'hidden', animate: 'show' } : {})}
            className="pm-body p-5 sm:p-8 space-y-6"
            data-lenis-prevent
          >
            {/* The scene, with its steps written out */}
            <motion.section variants={pmItem} className="space-y-3">
              <h4 className="pm-muted text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Workflow className="pm-accent w-4 h-4" aria-hidden="true" />
                How it works
              </h4>
              <HowItWorks id={project.id} flow={project.flow} />
            </motion.section>

            {/* Key Metrics Grid */}
            <motion.div variants={pmGroup} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {project.metrics.map((metric, i) => (
                <motion.div key={i} variants={pmItem} className="pm-tile p-3 rounded-xl text-center space-y-1">
                  <div className="pm-muted text-xs font-mono uppercase">{metric.label}</div>
                  <div className="pm-text text-sm sm:text-[0.95rem] font-semibold leading-snug">{metric.value}</div>
                </motion.div>
              ))}
            </motion.div>

            {/* Architecture Overview */}
            <motion.div variants={pmItem} className="space-y-2">
              <div className="pm-muted text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="pm-accent w-4 h-4" />
                <span>Overview</span>
              </div>
              <p className="pm-text text-sm leading-relaxed">
                {project.description}
              </p>
            </motion.div>

            {/* Problem & Engineering Solution */}
            <motion.div variants={pmGroup} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <motion.div variants={pmItem} className="pm-problem p-4 rounded-xl space-y-2">
                <div className="pm-problem-label flex items-center gap-2 text-xs font-mono font-bold uppercase">
                  <AlertTriangle className="w-4 h-4" />
                  <span>The problem</span>
                </div>
                <p className="pm-text text-xs leading-relaxed">
                  {project.problem}
                </p>
              </motion.div>

              <motion.div variants={pmItem} className="pm-built p-4 rounded-xl space-y-2">
                <div className="pm-accent flex items-center gap-2 text-xs font-mono font-bold uppercase">
                  <ShieldCheck className="w-4 h-4" />
                  <span>What I built</span>
                </div>
                <p className="pm-text text-xs leading-relaxed">
                  {project.solution}
                </p>
              </motion.div>
            </motion.div>

            {/* Key Technical Features */}
            <motion.div variants={pmItem} className="space-y-3">
              <div className="pm-muted text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="pm-accent w-4 h-4" />
                <span>Key features</span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {project.features.map((feat, i) => (
                  <li key={i} className="pm-tile pm-text flex items-start gap-2.5 p-2 rounded-lg text-xs">
                    <Check className="pm-accent w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Engineering Contribution */}
            <motion.div variants={pmItem} className="pm-tile pm-text p-4 rounded-xl text-xs space-y-1">
              <span className="pm-accent font-mono font-semibold uppercase tracking-wider block">My role:</span>
              <p className="leading-relaxed">{project.contribution}</p>
            </motion.div>

            {/* Technology Tags */}
            <motion.div variants={pmItem} className="pm-rule space-y-2 pt-2 border-t">
              <div className="pm-muted text-xs font-mono font-semibold uppercase tracking-wider">
                Technology Stack
              </div>
              <div className="flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="pm-tile pm-text px-3 py-1 text-xs font-mono rounded-lg"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>

            {previous && following && (
              <motion.nav variants={pmItem} className="pm-nav" aria-label="Other projects">
                <GlassButton icon={<ArrowLeft />} does="left" onClick={() => move(previous, -1)}>
                  <small>Previous</small><b>{previous.title}</b>
                </GlassButton>
                <GlassButton atEnd icon={<ArrowRight />} does="right" onClick={() => move(following, 1)}>
                  <small>Next</small><b>{following.title}</b>
                </GlassButton>
              </motion.nav>
            )}
          </motion.div>

          {/* Modal Footer Actions */}
          {/* "Ask AI" always in reach, however far the body is scrolled. On
              phones it has the first row to itself and the rest share one. */}
          <motion.div variants={pmItem} className="pm-foot p-4 sm:px-8 sm:py-5">
            <GlassButton
              icon={<Sparkles />}
              onClick={() => {
                onClose();
                askAbout(project);
              }}
              className="pm-foot__ask"
            >
              Ask AI about this project
            </GlassButton>
            <GlassButton icon={<Github />} href={project.github} target="_blank" rel="noreferrer">GitHub</GlassButton>
            {project.liveUrl && (
              <GlassButton icon={<ExternalLink />} does="out" href={project.liveUrl} target="_blank" rel="noreferrer">Live demo</GlassButton>
            )}
            <GlassButton icon={copied ? <Check /> : <Copy />} on={copied} onClick={handleCopyClone} aria-label="Copy git clone command">
              <span aria-live="polite">{copied ? 'Copied!' : 'Copy clone'}</span>
            </GlassButton>
          </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

// A project with much to tell has a row to itself, the others stand two to a
// row. One that would be left alone in its row takes all of it as well.
const layOut = (projects: ProjectCaseStudy[]) => {
  let column = 0;
  let wides = 0;
  return projects.map((project, i) => {
    const alone = column === 0 && (i === projects.length - 1 || projects[i + 1].featured === true);
    const wide = project.featured === true || alone;
    const placed = { project, wide, flip: wide && wides % 2 === 1, column: wide ? 0 : column };
    if (wide) wides += 1;
    else column = 1 - column;
    return placed;
  });
};

// A card rises as it comes into view, the right one of a pair just after the
// left. Transform strings, so it plays on the GPU while the page scrolls on.
const cardRise: Variants = {
  hidden: { opacity: 0, transform: 'translateY(32px)' },
  show: (column: number) => ({
    opacity: 1,
    transform: 'translateY(0px)',
    transition: { duration: 0.7, ease: EASE_OUT, delay: column * 0.09 },
    // A card that has landed no longer needs a layer of its own.
    transitionEnd: { transform: 'none' },
  }),
};
const cardFade: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.3 } } };

// Not `whileInView`: framer-motion 11 goes on watching an element after it is
// gone. A card that a filter removed just as it came into view was then
// animated without its element, and that error stopped every animation on the
// page. useInView stops with the component.
const RiseIn: React.FC<{ column: number; children: React.ReactNode }> = ({ column, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.1 });
  const reduce = useReducedMotion();
  return (
    <motion.div
      ref={ref}
      className="h-full"
      custom={column}
      variants={reduce ? cardFade : cardRise}
      initial="hidden"
      animate={inView ? 'show' : 'hidden'}
    >
      {children}
    </motion.div>
  );
};

const placesIn = (grid: HTMLElement | null) =>
  new Map([...(grid?.querySelectorAll<HTMLElement>('[data-project]') ?? [])].map((card) => [card, card.getBoundingClientRect()] as const));

const countOf = (category: ProjectCategory) => PROJECTS.filter((p) => p.category === category).length;

export const Projects: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<'All' | ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
  const [modalFrom, setModalFrom] = useState<From>({ kind: 'fade' });
  const opener = useRef<HTMLElement | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const before = useRef(new Map<HTMLElement, DOMRect>());
  const reduce = useReducedMotion();

  // A filter moves the cards that stay: each glides from where it was to its
  // new place. Not framer-motion's `layout`: next to AnimatePresence it still
  // reports on cards that have left, which puts the old list back in place of
  // the next one (after a filter with a single card, "All" showed that card).
  const pick = useCallback((filter: 'All' | ProjectCategory) => {
    before.current = placesIn(grid.current);
    setActiveFilter(filter);
  }, []);
  useLayoutEffect(() => {
    const was = before.current;
    before.current = new Map();
    if (reduce || !was.size) return;
    placesIn(grid.current).forEach((to, card) => {
      const from = was.get(card);
      if (!from) return;
      const x = from.left - to.left;
      const y = from.top - to.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
      card.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0px, 0px)' }],
        { duration: 480, easing: `cubic-bezier(${EASE_OUT.join(', ')})` },
      );
    });
  }, [activeFilter, reduce]);

  const shown = useMemo(
    () => (activeFilter === 'All' ? PROJECTS : PROJECTS.filter((p) => p.category === activeFilter)),
    [activeFilter],
  );
  const cards = useMemo(() => layOut(shown), [shown]);

  // Named somewhere else on the page (a tool, a line of work history): its card
  // comes on screen, out of a filter if need be, and lights up once.
  useEffect(
    () =>
      onShowProject((id) => {
        flushSync(() => setActiveFilter('All'));
        const card = grid.current?.querySelector<HTMLElement>(`[data-project="${id}"]:not([data-motion-pop-id])`);
        if (!card) return;
        smoothScrollTo(card, -112);
        card.querySelector<HTMLElement>('.pc-open')?.focus({ preventScroll: true });
        card.toggleAttribute('data-called', true);
        window.setTimeout(() => card.toggleAttribute('data-called', false), 2600);
      }),
    [],
  );

  // The dialog grows out of the card whose control opened it, and goes back
  // into it (measured again on close, in case anything moved); focus returns
  // to that control.
  const openModal = useCallback((project: ProjectCaseStudy, from?: HTMLElement) => {
    opener.current = from ?? null;
    setModalFrom(fromCard(opener.current));
    setSelectedProject(project);
  }, []);
  // Moved on to another project: that one's card takes the dialog back.
  const moveModal = useCallback((project: ProjectCaseStudy) => {
    opener.current = document.querySelector<HTMLElement>(`[data-project="${project.id}"] .pc-open`);
    setSelectedProject(project);
  }, []);
  const closeModal = useCallback(() => {
    // Its card may be far from the one that was clicked: bring it on screen
    // first, behind the scrim.
    const card = opener.current?.closest('article');
    if (card) {
      const box = card.getBoundingClientRect();
      if (box.bottom < 80 || box.top > window.innerHeight - 80) {
        card.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    }
    setModalFrom(fromCard(opener.current));
    setSelectedProject(null);
    opener.current?.focus({ preventScroll: true });
  }, []);

  const glassItems: GlassIconsItem[] = [
    {
      icon: <LayoutGrid className="w-6 h-6 text-fam-text" />,
      color: 'slate',
      label: 'All',
      count: PROJECTS.length,
      active: activeFilter === 'All',
      onClick: () => pick('All')
    },
    {
      icon: <Building2 className="w-6 h-6 text-fam-text" />,
      color: 'blue',
      label: 'aNquest',
      count: countOf('aNquest Media'),
      active: activeFilter === 'aNquest Media',
      onClick: () => pick('aNquest Media')
    },
    {
      icon: <Layers className="w-6 h-6 text-fam-text" />,
      color: 'purple',
      label: 'Full Stack',
      count: countOf('Full Stack'),
      active: activeFilter === 'Full Stack',
      onClick: () => pick('Full Stack')
    },
    {
      icon: <Bot className="w-6 h-6 text-fam-text" />,
      color: 'green',
      label: 'Automation',
      count: countOf('Automation'),
      active: activeFilter === 'Automation',
      onClick: () => pick('Automation')
    },
    {
      icon: <Smartphone className="w-6 h-6 text-fam-text" />,
      color: 'indigo',
      label: 'Mobile',
      count: countOf('Mobile App'),
      active: activeFilter === 'Mobile App',
      onClick: () => pick('Mobile App')
    },
    {
      icon: <Code2 className="w-6 h-6 text-fam-text" />,
      color: 'orange',
      label: 'Frontend',
      count: countOf('Frontend'),
      active: activeFilter === 'Frontend',
      onClick: () => pick('Frontend')
    }
  ];

  return (
    <section id="projects" className="py-12 md:py-16 border-t border-fam-line relative">

      <div className="space-y-8 md:space-y-10">
        {/* Section Header */}
        <SectionHeader
          index="02"
          label="12 projects · work and personal"
          icon={<BookOpen />}
          lead="Things I've"
          accent="Built"
          aside={
          <CreepyButton
            href="https://github.com/ThakurAyushRaj"
            target="_blank"
            rel="noreferrer"
            variant="ghost"
            className="w-max shrink-0 whitespace-nowrap text-xs font-mono"
            coverClassName="px-5 py-3"
          >
            <Github className="w-4 h-4" />
            <span>View All GitHub Repos</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </CreepyButton>
          }
          ask="Which AI projects has he built?"
        >
          Products I work on at <strong className="text-fam-text font-semibold">aNquest Media</strong>, plus my own projects: web apps, mobile apps, calling and WhatsApp integrations, and bots.
        </SectionHeader>

        {/* Filters, each with how many projects it holds */}
        <div className="w-full">
          <GlassIcons items={glassItems} labelled />
          <p className="sr-only" aria-live="polite">
            Showing {shown.length} of {PROJECTS.length} projects
          </p>
        </div>

        <div ref={grid} className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          <AnimatePresence mode="popLayout">
            {cards.map(({ project, wide, flip, column }) => (
              // The outer box moves when a filter changes the grid and fades
              // when it leaves; the inner one plays the entrance.
              <motion.div
                key={project.id}
                data-project={project.id}
                data-stop={column === 0 ? 44 : undefined}
                exit={{ opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
                className={wide ? 'md:col-span-2' : undefined}
              >
                <RiseIn column={column}>
                  <ProjectCard project={project} wide={wide} flip={flip} offbeat={column === 1} onOpenModal={openModal} />
                </RiseIn>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* The details, in a dialog */}
      <ProjectDetailModal
        project={selectedProject}
        list={shown}
        from={modalFrom}
        onMove={moveModal}
        onClose={closeModal}
      />
    </section>
  );
};

