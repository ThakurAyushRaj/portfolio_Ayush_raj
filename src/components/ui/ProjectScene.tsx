import React, { useEffect, useRef, useState } from 'react';
import {
  Bell, Bot, Brain, Briefcase, CalendarDays, Check, CheckCheck, Database, Fingerprint, Flag, Globe, Hash,
  Headphones, Home, Lock, MessageCircle, Mic, Package, Pause, Phone, Pill, Play, Receipt, RefreshCw, Search,
  Server, SlidersHorizontal, Stethoscope, TrendingUp, User, UserCheck, Users, Volume2, Wallet, Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { useFlow, useSeenAtRest } from '@/lib/useFlow';
import type { FlowStep } from '@/data/projects';

/**
 * Project scenes: every project acts out how it works, one step at a time
 * (the voice agent's audio goes round its loop, the Slack bot fills a sheet).
 *
 * After patterns seen on 21st: feature cards that show a small piece of the
 * product at work ("Bento Cards" and "Bento Card Payment", ShadcnStudio) and a
 * workflow whose steps light up under it (n8n's site), with Magic UI's
 * "Animated Beam" and "Animated List" as models for the light on the lines and
 * the rows that arrive one by one. Everything is redrawn in the site's tokens.
 *
 * A scene is a picture of 260 x 140 units: its font size follows the width of
 * its box, so 1em is always 10 units and nothing is ever laid out again for
 * another size. Parts carry data-s ("now" or "past") for the step they belong
 * to; index.css ("Project scenes") does the rest with transforms and opacity.
 * The scenes are decoration (aria-hidden) with sample data; the same steps are
 * written out as text in the project's dialog.
 */

type State = 'now' | 'past' | undefined;
interface SceneProps {
  step: number;
  /** The state of a part that arrives in step k and stays. */
  s: (k: number) => State;
}

const at = (x: number, y: number, w: number, h: number): React.CSSProperties => ({
  left: `${x / 2.6}%`,
  top: `${y / 1.4}%`,
  width: `${w / 2.6}%`,
  height: `${h / 1.4}%`,
});
/** Later parts of one step arrive a little after the first. */
const lag = (seconds: number) => ({ '--d': `${seconds}s` }) as React.CSSProperties;

// ---- Parts shared by the scenes ----

const Lines: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg className="sc-lines" viewBox="0 0 260 140">{children}</svg>
);

/** A connection: a faint line that is drawn over, then a light runs along it. */
const Wire: React.FC<{ d: string; s: State; delay?: number }> = ({ d, s, delay = 0 }) => (
  <g data-s={s} style={lag(delay)}>
    <path className="sc-wire" d={d} />
    <path className="sc-wire sc-wire--lit" pathLength={1} d={d} />
    <path className="sc-wire sc-wire--beam" pathLength={1} d={d} />
  </g>
);

const Tile: React.FC<{
  box: [number, number, number, number];
  s: State;
  icon: LucideIcon;
  label: string;
  sub?: string;
  /** Rings, like a phone being called. */
  rings?: boolean;
}> = ({ box, s, icon: Icon, label, sub, rings }) => (
  <div className="sc-tile" style={at(...box)} data-s={s}>
    {rings && <i className="sc-ring" />}
    <Icon />
    <span className="sc-label">{label}</span>
    {sub && <span className="sc-sub">{sub}</span>}
  </div>
);

/** A line of text too small to read. */
const Bar: React.FC<{ w: number; s?: State; d?: number; always?: boolean }> = ({ w, s, d = 0, always }) => (
  <i className={`sc-bar ${always ? '' : 'sc-bar--in'}`} data-s={s} style={{ width: `${w}%`, ...lag(d) }} />
);

const Tick: React.FC<{ s: State; d?: number; double?: boolean }> = ({ s, d = 0, double }) => (
  <span className="sc-tick" data-s={s} style={lag(d)}>{double ? <CheckCheck /> : <Check />}</span>
);

// ---- The scenes ----

