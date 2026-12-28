import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { createPortal, flushSync } from 'react-dom';
import { motion, AnimatePresence, useAnimationControls, useDragControls, useInView, useReducedMotion, type Variants, type PanInfo } from 'framer-motion';
import { EASE_OUT } from '@/lib/motionVariants';
import { berthOf, useCardFlight, type Berth } from '@/lib/cardFlight';
import { Github, Link2, Lock, Check, ArrowUpRight, ArrowLeft, ArrowRight, AlertTriangle, ShieldCheck, Copy, Layers, Maximize2, BookOpen, ExternalLink, Smartphone, LayoutGrid, Building2, Bot, Code2, Sparkles, Workflow } from 'lucide-react';
import { GlassIcons, GlassIconsItem } from '@/components/ui/glass-icons';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { CloseButton } from '@/components/ui/CloseButton';
import { Nib } from '@/components/ui/Nib';
import { ReadLine } from '@/components/ui/ReadLine';
import { CardScene, HowItWorks } from '@/components/ui/ProjectScene';
import { AreaBadges, ProjectAreas } from '@/components/ui/ProjectAreas';
import { askAssistant } from '@/lib/assistant';
import { appSignals } from '@/lib/appSignals';
import { addressedProject, onShowProject } from '@/lib/projectLink';
import { glideBox, holdPage, smoothScrollTo } from '@/lib/smoothScroll';
import { noteMotion } from '@/lib/viewport';
import { PROJECTS, type ProjectCaseStudy, type ProjectCategory } from '@/data/projects';
import { SITE_TITLE, SITE_URL, projectPath, projectTitle } from '@/data/site';

/** Opens the assistant with this project's question already asked. */
const askAbout = (project: ProjectCaseStudy) => askAssistant({ question: `Explain the ${project.title} project: what is in it, and what did Ayush do?` });

/** In place of a GitHub button, which would lead nowhere. */
const PrivateCode: React.FC<{ project: ProjectCaseStudy }> = ({ project }) =>
  !project.github && project.category === 'aNquest Media' ? <span className="code-private"><Lock aria-hidden="true" />Private company code</span> : null;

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
  const features = wide ? project.features : project.features.slice(0, 4);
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
              <PrivateCode project={project} />
            </p>
            <h3 className={`font-display text-balance leading-[1.05] tracking-[-0.025em] text-fam-text ${wide ? 'text-[1.9rem] md:text-[2.4rem] lg:text-[2.75rem]' : 'text-[1.75rem] md:text-[2.1rem]'}`}>
              {/* A link, so that it can be copied, or opened in a tab of its own. */}
              <a
                href={projectPath(project.id)}
                draggable={false}
                className="pc-open"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onOpenModal(project, e.currentTarget);
                }}
              >
                {project.title}
              </a>
            </h3>
            </div>
            <span className="spot-numeral" aria-hidden="true">{project.indexNum}</span>
            <p className="pc-sub">{project.subtitle}</p>
          </div>

          {wide && <p className="pc-story">{project.description}</p>}

          <div className="pc-mine">
            <p><span>My part</span><b>{project.share}</b></p>
            <p>{project.contribution}</p>
          </div>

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
            {project.github && (
              <GlassButton icon={<Github />} href={project.github} target="_blank" rel="noreferrer" aria-label={`Code of ${project.title} on GitHub`} data-tip="Code on GitHub" />
            )}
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
// The card that was clicked opens like a pair of doors and the dialog comes out
// of it; on close the doors shut over it again (lib/cardFlight.ts). Its row and
// its sections rise one after another as it lands. The arrow keys and the two
// buttons at the end move on to the next project in the list; it then closes
// into that project's card. On phones it is a bottom sheet: drag its header down
// to close it. Only opacity and transforms move, so it stays smooth on slower
// devices.
// -------------------------------------------------------------
const SHEET_MQ = '(max-width: 639.98px)';

