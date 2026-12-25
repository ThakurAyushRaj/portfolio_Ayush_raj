import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, AudioLines, Brain, Briefcase, Code2, Layers, Mic, Volume2 } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ResumeCard } from '@/components/ui/ResumeCard';
import { GlassButton } from '@/components/ui/GlassButton';
import { StepBar } from '@/components/ui/ProjectScene';
import { ToolMark } from '@/components/ui/ToolMark';
import { WorkFigure, type WorkFigureKind } from '@/components/ui/WorkFigure';
import { calm, riseItemGpu } from '@/lib/motionVariants';
import { useFlow } from '@/lib/useFlow';
import { useLit } from '@/lib/lit';
import { showProject } from '@/lib/projectLink';
import { toolTone } from '@/lib/toolTone';
import { PROJECTS } from '@/data/projects';
import { TOOLS } from '@/data/skills';

/**
 * Professional experience ("Experience" in index.css).
 *
 * 1. What I work on: three areas beside one drawing. It is made of the same
 *    three plates each time, which move over to the next area's arrangement:
 *    three products, three layers, three stages of a voice. Each area has a
 *    colour of its own: the stage takes it on, and runs out into the area it
 *    shows, like a folder and its tab. The areas take turns for as long as the
 *    sheet is on screen; pointing at one makes it the current one, and the
 *    turns go on from there.
 * 2. The months at the company as a path: along the internship, then up to the
 *    job. The pointer reads out each month.
 * 3. Each role: its facts on a cover, then what I did, each with a small
 *    drawing and the projects it went into, and the tools it was done with.
 *
 * After 21st "Impact Experience" (uilayout.contact) for the facts as labels and
 * values, and "Gantt Chart" (klyv-ui) for the months and the mark on today.
 */

interface LogEntry {
  topic: string;
  text: string;
  figure: WorkFigureKind;
  /** Ids of the projects this work went into. */
  projects?: string[];
}

interface Role {
  role: string;
  type: 'SDE Role' | 'Internship';
  company: string;
  location: string;
  period: string;
  /** First and last month, as [year, month 1-12]; no last month: still going. */
  from: [number, number];
  to?: [number, number];
  /** A word on where the role stands. */
  state: string;
  description: string;
  log: LogEntry[];
  /** The tools, by their names in data/skills.ts. */
  skills: string[];
}

const ROLES: Role[] = [
  {
    role: 'Software Development Engineer',
    type: 'SDE Role',
    company: 'aNquest Media',
    location: 'Ghaziabad, India',
    period: 'May 2026 – Present',
    from: [2026, 5],
    state: 'Current role',
    description: 'Build production EMR (healthcare), HRMS and CRM (real estate) products at aNquest Media with React.js, TypeScript, Node.js, Supabase and MongoDB.',
    log: [
      {
        topic: 'EMR & CRM',
        figure: 'records',
        text: 'Build full-stack features for the EMR (healthcare) and CRM (real estate) products using React.js, TypeScript and Node.js, with Supabase (PostgreSQL) as the database.',
        projects: ['emr-healthcare', 'crm-real-estate'],
      },
      {
        topic: 'HRMS',
        figure: 'days',
        text: 'Develop the HRMS (Human Resource Management System) end to end with React.js, Node.js, Express.js and MongoDB.',
        projects: ['hrms'],
      },
      {
        topic: 'AI voice agent',
        figure: 'voice',
        text: 'Built an AI voice-calling agent (OpenAI + Sarvam AI + LiveKit): Sarvam AI for speech-to-text and text-to-speech, OpenAI as the brain, and LiveKit for low-latency audio.',
        projects: ['ai-voice-calling'],
      },
      {
        topic: 'Calling & WhatsApp',
        figure: 'call',
        text: 'Integrated calling (Vobiz in-app and number-masked bridge calls) and WhatsApp automation (Meta WhatsApp Business API) into the CRM.',
        projects: ['whatsapp-automation', 'in-app-calling-bridge'],
      },
      { topic: 'Team', figure: 'team', text: 'Work in an agile team with code reviews and sprints.' },
    ],
    skills: ['React.js', 'TypeScript', 'Node.js', 'Express.js', 'Supabase (PostgreSQL)', 'MongoDB & Mongoose', 'OpenAI API', 'Sarvam AI (STT / TTS)', 'LiveKit', 'Vobiz Voice API', 'Meta WhatsApp Business API', 'REST APIs'],
  },
  {
    role: 'Software Development Engineer Intern',
    type: 'Internship',
    company: 'aNquest Media',
    location: 'Ghaziabad, India',
    period: 'Feb 2026 – Apr 2026',
    from: [2026, 2],
    to: [2026, 4],
    state: 'Led to the full-time role',
    description: 'Worked on the CRM/EMR platform, building reusable UI components and APIs.',
    log: [
      { topic: 'UI & APIs', figure: 'parts', text: 'Built reusable UI components and APIs on the CRM/EMR platform.', projects: ['emr-healthcare', 'crm-real-estate'] },
      { topic: 'Full-time', figure: 'steps', text: 'Converted to a full-time Software Development Engineer role after the internship.' },
    ],
    skills: ['React.js', 'TypeScript', 'Node.js', 'REST APIs'],
  },
];