const Emr: React.FC<SceneProps> = ({ step }) => {
  const view = Math.max(step, 0);
  const on = (k: number): State => (step === k ? 'now' : undefined);
  const nav: [LucideIcon, string][] = [[CalendarDays, 'Schedule'], [Pill, 'Prescribe'], [Users, 'Staff, stock'], [Receipt, 'Billing']];
  return (
    <div className="sc-sheet sc-emr" style={at(6, 6, 248, 128)}>
      <div className="sc-emr__nav">
        <i className="sc-emr__pill" style={{ transform: `translateY(${view * 100}%)` }} />
        {nav.map(([Icon, label], i) => (
          <span key={label} data-s={view === i ? 'now' : undefined}><Icon />{label}</span>
        ))}
      </div>
      <div className="sc-emr__main">
        <svg className="sc-emr__pulse" viewBox="0 0 170 22" key={step}>
          <path pathLength={1} d="M4 12 H52 L57 7 L62 12 H70 L75 2 L82 20 L87 12 H98 L103 9 L108 12 H166" />
        </svg>
        <div className="sc-view sc-emr__slots" data-s={on(0)}>
          {Array.from({ length: 18 }, (_, i) => {
            const n = [1, 4, 8, 11, 15].indexOf(i);
            return <i key={i}>{n >= 0 && <b className="sc-pop" data-s={n === 2 ? on(0) : on(0) && 'past'} style={lag(0.15 + n * 0.12)} />}</i>;
          })}
        </div>
        <div className="sc-view sc-emr__rx" data-s={on(1)}>
          <span className="sc-serif">Rx</span>
          <div className="sc-col">
            {[82, 64, 74].map((w, i) => (
              <span key={w} className="sc-line"><Tick s={on(1)} d={0.25 + i * 0.3} /><Bar w={w} s={on(1) && 'past'} d={0.1 + i * 0.3} /></span>
            ))}
          </div>
        </div>
        <div className="sc-view sc-emr__staff" data-s={on(2)}>
          <div className="sc-faces">
            {[0, 1, 2, 3].map((i) => <span key={i} className="sc-face sc-pop" data-s={on(2) && 'past'} style={lag(0.1 + i * 0.08)}><User /></span>)}
          </div>
          <div className="sc-col">
            {[90, 58, 72].map((w, i) => (
              <span key={w} className="sc-line"><Package /><Bar w={w * 0.85} s={i === 1 ? on(2) : on(2) && 'past'} d={0.3 + i * 0.14} /></span>
            ))}
          </div>
        </div>
        <div className="sc-view sc-col sc-emr__bill" data-s={on(3)}>
          {['Billing', 'Spot billing', 'Medicine billing'].map((label, i) => (
            <span key={label} className="sc-line sc-in" data-s={on(3)} style={lag(0.1 + i * 0.22)}>
              <span className="sc-text">{label}</span><Tick s={on(3)} d={0.35 + i * 0.22} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

const Hrms: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines><Wire d="M76 70 H100" s={s(0)} delay={0.7} /></Lines>
    <div className="sc-tile sc-finger" style={at(10, 26, 66, 88)} data-s={step === 0 ? 'now' : s(0)}>
      <span className="sc-finger__print"><Fingerprint />{step === 0 && <i className="sc-scan" />}</span>
      <span className="sc-label">Biometric</span>
    </div>
    <div className="sc-sheet sc-rows" style={at(100, 8, 152, 124)}>
      <div className="sc-row" data-s={s(0)}>
        <span className="sc-text">Attendance</span>
        <span className="sc-dots">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="sc-pop" data-s={i === 5 ? s(0) : s(0) && 'past'} style={lag(0.9 + i * 0.1)} />)}</span>
      </div>
      <div className="sc-row" data-s={s(1)}>
        <span className="sc-text">Leave</span>
        <span className="sc-pill" data-s={s(1)}><b>Requested</b><b>Approved</b></span>
      </div>
      <div className="sc-row" data-s={s(2)}>
        <span className="sc-text">Hiring</span>
        <span className="sc-track" data-s={s(2)}><i /><i /><i /><b><UserCheck /></b></span>
      </div>
      <div className="sc-row" data-s={s(3)}>
        <span className="sc-text">Onboarding</span>
        <span className="sc-dots">{[0, 1, 2].map((i) => <Tick key={i} s={s(3)} d={0.2 + i * 0.25} />)}</span>
      </div>
    </div>
  </>
);

const Voice: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M114 70 C124 70 118 26 134 26" s={s(1)} />
      <Wire d="M190 26 C216 26 224 34 224 47" s={s(2)} />
      <Wire d="M224 93 C224 106 216 114 190 114" s={s(3)} />
      <Wire d="M134 114 C118 114 124 70 114 70" s={s(3)} delay={0.5} />
    </Lines>
    <Tile box={[8, 46, 48, 48]} s={step === 0 || step === 3 ? 'now' : s(0)} icon={Phone} label="Lead" />
    <div className="sc-wave" style={at(62, 50, 50, 40)} data-live={step === 0 || step === 3 ? (step === 0 ? 'out' : 'in') : undefined}>
      {[0.4, 0.75, 0.5, 1, 0.65, 0.9, 0.45, 0.8, 0.35].map((h, i) => <i key={i} style={{ '--i': i, '--h': h } as React.CSSProperties} />)}
    </div>
    <Tile box={[134, 3, 56, 46]} s={s(1)} icon={Mic} label="Sarvam AI" sub="to text" />
    <Tile box={[198, 47, 54, 46]} s={s(2)} icon={Brain} label="OpenAI" sub="brain" />
    <Tile box={[134, 91, 56, 46]} s={s(3)} icon={Volume2} label="Sarvam AI" sub="to speech" />
    <div className="sc-note" style={at(136, 55, 54, 30)}>
      <Bar w={92} s={s(1)} d={0.45} />
      <Bar w={60} s={s(1)} d={0.75} />
      <Bar w={84} s={s(2)} d={0.45} />
      <Bar w={44} s={s(2)} d={0.75} />
    </div>
  </>
);

const Whatsapp: React.FC<SceneProps> = ({ step, s }) => {
  const emr = step === 0 || step === 1 ? 'now' : s(0);
  return (
    <>
      <Lines>
        <Wire key={`e${step === 1}`} d="M62 38 C80 38 76 70 92 70" s={emr} />
        <Wire d="M62 102 C80 102 76 70 92 70" s={s(2)} />
        <Wire key={`m${step}`} d="M146 70 H170" s={step >= 0 ? 'now' : undefined} delay={0.45} />
      </Lines>
      <Tile box={[8, 20, 54, 36]} s={emr} icon={Stethoscope} label="EMR" />
      <Tile box={[8, 84, 54, 36]} s={s(2)} icon={Users} label="CRM" />
      <Tile box={[92, 48, 54, 44]} s={step >= 0 ? 'now' : undefined} icon={MessageCircle} label="Meta API" />
      <div className="sc-phone sc-chat" style={at(170, 4, 82, 132)}>
        <span className="sc-chat__head"><i /><Bar w={46} always /></span>
        {['Prescription', 'Appointment', 'Follow-up'].map((label, i) => (
          <span key={label} className="sc-bubble sc-in" data-s={s(i)} style={lag(0.8)}>
            <span className="sc-text">{label}</span>
            <span className="sc-line"><Bar w={62} s={s(i) && 'past'} d={0.95} /><Tick double s={s(i)} d={1.25} /></span>
          </span>
        ))}
      </div>
    </>
  );
};

const Crm: React.FC<SceneProps> = ({ s }) => (
  <>
    <Lines>
      <Wire d="M100 44 H124" s={s(1)} />
      <Wire d="M188 82 V90 H36 V98" s={s(3)} />
      <Wire d="M64 115 H152" s={s(3)} delay={0.5} />
    </Lines>
    <i className="sc-sheet sc-ghost" style={at(18, 8, 74, 40)} />
    <div className="sc-sheet sc-lead sc-drop" style={at(10, 16, 90, 56)} data-s={s(0)}>
      <span className="sc-line"><Home /><span className="sc-label">New lead</span></span>
      <Bar w={86} s={s(0) && 'past'} d={0.4} />
      <Bar w={58} s={s(0) && 'past'} d={0.55} />
    </div>
    <div className="sc-sheet sc-rows" style={at(124, 6, 128, 76)}>
      {([[Phone, 'Call', 1, 0.4], [Bot, 'AI voice call', 1, 0.8], [MessageCircle, 'WhatsApp', 2, 0.2]] as const).map(([Icon, label, k, d]) => (
        <div key={label} className="sc-row" data-s={s(k)}>
          <span className="sc-line"><Icon /><span className="sc-text">{label}</span></span>
          <Tick s={s(k)} d={d} />
        </div>
      ))}
    </div>
    <Tile box={[8, 98, 56, 34]} s={s(3)} icon={Server} label="REST API" />
    <div className="sc-tile sc-tile--row" style={at(152, 98, 100, 34)} data-s={s(3)}>
      <Database /><span className="sc-label">Supabase</span>
      <span className="sc-cells">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="sc-pop" data-s={i === 5 ? s(3) : s(3) && 'past'} style={lag(0.9 + i * 0.09)} />)}</span>
    </div>
  </>
);