const pmSheet: Variants = {
  hidden: {},
  show: (still: boolean) => ({ transition: { delayChildren: still ? 0 : 0.44, staggerChildren: still ? 0 : 0.03 } }),
};
// Transform strings, which play on the GPU.
const pmBar: Variants = {
  hidden: { opacity: 0, transform: 'translateY(-12px)' },
  show: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.4, ease: EASE_OUT }, transitionEnd: { transform: 'none' } },
};
const pmItem: Variants = {
  hidden: { opacity: 0, transform: 'translateY(26px)' },
  show: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.5, ease: EASE_OUT }, transitionEnd: { transform: 'none' } },
};
/** After a move to another project all of it slides (pmSwap); reduced motion only fades. */
const pmItemCalm: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3, ease: EASE_OUT } },
};
const pmGroup: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035 } },
};
/** Another project comes in from the side it lies on (-1 before, 1 after). */
const pmSwap: Variants = {
  hidden: (way: number) => ({ opacity: 0, transform: `translateX(${way * 28}px)` }),
  show: { opacity: 1, transform: 'translateX(0px)', transition: { duration: 0.38, ease: EASE_OUT } },
};

interface ProjectDialogProps {
  project: ProjectCaseStudy;
  /** The projects on the page, in order, to move through. */
  list: ProjectCaseStudy[];
  /** The card it comes out of, and later the one it goes back to. */
  berth: React.RefObject<Berth | null>;
  onMove: (project: ProjectCaseStudy) => void;
  onClose: () => void;
}