// ---- 1. What I work on ----
// Three plates seen from above at an angle ("Plates" in index.css). Each has a
// face for every area; the arrangement comes from the stage's data-step.

// What each product handles turns beside its plate. The first of a reel comes
// round again at its end, so the loop has no seam.
const PRODUCTS: [string, string[]][] = [
  ['EMR', ['Patients', 'Prescriptions', 'Billing']],
  ['HRMS', ['Attendance', 'Leave', 'Hiring']],
  ['CRM', ['Leads', 'Calls', 'WhatsApp']],
];
const LAYERS: [string, string][] = [['React.js', 'client'], ['Node.js', 'server'], ['Supabase', 'data']];
const VOICE = [
  { does: 'hears', by: 'Sarvam AI', Icon: Mic },
  { does: 'thinks', by: 'OpenAI', Icon: Brain },
  { does: 'speaks', by: 'Sarvam AI', Icon: Volume2 },
];
const WAVE = [0.18, 0.3, 0.52, 0.36, 0.74, 0.5, 0.92, 0.62, 0.4, 0.8, 1, 0.58, 0.86, 0.44, 0.7, 0.96, 0.54, 0.34, 0.66, 0.46, 0.78, 0.38, 0.24, 0.42, 0.2];
const nth = (i: number) => ({ '--i': i }) as React.CSSProperties;
const times = (n: number) => Array.from({ length: n }, (_, i) => i);

// The products: a pulse, a month of attendance, leads in a list.
const PRODUCT_ART = [
  <svg key="emr" className="xp-pulse" viewBox="0 0 160 40"><path pathLength={1} d="M0 24H46L54 12 64 36 74 4 84 30 90 24H160" /></svg>,
  <span key="hrms" className="xp-days">{times(18).map((i) => <i key={i} data-in={i % 5 !== 3 || undefined} />)}</span>,
  <span key="crm" className="xp-rows">{[0.62, 0.8, 0.48].map((w) => <i key={w} style={{ '--w': w } as React.CSSProperties} />)}</span>,
];
// The layers: a page, a program, a table.
const LAYER_ART = [
  <span key="page" className="xp-page"><i /><i /><i /><i /></span>,
  <span key="code" className="xp-code">{[0.5, 0.72, 0.4, 0.6, 0.3].map((w, i) => <i key={i} style={{ '--w': w, '--in': i % 4 ? 1 : 0 } as React.CSSProperties} />)}</span>,
  <span key="table" className="xp-table">{times(12).map((i) => <i key={i} />)}</span>,
];

const Plates: React.FC<{ step: number }> = ({ step }) => {
  const on = (at: number) => step === at || undefined;
  return (
    <div className="xp" data-step={step} aria-hidden="true">
      <div className="xp__guides"><i /><i /><i /></div>
      {times(3).map((i) => {
        const Icon = VOICE[i].Icon;
        return (
          <div key={i} className="xp__plate" style={nth(i)}>
            <div className="xp__sheet">
              <div className="xp__face" data-tone={0} data-on={on(0)}><b>{PRODUCTS[i][0]}</b>{PRODUCT_ART[i]}</div>
              <div className="xp__face" data-tone={1} data-on={on(1)}>{LAYER_ART[i]}<em /></div>
              <div className="xp__face xp__face--mid" data-tone={2} data-on={on(2)}><Icon strokeWidth={1.25} /></div>
            </div>
          </div>
        );
      })}
      <i className="xp__bead" />

      <div className="xp__notes" data-tone={0} data-on={on(0)}>
        {PRODUCTS.map(([name, parts], i) => (
          <span key={name} className="xp__note" style={nth(i)}>
            <span className="xp-reel">{[...parts, parts[0]].map((part, k) => <span key={k}>{part}</span>)}</span>
          </span>
        ))}
      </div>
      <div className="xp__notes" data-tone={1} data-on={on(1)}>
        {LAYERS.map(([name, layer], i) => <span key={name} className="xp__note" style={nth(i)}><b>{name}</b>{layer}</span>)}
      </div>
      <div className="xp__notes" data-tone={2} data-on={on(2)}>
        <div className="xp-wave">{WAVE.map((h, i) => <i key={i} style={{ '--h': h, '--i': i } as React.CSSProperties} />)}</div>
        {VOICE.map(({ does, by }, i) => <span key={does} className="xp__note" style={nth(i)}><b>{does}</b>{by}</span>)}
      </div>
    </div>
  );
};