const Slack: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines><Wire key={step} d="M108 70 H130" s={step >= 0 ? 'now' : undefined} delay={0.35} /></Lines>
    <div className="sc-sheet sc-slack" style={at(8, 10, 100, 120)}>
      <span className="sc-line sc-slack__head"><Hash /><Bar w={52} always /></span>
      {['entry', 'break', 'exit'].map((word, i) => (
        <span key={word} className="sc-slack__msg sc-in" data-s={s(i)}>
          <span className="sc-face"><User /></span><code>/{word}</code><Tick s={s(i)} d={0.4} />
        </span>
      ))}
    </div>
    <div className="sc-sheet sc-table" style={at(130, 10, 122, 120)}>
      {['Entry', 'Break', 'Exit', 'Hours'].map((h) => <span key={h} className="sc-table__th">{h}</span>)}
      {['09:30', '0:45', '18:30', '8:15'].map((v, i) => (
        <span key={v} className="sc-table__td" data-s={s(i)}><b className="sc-in" data-s={s(i)} style={lag(0.75)}>{v}</b></span>
      ))}
      {Array.from({ length: 12 }, (_, i) => <span key={i} className="sc-table__td"><Bar w={62} always /></span>)}
    </div>
  </>
);

const Calling: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M62 50 C96 10 164 10 198 50" s={s(0)} />
      <Wire d="M103 78 C82 78 82 70 62 70" s={s(1)} />
      <Wire d="M157 78 C178 78 178 70 198 70" s={s(2)} />
      <Wire d="M130 96 V108" s={s(3)} />
    </Lines>
    <span className="sc-tag" style={at(108, 10, 44, 14)} data-s={s(0)}>Direct</span>
    <Tile box={[8, 40, 54, 46]} s={step >= 0 && step < 3 ? 'now' : s(0)} icon={Headphones} label="Agent" rings={step === 1} />
    <Tile box={[198, 40, 54, 46]} s={step === 0 || step === 2 ? 'now' : s(0)} icon={User} label="Lead" rings={step === 0 || step === 2} />
    <Tile box={[103, 58, 54, 38]} s={step === 1 || step === 2 ? 'now' : s(1)} icon={Server} label="Vobiz" />
    {[8, 198].map((x) => (
      <span key={x} className="sc-plate" style={at(x, 92, 54, 16)} data-s={s(2)}>
        <b>+91 98…</b><b><Lock />••• •••</b>
      </span>
    ))}
    <div className="sc-sheet sc-log" style={at(74, 108, 112, 26)} data-s={s(3)}>
      {['ring', 'talk', 'end'].map((word, i) => (
        <span key={word} data-s={i === 2 ? s(3) : s(3) && 'past'} style={lag(0.4 + i * 0.3)}><i />{word}</span>
      ))}
    </div>
  </>
);

