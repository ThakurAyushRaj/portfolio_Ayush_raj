import React, { memo, useCallback, useRef, useState } from 'react';
import {
  ArrowUpRight, AudioLines, Cloud, Database, LayoutGrid, Server, Smartphone, Terminal, Wrench,
  type LucideIcon,
} from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { GlassIcons, type GlassIconsItem } from '@/components/ui/glass-icons';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StepBar } from '@/components/ui/ProjectScene';
import { ToolMark } from '@/components/ui/ToolMark';
import { KeyboardChiku, type KeyboardChikuHandle } from '@/components/KeyboardChiku';
import { showProject } from '@/lib/projectLink';
import { tint, toolTone } from '@/lib/toolTone';
import { useFlow, useSeenAtRest } from '@/lib/useFlow';
import { PROJECTS } from '@/data/projects';
import { SKILL_GROUPS, TOOLS, type PlacedTool, type SkillGroup, type SkillGroupId } from '@/data/skills';

/**
 * "What I Build With": a keyboard with a key for every tool ("The keyboard" in
 * index.css). Six tinted keys name the groups, thirty-three carry a tool's mark
 * in its own colours, and on the space bar lives Chiku (KeyboardChiku.tsx).
 *
 * A key goes down under the pointer and the light under it comes on in the
 * tool's colour. The screen shows the tool in hand and the projects it went
 * into; each of them leads to its card. Left alone, Chiku types, through the
 * tools I use most.
 *
 * After 21st "Logo Cloud" (Efferd) for marks in their own colours on paper, and
 * "Pixel Logo Grid" (smammar) for the light that answers the pointer.
 */

const GROUP_ICONS: Record<SkillGroupId, LucideIcon> = {
  languages: Terminal,
  frontend: Smartphone,
  backend: Server,
  database: Database,
  voice: AudioLines,
  cloud: Cloud,
};

// How wide the keys are, so that every row comes out full: columns of 8 on
// phones, of 16 on tablets and of 48 on wider screens.
const WIDTHS: Record<SkillGroupId, { name: number[]; tool: number[]; last?: number }> = {
  languages: { name: [8, 8, 6], tool: [2, 2, 4] },
  database: { name: [6, 6, 6], tool: [2, 2, 4] },
  // On tablets two rows: four keys beside the name, then four wider ones.
  frontend: { name: [8, 4, 8], tool: [2, 3, 5], last: 4 },
  backend: { name: [6, 6, 4], tool: [2, 2, 4] },
  voice: { name: [6, 6, 4], tool: [2, 2, 4] },
  cloud: { name: [4, 4, 6], tool: [2, 2, 4] },
};
const ASK_WIDTH = [8, 16, 18];

const vars = (values: Record<string, string | number>) => values as React.CSSProperties;
// A key's place on the board, and in its entrance: five of them come up at a time.
const turn = (at: number) => ({ '--at': at, '--in': at % 6 });
const span = ([phone, tablet, desk]: number[]) => ({ '--phone': phone, '--tablet': tablet, '--desk': desk });

const twoDigits = (n: number) => String(n).padStart(2, '0');
const projectCount = (n: number) => `${n} ${n === 1 ? 'project' : 'projects'}`;
const TOUR = TOOLS.filter((tool) => tool.core);
// Each group's first place on the keyboard, the key with its name included.
const STARTS = SKILL_GROUPS.map((_, i) => SKILL_GROUPS.slice(0, i).reduce((n, g) => n + g.tools.length + 1, 0));

// Three bars for Advanced, two for Proficient; nothing where the CV gives no level.
const Level: React.FC<{ level?: PlacedTool['level'] }> = ({ level }) =>
  level ? (
    <span className="kb-level" aria-hidden="true">
      <i data-full />
      <i data-full />
      <i data-full={level === 'Advanced' || undefined} />
    </span>
  ) : null;