const FOCUS = [
  {
    kicker: 'Work products',
    Icon: Layers,
    title: 'EMR, HRMS & CRM Systems',
    body: 'Building full-stack products for patient, HR, and lead workflows at aNquest Media.',
    tags: ['EMR', 'HRMS', 'CRM', 'REST APIs'],
  },
  {
    kicker: 'Full stack',
    Icon: Code2,
    title: 'Full-Stack React & Node',
    body: 'Full-stack features with React.js, TypeScript and Node.js, on Supabase (PostgreSQL) and MongoDB.',
    tags: ['React.js', 'TypeScript', 'Node.js', 'Supabase'],
  },
  {
    kicker: 'AI & voice',
    Icon: AudioLines,
    title: 'AI Voice & Communication',
    body: 'AI voice calling with OpenAI, Sarvam AI and LiveKit, plus Vobiz calling and WhatsApp automation.',
    tags: ['OpenAI', 'Sarvam AI', 'LiveKit', 'WhatsApp API'],
  },
];

const twoDigits = (n: number) => String(n).padStart(2, '0');

/** The three areas' grounds, one on top of the other: the current one shows. */
const Grounds: React.FC = () => <>{times(3).map((i) => <i key={i} className="xf__ground" data-tone={i} />)}</>;

const FocusSheet: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  // It starts as soon as a part of it shows, in the middle of a scroll too:
  // whoever stops here finds it at work.
  const seen = useInView(ref, { amount: 0.12 });
  const { step, setStep, next } = useFlow(FOCUS.length, seen, 0);
  const shown = Math.max(step, 0);
  return (
    <div ref={ref} className="x-sheet xf" data-stop data-step={shown} data-playing={seen || undefined}>
      <div className="xf__stage">
        <Grounds />
        <Plates step={step} />
      </div>
      <div className="xf__areas">
        <span className="xf__tab" style={{ '--at': shown } as React.CSSProperties} aria-hidden="true"><Grounds /></span>
        <ol className="xf__list">
          {FOCUS.map(({ kicker, Icon, title, body, tags }, i) => (
            <li key={title} className="xf__item" data-tone={i} data-on={shown === i || undefined} onMouseEnter={() => setStep(i)}>
              <span className="spot-numeral" aria-hidden="true">{twoDigits(i + 1)}</span>
              <p className="xf__kicker"><span className="xf__icon" aria-hidden="true"><Icon /></span>{kicker}</p>
              <h3>
                {/* The button covers the whole item. */}
                <button type="button" aria-pressed={shown === i} onClick={() => setStep(i)}>{title}</button>
              </h3>
              <p className="xf__body">{body}</p>
              <ul className="xf__tags">{tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
              <StepBar state={step === i ? 'now' : undefined} onEnd={next} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};

// ---- 2. The months ----

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthNumber = ([year, month]: [number, number]) => year * 12 + month - 1;
const thisMonth = () => new Date().getFullYear() * 12 + new Date().getMonth();
/** Months in a role, the first and the last included, as a CV counts them. */
const monthsIn = (role: Role) => Math.max(1, (role.to ? monthNumber(role.to) : thisMonth()) - monthNumber(role.from) + 1);
const inWords = (months: number) => {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years && `${years} yr`, rest && `${rest} mo`].filter(Boolean).join(' ');
};

// Counts up to n once `run` turns true, straight into the text.
const CountUp: React.FC<{ to: number; run: boolean; say: (n: number) => string }> = ({ to, run, say }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!run || reduce) return;
    const count = animate(1, to, {
      duration: RULER_S,
      ease: 'linear',
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = say(Math.round(n));
      },
    });
    return () => count.stop();
  }, [run, reduce, to, say]);
  return (
    <span>
      <span ref={ref} aria-hidden="true">{say(reduce ? to : 1)}</span>
      <span className="sr-only">{say(to)}</span>
    </span>
  );
};
const count = (months: number) => String(months);