const Calendar: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M86 60 H112" s={s(1)} />
      <Wire d="M148 60 H164" s={s(1)} delay={0.35} />
      <Wire d="M164 80 H148" s={s(2)} delay={0.5} />
      <Wire d="M112 80 H86" s={s(2)} delay={0.8} />
    </Lines>
    <div className="sc-phone sc-todo" style={at(10, 6, 76, 128)}>
      <span className="sc-label">To-do</span>
      {[70, 52].map((w) => <span key={w} className="sc-todo__row"><i className="sc-box" /><Bar w={w} always /></span>)}
      <span className="sc-todo__row sc-todo__row--new sc-in" data-s={s(0)}>
        <i className="sc-box"><Tick s={s(3)} d={0.8} /></i>
        <span className="sc-swap" data-s={s(2)} style={lag(0.9)}><b>Tue</b><b>Thu</b></span>
        <Flag />
      </span>
      <span className="sc-bell sc-pop" data-s={s(3)}><Bell /></span>
    </div>
    <div className="sc-tile sc-sync" style={at(112, 52, 36, 36)} data-s={step === 1 || step === 2 ? 'now' : s(1)}>
      <span style={{ transform: `rotate(${Math.max(step, 0) * 180}deg)` }}><RefreshCw /></span>
    </div>
    <div className="sc-sheet sc-cal" style={at(164, 12, 88, 116)}>
      <span className="sc-line sc-cal__head"><CalendarDays /><span className="sc-label">Calendar</span></span>
      <div className="sc-cal__grid">
        {['M', 'T', 'W', 'T', 'F'].map((d, i) => <span key={i} className="sc-sub">{d}</span>)}
        {Array.from({ length: 20 }, (_, i) => <i key={i} />)}
        <b className="sc-event" data-s={s(1)} style={{ '--to': step >= 2 ? '200%' : '0%', ...lag(step === 1 ? 0.7 : 0) } as React.CSSProperties} />
      </div>
    </div>
  </>
);