const ProjectDialog: React.FC<ProjectDialogProps> = ({ project, list, berth, onMove, onClose }) => {
  const [copied, setCopied] = useState<'clone' | 'link' | null>(null);
  const reduce = useReducedMotion();
  // Its row and sections come in with the doors.
  const contents = useAnimationControls();
  const showContents = useCallback(() => void contents.start('show'), [contents]);
  // Open until it is closed; it stays mounted until it is back in its card.
  const [isSheet] = useState(() => window.matchMedia(SHEET_MQ).matches);
  const { isPresent: isOpen, flyRef, scrimRef, pull } = useCardFlight(berth, !!reduce, showContents);
  // Which way the last move went; 0 while the project it opened with shows.
  const [way, setWay] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const item = way || reduce ? pmItemCalm : pmItem;

  const place = list.indexOf(project);
  const many = list.length > 1 && place >= 0;
  const previous = many ? list[(place + list.length - 1) % list.length] : null;
  const following = many ? list[(place + 1) % list.length] : null;
  const move = useCallback((to: ProjectCaseStudy | null, direction: number) => {
    if (!to) return;
    setWay(direction);
    setCopied(null);
    onMove(to);
  }, [onMove]);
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
      // The keys that scroll move the text, wherever in the dialog the focus is.
      const body = bodyRef.current;
      const onControl = e.key === ' ' && (e.target as Element).closest('button, a');
      if (body && !onControl && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const leaf = body.clientHeight * 0.88;
        const by = { ArrowDown: 56, ArrowUp: -56, PageDown: leaf, PageUp: -leaf, ' ': e.shiftKey ? -leaf : leaf, Home: -body.scrollHeight, End: body.scrollHeight }[e.key];
        if (by) {
          e.preventDefault();
          body.scrollBy({ top: by, behavior: reduce || e.repeat ? 'auto' : 'smooth' });
          return;
        }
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
  }, [isOpen, onClose, move, previous, following, reduce]);

  // The page behind does not scroll, and its scenes stand still (index.css).
  useEffect(() => {
    if (!isOpen) return undefined;
    const letGo = holdPage([scrimRef.current, barRef.current]);
    document.documentElement.classList.add('has-project-dialog');
    return () => {
      letGo();
      document.documentElement.classList.remove('has-project-dialog');
    };
  }, [isOpen, scrimRef]);

  // The large title scrolls away with the rest; then the row above names the
  // project (data-past, "Project detail dialog" in index.css).
  const { id } = project;
  useEffect(() => {
    const sheet = bodyRef.current?.parentElement;
    const title = bodyRef.current?.querySelector('h3');
    if (!sheet || !title) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => sheet.toggleAttribute('data-past', !entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0)),
      { root: bodyRef.current },
    );
    observer.observe(title);
    return () => observer.disconnect();
  }, [id]);

  // It scrolls as the page does (keyed by project, so for each anew).
  useEffect(() => (bodyRef.current ? glideBox(bodyRef.current) : undefined), [id]);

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
    if (info.offset.y <= 110 && info.velocity.y <= 650) return;
    // It leaves from where it was let go, not from on its way back up.
    pull.stop();
    onClose();
  };

  const copy = (what: 'clone' | 'link', text: string) => {
    void navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  };
  // On a phone it goes straight to WhatsApp and the rest, as any link does.
  const share = () => {
    const url = SITE_URL + projectPath(project.id);
    if (isSheet && 'share' in navigator) navigator.share({ title: projectTitle(project.title), url }).catch(() => { /* not sent after all */ });
    else copy('link', url);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
      <div ref={scrimRef} onClick={onClose} className="fixed inset-0 project-modal-scrim" />

      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`pm-title-${project.id}`}
        drag={isSheet ? 'y' : false}
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.75 }}
        onDragEnd={endDrag}
        style={{ y: pull }}
        className="project-modal"
      >
        <div ref={flyRef} className="pm-fly">
          <span className="pm-shade" aria-hidden="true" />
          <span className="pm-paper" aria-hidden="true"><i /></span>
          <motion.div variants={pmSheet} custom={!!reduce} initial="hidden" animate={contents} className="pm-sheet">
            {/* One slim row for everything that has to stay in reach. */}
            <motion.div ref={barRef} variants={reduce ? undefined : pmBar} className="pm-bar" onPointerDown={startDrag}>
              <span className="pm-grab" aria-hidden="true" />
              <p className="pm-bar__at" aria-hidden="true">
                <b>{project.indexNum}</b><span className="pm-bar__of">/ {PROJECTS.length}</span>
                <span className="pm-bar__title">{project.title}</span>
              </p>
              <span className="sr-only" aria-live="polite">{way ? project.title : ''}</span>
              <div className="pm-bar__does">
                <GlassButton
                  size="sm"
                  icon={<Sparkles />}
                  onClick={() => {
                    onClose();
                    askAbout(project);
                  }}
                  className="pm-bar__ask"
                  aria-label={`Ask AI about ${project.title}`}
                >
                  Ask AI
                </GlassButton>
                {project.liveUrl && (
                  <GlassButton size="sm" icon={<ExternalLink />} does="out" href={project.liveUrl} target="_blank" rel="noreferrer" aria-label="Live demo">Live demo</GlassButton>
                )}
                {project.github && (
                  <GlassButton size="sm" icon={<Github />} href={project.github} target="_blank" rel="noreferrer" aria-label="GitHub">GitHub</GlassButton>
                )}
                {project.cloneUrl && (
                  <GlassButton size="sm" icon={copied === 'clone' ? <Check /> : <Copy />} on={copied === 'clone'} onClick={() => copy('clone', `git clone ${project.cloneUrl}`)} className="pm-bar__clone" aria-label={copied === 'clone' ? 'Copied' : 'Copy git clone command'}>
                    {copied === 'clone' ? 'Copied!' : 'Copy clone'}
                  </GlassButton>
                )}
                <GlassButton size="sm" icon={copied === 'link' ? <Check /> : <Link2 />} on={copied === 'link'} onClick={share} aria-label={copied === 'link' ? 'Link copied' : `Share the link to ${project.title}`}>
                  {copied === 'link' ? 'Copied!' : 'Copy link'}
                </GlassButton>
              </div>
              <CloseButton ref={closeRef} size="sm" label="Close project details" tip="Close" hint delay={0.7} onClick={onClose} />
              <ReadLine box={bodyRef} id={project.id} />
            </motion.div>

            {/* Keyed by project: the next one starts at the top. */}
            <motion.div
              key={project.id}
              ref={bodyRef}
              custom={reduce ? 0 : way}
              variants={way ? pmSwap : pmGroup}
              {...(way ? { initial: 'hidden', animate: 'show' } : {})}
              className="pm-body"
              onScroll={noteMotion}
            >
              {/* First of all: what it is, how much of it is my work, what is in it, and the scene. */}
              <div className="pm-lead">
                <div>
                  <motion.header variants={item} className="pm-id">
                    <div>
                      <p className="pm-label">
                        {project.category}
                        {project.isProduction && <span className="pm-id__live"><span className="pc-live" aria-hidden="true" />Production</span>}
                        <PrivateCode project={project} />
                      </p>
                      <h3 id={`pm-title-${project.id}`} className="pm-id__title font-display">{project.title}</h3>
                    </div>
                    <span className="spot-numeral" aria-hidden="true">{project.indexNum}</span>
                    <p className="pm-id__sub">{project.subtitle}</p>
                  </motion.header>
                  <motion.section variants={item} className="pm-mine">
                    <h4><span className="pm-label pm-label--red">My part</span> <b>{project.share}</b></h4>
                    <p>{project.contribution}</p>
                    <AreaBadges project={project.id} areas={project.areas} />
                  </motion.section>
                </div>
                <motion.section variants={item}>
                  <h4 className="pm-label"><Workflow aria-hidden="true" />How it works</h4>
                  <HowItWorks id={project.id} flow={project.flow} />
                </motion.section>
              </div>

              <motion.dl variants={item} className="pm-facts" data-mark>
                {project.metrics.map(({ label, value }) => <div key={label}><dt className="pm-label">{label}</dt><dd>{value}</dd></div>)}
              </motion.dl>

              <motion.div variants={item} className="pm-story" data-mark>
                <section>
                  <h4 className="pm-label"><Layers aria-hidden="true" />Overview</h4>
                  <p>{project.description}</p>
                </section>
                <section>
                  <h4 className="pm-label pm-label--red"><AlertTriangle aria-hidden="true" />The problem</h4>
                  <p>{project.problem}</p>
                </section>
                <section>
                  <h4 className="pm-label"><ShieldCheck aria-hidden="true" />How it is built</h4>
                  <p>{project.solution}</p>
                </section>
              </motion.div>

              <motion.section variants={item} data-mark>
                <h4 className="pm-label"><LayoutGrid aria-hidden="true" />Part by part</h4>
                <ProjectAreas project={project.id} areas={project.areas} />
              </motion.section>

              <motion.section variants={item} className="pm-tech" data-mark>
                <h4 className="pm-label">Technology</h4>
                <ul>{project.tags.map((tag) => <li key={tag} className="spot-chip">{tag}</li>)}</ul>
              </motion.section>

              {previous && following && (
                <motion.nav variants={item} className="pm-nav" aria-label="Other projects">
                  <GlassButton icon={<ArrowLeft />} does="left" onClick={() => move(previous, -1)}>
                    <small>Previous</small><b>{previous.title}</b>
                  </GlassButton>
                  <GlassButton atEnd icon={<ArrowRight />} does="right" onClick={() => move(following, 1)}>
                    <small>Next</small><b>{following.title}</b>
                  </GlassButton>
                </motion.nav>
              )}
            </motion.div>
          </motion.div>
          <span className="pm-seam" aria-hidden="true"><i /><span className="tb-nib"><Nib /></span></span>
        </div>
      </motion.div>
    </div>
  );
};