// The path is drawn from the left while the count runs, and every month and
// milestone comes up as it passes (--at: how far along that is). Then "Now"
// beats, and a light goes on running along the current role.
const RULER_S = 2.2;
/** The heights of the first and the last role's stretch, in hundredths of the plot. */
const LOW = 74;
const HIGH = 34;
const TenureRuler: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const onScreen = useInView(ref);
  const [pointed, setPointed] = useState<number | null>(null);
  const inOrder = [...ROLES].reverse();
  const first = monthNumber(inOrder[0].from);
  const last = Math.max(first, ...inOrder.map((role) => monthNumber(role.from) + monthsIn(role) - 1));
  const months = times(last - first + 1).map((i) => first + i);
  // Every month is named while there is room; later, only every third.
  const every = months.length > 15 ? 3 : 1;
  /** How far along a month begins, as a share of the whole. */
  const at = (month: number) => (month - first) / months.length;
  const height = (i: number) => LOW - (i * (LOW - HIGH)) / Math.max(1, inOrder.length - 1);
  // Level along a role, then in a curve up to the next one.
  const line = inOrder.reduce((d, role, i) => {
    const x = (monthNumber(role.from) - first) * 100;
    if (i === 0) return `M0 ${height(0)}`;
    return `${d}H${x - 50}C${x} ${height(i - 1)} ${x} ${height(i)} ${x + 50} ${height(i)}`;
  }, '') + `H${months.length * 100}`;
  const roleIn = (month: number) => [...inOrder].reverse().find((role) => month >= monthNumber(role.from));

  return (
    <div
      ref={ref}
      className="x-sheet xt"
      data-stop
      data-in={seen || undefined}
      data-playing={(seen && onScreen) || undefined}
      style={{ '--months': months.length, '--trip': `${RULER_S}s` } as React.CSSProperties}
    >
      <div className="xt__count">
        <p className="xt__big"><CountUp to={months.length} run={seen} say={count} /></p>
        <p>
          <b>{months.length === 1 ? 'month' : 'months'}</b> at aNquest Media,
          <br />
          since {MONTHS[first % 12]} {Math.floor(first / 12)}
        </p>
      </div>

      <div
        className="xt__plot"
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return;
          const box = e.currentTarget.getBoundingClientRect();
          setPointed(Math.min(months.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * months.length))));
        }}
        onPointerLeave={() => setPointed(null)}
      >
        <div className="xt__wipe" aria-hidden="true">
          <div>
            <svg viewBox={`0 0 ${months.length * 100} 100`} preserveAspectRatio="none">
              <defs>
                <linearGradient id="xt-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" className="xt__shade" /><stop offset="1" className="xt__shade is-clear" /></linearGradient>
                <linearGradient id="xt-line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" className="xt__ink" /><stop offset={at(monthNumber(ROLES[0].from)) + 0.06} className="xt__red" /></linearGradient>
              </defs>
              <path fill="url(#xt-area)" d={`${line}V100H0Z`} />
              <path className="xt__line" stroke="url(#xt-line)" d={line} />
            </svg>
          </div>
        </div>

        <ol>
          {inOrder.map((role, i) => {
            const from = at(monthNumber(role.from));
            const long = monthsIn(role) / months.length;
            return (
              <li key={role.role} className="xt__role" data-now={!role.to || undefined} style={{ left: `${from * 100}%`, width: `${long * 100}%`, '--at': from, '--y': height(i), '--mid': i ? (height(i - 1) + height(i)) / 2 : height(0) } as React.CSSProperties}>
                <span className="xt__node" aria-hidden="true" />
                {!role.to && <span className="xt__light" aria-hidden="true" />}
                <p>
                  <span>{role.to ? 'Joined as intern' : 'Full-time'}</span>
                  {role.to ? <b>Intern</b> : <b><span className="xt__long">{role.role}</span><abbr title={role.role}>SDE</abbr></b>}
                  <small>{inWords(monthsIn(role))}</small>
                </p>
              </li>
            );
          })}
        </ol>
        <span className="xt__now" aria-hidden="true"><i /><b>Now</b></span>
        {pointed !== null && (
          <span className="xt__cursor" style={{ left: `${((pointed + 0.5) / months.length) * 100}%` }} data-edge={pointed < 2 ? 'left' : pointed > months.length - 3 ? 'right' : undefined} aria-hidden="true">
            <span><b>{MONTHS[months[pointed] % 12]} {Math.floor(months[pointed] / 12)}</b>{roleIn(months[pointed])?.to ? 'Intern' : 'SDE'}</span>
          </span>
        )}
      </div>
      <ol className="xt__months" aria-hidden="true">
        {months.map((m, i) => (
          <li key={m} data-on={pointed === i || undefined} data-now={i === months.length - 1 || undefined} style={{ '--at': at(m) } as React.CSSProperties}>{i % every === 0 && <span>{MONTHS[m % 12]}</span>}</li>
        ))}
      </ol>
    </div>
  );
};