const Blog: React.FC<SceneProps> = ({ step, s }) => (
  <div className="sc-sheet sc-browser" style={at(10, 6, 240, 128)}>
    <span className="sc-browser__bar"><i /><i /><i /><span /></span>
    <div className="sc-browser__view">
      <div className="sc-blog" data-open={step >= 1 || undefined}>
        <div className="sc-blog__list">
          <span className="sc-line">{[24, 18, 21].map((w, i) => <i key={w} className="sc-chip" style={{ width: `${w}%` }} data-s={i === 1 ? s(0) : undefined} />)}</span>
          <div className="sc-blog__cards">
            {[0, 1, 2].map((i) => (
              <span key={i} className="sc-post" data-off={(step >= 0 && i !== 1) || undefined}><i /><Bar w={84} always /><Bar w={56} always /></span>
            ))}
          </div>
        </div>
        <div className="sc-blog__post">
          <i className="sc-blog__night" data-s={s(2)} />
          <span className="sc-serif">Aa</span>
          <div className="sc-col">
            <Bar w={88} s={s(1)} d={0.45} /><Bar w={74} s={s(1) && 'past'} d={0.6} /><Bar w={80} s={s(1) && 'past'} d={0.7} />
            <div className="sc-code">
              {[[18, 40], [30, 26], [12, 48]].map(([a, b], i) => (
                <span key={i} className="sc-line"><Bar w={a} s={s(2)} d={0.5 + i * 0.15} /><Bar w={b} s={s(2) && 'past'} d={0.6 + i * 0.15} /></span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const AttendanceApp: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M84 70 H108" s={s(2)} delay={0.5} />
      <Wire d="M152 70 H172" s={s(3)} />
    </Lines>
    <div className="sc-phone sc-app" style={at(8, 4, 76, 132)}>
      <div className="sc-view sc-app__view" data-s={step <= 0 ? 'now' : undefined}>
        <span className="sc-face sc-face--lg"><User /></span>
        <span className="sc-btn" data-s={s(0)}>Google sign-in</span>
        <Tick s={s(0)} d={0.7} />
      </div>
      <div className="sc-view sc-app__view" data-s={step >= 1 ? 'now' : undefined}>
        <span className="sc-check" data-s={s(2)}>
          <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" /><circle cx="20" cy="20" r="17" pathLength={1} /></svg>
          <UserCheck />
        </span>
        <span className="sc-label">{step >= 2 ? 'Checked in' : 'Check in'}</span>
      </div>
      <span className="sc-push" data-s={step === 1 ? 'now' : undefined}><Bell /><Bar w={58} always /></span>
    </div>
    <Tile box={[108, 48, 44, 44]} s={s(2)} icon={Database} label="Firestore" />
    <div className="sc-sheet sc-admin" style={at(172, 14, 80, 112)}>
      <span className="sc-label">Admin</span>
      {[66, 52].map((w) => <span key={w} className="sc-line"><span className="sc-face"><User /></span><Bar w={w * 0.7} always /></span>)}
      <span className="sc-line sc-in" data-s={s(3)} style={lag(0.45)}><span className="sc-face" data-s={s(3)}><User /></span><Bar w={36} s={s(3)} d={0.6} /><Tick s={s(3)} d={0.9} /></span>
    </div>
  </>
);

const Erp: React.FC<SceneProps> = ({ s }) => {
  const quad = (k: number, x: number, y: number, Icon: LucideIcon, label: string, body: React.ReactNode) => (
    <div className="sc-tile sc-quad" style={at(x, y, 118, 60)} data-s={s(k)}>
      <span className="sc-line"><Icon /><span className="sc-label">{label}</span></span>
      <div className="sc-quad__body">{body}</div>
    </div>
  );
  return (
    <>
      {quad(0, 8, 8, Wallet, 'Finance', (
        <div className="sc-col">
          {['Debit', 'Credit'].map((w, i) => <span key={w} className="sc-line"><span className="sc-sub">{w}</span><Bar w={62} s={s(0)} d={0.2 + i * 0.35} /></span>)}
        </div>
      ))}
      {quad(1, 134, 8, Briefcase, 'HR', (
        <div className="sc-faces">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="sc-face sc-pop" data-s={i === 4 ? s(1) : s(1) && 'past'} style={lag(0.15 + i * 0.12)}><User /></span>)}</div>
      ))}
      {quad(2, 8, 72, Warehouse, 'Inventory', (
        <div className="sc-stacks">{[3, 2, 3].map((n, i) => (
          <span key={i}>{Array.from({ length: n * 2 }, (_, j) => <i key={j} className="sc-pop" data-s={i === 1 && j === 3 ? s(2) : s(2) && 'past'} style={lag(0.1 + (i * 4 + j) * 0.06)} />)}</span>
        ))}</div>
      ))}
      {quad(3, 134, 72, TrendingUp, 'Sales', (
        <div className="sc-columns">{[0.35, 0.5, 0.42, 0.66, 0.6, 0.95].map((h, i) => <i key={i} data-s={i === 5 ? s(3) : s(3) && 'past'} style={{ height: `${h * 100}%`, ...lag(0.1 + i * 0.09) }} />)}</div>
      ))}
    </>
  );
};

const PropertyApp: React.FC<SceneProps> = ({ step, s }) => (
  <>
    <Lines>
      <Wire d="M56 82 V114 H96" s={s(1)} />
      <Wire d="M152 114 H174" s={s(1)} delay={0.5} />
    </Lines>
    <div className="sc-sheet sc-browser sc-site" style={at(8, 8, 98, 74)} data-s={s(0)}>
      <span className="sc-browser__bar"><Globe /><span /></span>
      <div className="sc-site__grid">{[0, 1, 2, 3].map((i) => <span key={i} className="sc-pop" data-s={s(0) && 'past'} style={lag(0.1 + i * 0.12)}><Home /></span>)}</div>
    </div>
    <Tile box={[96, 95, 56, 38]} s={s(1)} icon={Server} label="REST APIs" />
    <div className="sc-phone sc-listing" style={at(174, 4, 78, 132)}>
      <span className="sc-listing__search" data-s={s(3)}><Search /><Bar w={40} always /><SlidersHorizontal /></span>
      <span className="sc-listing__tabs" data-s={s(2)}><i /><User /><Briefcase /></span>
      {[0, 1, 2].map((i) => (
        <span key={i} className="sc-listing__card sc-in" data-s={i === 1 ? (step === 3 ? 'now' : s(2) && 'past') : s(2) && 'past'} data-off={(step === 3 && i !== 1) || undefined} style={lag(0.2 + i * 0.16)}>
          <Home /><span className="sc-col"><Bar w={80} always /><Bar w={50} always /></span>
        </span>
      ))}
    </div>
  </>
);

const SCENES: Record<string, React.FC<SceneProps>> = {
  'emr-healthcare': Emr,
  hrms: Hrms,
  'ai-voice-calling': Voice,
  'whatsapp-automation': Whatsapp,
  'crm-real-estate': Crm,
  'slack-bot': Slack,
  'in-app-calling-bridge': Calling,
  'calendar-todo-app': Calendar,
  'blog-website': Blog,
  'attendance-tracker-app': AttendanceApp,
  'erp-website': Erp,
  'real-estate-app': PropertyApp,
};

const Stage: React.FC<{ id: string; step: number }> = React.memo(({ id, step }) => {
  const Scene = SCENES[id];
  if (!Scene) return null;
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene__stage">
        <Scene step={step} s={(k) => (step === k ? 'now' : step > k ? 'past' : undefined)} />
      </div>
    </div>
  );
});
Stage.displayName = 'Stage';