const ToolKey = memo<{ tool: PlacedTool; at: number; n: number; width: number[]; lit: boolean; held: boolean; off: boolean; onPoint: (tool: PlacedTool) => void; onPick: (tool: PlacedTool) => void }>(
  ({ tool, at, n, width, lit, held, off, onPoint, onPick }) => (
    <li className="kb-cell kb-tone" data-tool={tool.name} style={vars({ ...span(width), ...toolTone(tool), ...turn(at) })} data-off={off || undefined}>
      <button
        type="button"
        className="kb-key"
        data-lit={lit || undefined}
        aria-pressed={held}
        aria-label={[tool.name, tool.level, tool.usedIn.length ? `used in ${projectCount(tool.usedIn.length)}` : ''].filter(Boolean).join(', ')}
        onMouseEnter={() => onPoint(tool)}
        onFocus={() => onPoint(tool)}
        onClick={() => onPick(tool)}
      >
        <span className="kb-key__light" aria-hidden="true" />
        <span className="kb-key__cap">
          <span className="kb-key__n" aria-hidden="true">{twoDigits(n)}</span>
          <Level level={tool.level} />
          <ToolMark name={tool.name} />
          <span className="kb-key__name">{tool.short ?? tool.name}</span>
        </span>
      </button>
    </li>
  ),
);

/** The key that names a group; pressed, it keeps that group in the light. */
const NameKey: React.FC<{ group: SkillGroup; index: number; lit: boolean; held: boolean; off: boolean; onPick: () => void }> = ({ group, index, lit, held, off, onPick }) => {
  const Icon = GROUP_ICONS[group.id];
  return (
    <div className="kb-cell kb-cell--name kb-tone" style={vars({ ...span(WIDTHS[group.id].name), ...tint(group.tone), ...turn(STARTS[index]) })} data-off={off || undefined}>
      <h3 id={`kb-${group.id}`} aria-label={group.title}>
        <button type="button" className="kb-key" data-lit={lit || undefined} aria-pressed={held} aria-label={`${group.title}, ${group.tools.length} tools`} onClick={onPick}>
          <span className="kb-key__light" aria-hidden="true" />
          <span className="kb-key__cap">
            <span className="spot-numeral" aria-hidden="true">{twoDigits(index + 1)}</span>
            <Icon className="kb-key__icon" aria-hidden="true" />
            <span className="kb-key__title">{group.title}</span>
          </span>
        </button>
      </h3>
    </div>
  );
};

// The tool in hand. One height for every tool, so its tour never moves the page.
const Screen: React.FC<{ tool: PlacedTool; touring: boolean; onEnd: () => void }> = ({ tool, touring, onEnd }) => (
  <div className="kb-screen kb-tone" style={vars(toolTone(tool))}>
    <span key={`light-${tool.name}`} className="kb-screen__light" aria-hidden="true" />
    <div className="kb-screen__tool">
      <span key={tool.name} className="kb-screen__mark"><ToolMark name={tool.name} /></span>
      <div key={`name-${tool.name}`} className="kb-screen__words">
        <p className="kb-screen__name" data-long={tool.name.length > 20 || undefined}>{tool.name}</p>
        <p className="kb-screen__facts">
          {tool.group.title}
          {tool.level && <><Level level={tool.level} />{tool.level}</>}
        </p>
      </div>
    </div>
    <div className="kb-screen__in">
      <p>{tool.usedIn.length ? `Used in ${tool.usedIn.length} of these ${PROJECTS.length} projects` : tool.group.description}</p>
      {tool.usedIn.length > 0 && (
        <ul key={tool.name}>
          {tool.usedIn.map((project, i) => (
            <li key={project.id} style={vars({ '--i': i })}>
              <GlassButton size="xs" atEnd icon={<ArrowUpRight />} does="out" onClick={() => showProject(project.id)} aria-label={`Go to project ${project.indexNum}, ${project.title}`}>
                <b>{project.indexNum}</b>
                {project.title}
              </GlassButton>
            </li>
          ))}
        </ul>
      )}
    </div>
    {touring && <StepBar key={`clock-${tool.name}`} state="now" onEnd={onEnd} />}
  </div>
);