/** `visit` counts the openings: opened again while it closes (Forward, right after Back), it is a new dialog and not the half closed one. */
const ProjectDetailModal: React.FC<Omit<ProjectDialogProps, 'project'> & { project: ProjectCaseStudy | null; visit: number }> = ({ project, visit, ...rest }) =>
  createPortal(
    <AnimatePresence>{project && <ProjectDialog key={visit} project={project} {...rest} />}</AnimatePresence>,
    document.body,
  );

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

/** Its card may be far from what is on screen: it comes there first, behind the scrim. */
const bringOnScreen = (card?: Element | null) => {
  if (!card) return;
  const box = card.getBoundingClientRect();
  if (box.bottom < 80 || box.top > window.innerHeight - 80) card.scrollIntoView({ block: 'center', behavior: 'instant' });
};
const openerOf = (project: ProjectCaseStudy) => document.querySelector<HTMLElement>(`[data-project="${project.id}"] .pc-open`);

const placesIn = (grid: HTMLElement | null) =>
  new Map([...(grid?.querySelectorAll<HTMLElement>('[data-project]') ?? [])].map((card) => [card, card.getBoundingClientRect()] as const));

const countOf = (category: ProjectCategory) => PROJECTS.filter((p) => p.category === category).length;

export const Projects: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<'All' | ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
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

  // The card whose control opened it becomes the dialog, and the dialog becomes
  // that card again on close; focus returns to that control.
  const berth = useRef<Berth | null>(null);
  const takeBerth = useCallback(() => {
    berth.current = reduce ? null : berthOf(opener.current?.closest('article'));
  }, [reduce]);
  const open = useRef<ProjectCaseStudy | null>(null);
  const [visit, setVisit] = useState(0);
  const show = useCallback((project: ProjectCaseStudy, from: HTMLElement | null) => {
    opener.current = from;
    takeBerth();
    open.current = project;
    setVisit((count) => count + 1);
    setSelectedProject(project);
  }, [takeBerth]);
  const hide = useCallback(() => {
    bringOnScreen(opener.current?.closest('article'));
    takeBerth();
    open.current = null;
    setSelectedProject(null);
    opener.current?.focus({ preventScroll: true });
  }, [takeBerth]);

  // The address names the project that is open, so the browser's Back closes
  // the dialog, and the address can be sent to someone (lib/projectLink.ts).
  const openModal = useCallback((project: ProjectCaseStudy, from?: HTMLElement) => {
    show(project, from ?? null);
    // Back must not scroll: the page stands where the dialog leaves it.
    window.history.scrollRestoration = 'manual';
    window.history.pushState({ project: true }, '', projectPath(project.id));
  }, [show]);
  // Moved on to another project: that one's card takes the dialog back.
  const moveModal = useCallback((project: ProjectCaseStudy) => {
    opener.current = openerOf(project);
    open.current = project;
    setSelectedProject(project);
    window.history.replaceState(window.history.state, '', projectPath(project.id));
  }, []);
  const closeModal = useCallback(() => {
    // A second click on the scrim while it closes.
    if (!open.current) return;
    hide();
    // Whoever came by the link itself has nothing of this site to go back to.
    if (window.history.state?.project) window.history.back();
    else window.history.replaceState(null, '', '/');
  }, [hide]);

  // The other way round: Back, Forward, or a visit that starts at a project.
  const follow = useCallback(() => {
    const id = addressedProject();
    const project = PROJECTS.find((p) => p.id === id) ?? null;
    if (id && !project) window.history.replaceState(null, '', '/');
    if (project === open.current) return;
    if (!project) {
      hide();
      return;
    }
    flushSync(() => setActiveFilter('All'));
    const from = openerOf(project);
    bringOnScreen(from?.closest('article'));
    show(project, from);
  }, [show, hide]);
  useEffect(() => {
    window.addEventListener('popstate', follow);
    const off = appSignals.on('figure-landed', follow);
    return () => {
      window.removeEventListener('popstate', follow);
      off();
    };
  }, [follow]);
  useEffect(() => {
    document.title = selectedProject ? projectTitle(selectedProject.title) : SITE_TITLE;
  }, [selectedProject]);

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
        visit={visit}
        list={shown}
        berth={berth}
        onMove={moveModal}
        onClose={closeModal}
      />
    </section>
  );
};