/** The bar of one step. While the step plays it fills up; its end is the clock. */
export const StepBar: React.FC<{ state: State; onEnd: () => void }> = ({ state, onEnd }) => (
  <span className="sc-rail" data-s={state}>
    <i onAnimationEnd={onEnd} />
  </span>
);

const stateOf = (i: number, step: number): State => (step === i ? 'now' : step > i ? 'past' : undefined);

/** A card's scene: it plays while it is on screen, with the step named below. */
export const CardScene: React.FC<{ id: string; flow: FlowStep[]; offbeat?: boolean }> = ({ id, flow, offbeat }) => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeenAtRest(ref, 0.5);
  const { step, next } = useFlow(flow.length, seen);
  const shown = Math.max(step, 0);
  return (
    <div ref={ref} className="pc-scene" data-playing={seen || undefined} data-offbeat={offbeat || undefined} aria-hidden="true">
      <Stage id={id} step={step} />
      <div className="pc-scene__foot">
        <span className="pc-scene__count">{shown + 1}/{flow.length}</span>
        <span className="pc-scene__title" key={shown}>{flow[shown].title}</span>
        <span className="pc-scene__rail">
          {flow.map((item, i) => <StepBar key={item.title} state={stateOf(i, step)} onEnd={next} />)}
        </span>
      </div>
    </div>
  );
};