export const Skills: React.FC = () => {
  const [group, setGroup] = useState<SkillGroupId | 'all'>('all');
  // The tool in hand: pointed at (until the pointer leaves the keys), or pressed.
  const [pointed, setPointed] = useState<PlacedTool | null>(null);
  const [pressed, setPressed] = useState<PlacedTool | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeenAtRest(box, 0.25);
  const { step, next, reduce } = useFlow(TOUR.length, seen, 0);
  const chiku = useRef<KeyboardChikuHandle>(null);
  // Chiku throws the light first; the key goes down where it lands.
  const go = useCallback(() => {
    void Promise.resolve(chiku.current?.type(TOUR[(step + 1) % TOUR.length])).then(next);
  }, [next, step]);

  const inHand = pointed ?? pressed;
  const shown = inHand ?? TOUR[Math.max(step, 0)];
  const touring = !inHand && !reduce;
  const letGo = () => setPointed(null);

  // Pressed again, a tool is let go and the tour goes on.
  const press = useCallback((tool: PlacedTool) => setPressed((now) => (now === tool ? null : tool)), []);
  // A filter keeps one group in the light and takes its first tool.
  const pick = (id: SkillGroupId | 'all') => {
    setGroup(id);
    setPointed(null);
    setPressed(id === 'all' ? null : TOOLS.find((tool) => tool.group.id === id) ?? null);
  };
  const filters: GlassIconsItem[] = [
    { icon: <LayoutGrid className="w-6 h-6 text-fam-text" />, color: 'slate', label: 'All', active: group === 'all', onClick: () => pick('all') },
    ...SKILL_GROUPS.map(({ id, title }) => {
      const Icon = GROUP_ICONS[id];
      return { icon: <Icon className="w-6 h-6 text-fam-text" />, color: 'slate', label: title, active: group === id, onClick: () => pick(id) };
    }),
  ];

  return (
    <section id="skills" className="py-12 md:py-16 border-t border-fam-line relative">
      <div className="space-y-8 md:space-y-10">
        <SectionHeader index="03" label={`${TOOLS.length} tools · ${SKILL_GROUPS.length} groups`} icon={<Wrench />} lead="What I" accent="Build With">
          <span className="hidden [@media(hover:hover)]:inline">Point at</span><span className="[@media(hover:hover)]:hidden">Tap</span> a key to see how well I know the tool and which projects it went into.
        </SectionHeader>

        <GlassIcons items={filters} />

        <div ref={box} className="kb" data-stop data-playing={(seen && touring) || undefined}>
          <Screen tool={shown} touring={touring} onEnd={go} />
          <div className="kb-keys" data-seen={seen || undefined} onMouseLeave={letGo} onBlur={letGo}>
            {SKILL_GROUPS.map((g, i) => {
              const off = group !== 'all' && group !== g.id;
              const { tool: width, last } = WIDTHS[g.id];
              return (
                <React.Fragment key={g.id}>
                  <NameKey group={g} index={i} lit={shown.group === g} held={group === g.id} off={off} onPick={() => pick(group === g.id ? 'all' : g.id)} />
                  <ul aria-labelledby={`kb-${g.id}`}>
                    {TOOLS.filter((tool) => tool.group === g).map((tool, k) => (
                      <ToolKey
                        key={tool.name}
                        tool={tool}
                        at={STARTS[i] + k + 1}
                        n={STARTS[i] - i + k + 1}
                        width={last && k >= 4 ? [width[0], last, width[2]] : width}
                        lit={shown === tool}
                        held={pressed === tool}
                        off={off}
                        onPoint={setPointed}
                        onPick={press}
                      />
                    ))}
                  </ul>
                </React.Fragment>
              );
            })}
            <div className="kb-cell kb-cell--ask" style={vars({ ...span(ASK_WIDTH), ...turn(TOOLS.length + SKILL_GROUPS.length) })}>
              <KeyboardChiku ref={chiku} tool={shown} inHand={Boolean(inHand)} calm={reduce} onTell={setPressed} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