// ---- 3. The roles ----

const lengthOf = (role: Role) => {
  const months = monthsIn(role);
  return months < 12 ? `${months} ${months === 1 ? 'month' : 'months'}` : inWords(months);
};

const RoleSheet: React.FC<{ role: Role; index: number }> = ({ role, index }) => {
  const did = useRef<HTMLOListElement>(null);
  const seen = useInView(did, { once: true, amount: 0.2 });
  const lit = useLit();
  const reduce = useReducedMotion();
  const facts = [['Period', role.period], ['Length', lengthOf(role)], ['Type', role.type], ['Location', role.location]];
  return (
    <motion.article
      className="x-sheet xr"
      data-stop
      data-now={!role.to || undefined}
      variants={reduce ? calm(riseItemGpu) : riseItemGpu}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.1 }}
    >
      <div className="xr__cover">
        <span className="spot-numeral" aria-hidden="true">{twoDigits(index + 1)}</span>
        <p className="xr__state">{!role.to && <span className="pc-live" aria-hidden="true" />}{role.state}</p>
        <h4>{role.role}</h4>
        <p className="xr__company">{role.company}</p>
        <p className="xr__about">{role.description}</p>
        <dl className="xr__facts">
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>

      <div className="xr__work">
        <ol ref={did} data-in={seen || undefined}>
          {role.log.map((entry, i) => (
            <li key={entry.topic} style={nth(i)} {...lit}>
              <WorkFigure kind={entry.figure} />
              <span className="xr__n" aria-hidden="true">{twoDigits(i + 1)}</span>
              <h5>{entry.topic}</h5>
              <p>{entry.text}</p>
              {entry.projects && (
                <span className="xr__links">
                  {PROJECTS.filter((project) => entry.projects?.includes(project.id)).map((project) => (
                    <GlassButton
                      key={project.id}
                      size="xs"
                      atEnd
                      icon={<ArrowUpRight />}
                      does="out"
                      onClick={() => showProject(project.id)}
                      aria-label={`Go to project ${project.indexNum}, ${project.title}`}
                    >
                      <b>{project.indexNum}</b>{project.title}
                    </GlassButton>
                  ))}
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="xr__stack">
        <p>Stack</p>
        <ul>
          {TOOLS.filter((tool) => role.skills.includes(tool.name)).map((tool) => (
            <li key={tool.name} className="kb-tone" style={toolTone(tool) as React.CSSProperties}><ToolMark name={tool.name} />{tool.short ?? tool.name}</li>
          ))}
        </ul>
      </div>
    </motion.article>
  );
};

export const Experience: React.FC = () => (
  <section id="experience" className="py-12 md:py-16 border-t border-fam-line">
    <div className="space-y-10 md:space-y-12">
      {/* Section header, with the CV to take along */}
      <SectionHeader
        index="01"
        label="Work history"
        icon={<Briefcase />}
        lead="Professional"
        accent="Experience"
        aside={
          <div className="flex justify-center lg:justify-end lg:-mt-6 lg:w-[21rem] shrink-0">
            <ResumeCard />
          </div>
        }
        ask="What does Ayush do at aNquest Media?"
      >
        Software Development Engineer at <strong className="text-fam-text font-semibold">aNquest Media</strong> building production EMR, HRMS, and CRM products alongside communication API integrations.
      </SectionHeader>

      <FocusSheet />

      {/* Roles */}
      <div className="space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-3xl md:text-4xl tracking-[-0.02em] text-fam-text">
            Work <em className="italic text-fam-accent">experience</em>
          </h3>
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-fam-muted">
            {twoDigits(ROLES.length)} roles
          </span>
        </div>
        <TenureRuler />
        {ROLES.map((role, i) => (
          <RoleSheet key={role.role} role={role} index={i} />
        ))}
      </div>
    </div>
  </section>
);