// The dialog lands before its scene starts.
const LAND_MS = 420;

/** The dialog's version: the scene large, with its steps as buttons under it. */
export const HowItWorks: React.FC<{ id: string; flow: FlowStep[] }> = ({ id, flow }) => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeenAtRest(ref, 0.3);
  const [landed, setLanded] = useState(false);
  const [paused, setPaused] = useState(false);
  const { step, setStep, next, reduce } = useFlow(flow.length, landed, 0);
  useEffect(() => {
    const timer = window.setTimeout(() => setLanded(true), LAND_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div ref={ref} className="flow" data-playing={(seen && landed && !paused) || undefined}>
      <div className="flow__stage">
        <Stage id={id} step={step} />
        <span className="flow__sample">Illustration with sample data</span>
        {!reduce && (
          <GlassButton
            size="sm"
            className="flow__play"
            icon={paused ? <Play /> : <Pause />}
            onClick={() => setPaused((was) => !was)}
            aria-label={paused ? 'Play the animation' : 'Pause the animation'}
          />
        )}
      </div>
      <ol className="flow__steps">
        {flow.map((item, i) => (
          <li key={item.title}>
            {/* Picking a step holds the scene there, to read it in peace. */}
            <button
              type="button"
              className="flow__step"
              aria-current={step === i ? 'step' : undefined}
              onClick={() => {
                setPaused(true);
                setStep(i);
              }}
            >
              <StepBar state={stateOf(i, step)} onEnd={next} />
              <span className="flow__title">{item.title}</span>
              <span className="flow__detail">{item.detail}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
};
