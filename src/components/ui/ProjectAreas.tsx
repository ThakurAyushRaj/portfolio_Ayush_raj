import React from 'react';
import {
  AppWindow, AudioLines, BadgeCheck, Bell, BookOpen, Bot, Boxes, Brain, CalendarDays, CalendarOff, CalendarPlus, Clock, EyeOff, FileText,
  Fingerprint, FolderOpen, Home, KeyRound, LayoutDashboard, LifeBuoy, LockKeyhole, LogIn, Megaphone, MessageCircle, MessageSquareText,
  MessagesSquare, Monitor, MousePointer2, Newspaper, Palette, PhoneForwarded, PhoneOutgoing, Pill, Receipt, Search, ShieldCheck,
  ShoppingCart, SlidersHorizontal, Smartphone, Stethoscope, Table2, Terminal, TrendingUp, User, UserCheck, UserPlus, UserSearch, Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { ProjectArea } from '@/data/projects';

/**
 * What a project is made of, told twice: as badges at the top of its dialog,
 * to be seen at a glance, and explained one by one further down, all of it in
 * the open. A badge leads to its explanation, but nothing is hidden behind it
 * ("Project areas" in index.css). After 21st "Feature Section".
 */

const ICONS: Record<string, LucideIcon> = {
  admin: ShieldCheck,
  agent: Bot,
  articles: Newspaper,
  attendance: Fingerprint,
  billing: Receipt,
  bridge: PhoneForwarded,
  calls: PhoneOutgoing,
  commands: Terminal,
  control: SlidersHorizontal,
  dashboard: LayoutDashboard,
  departments: FolderOpen,
  direct: Monitor,
  doctors: Stethoscope,
  hours: Clock,
  interface: AppWindow,
  interviews: MessagesSquare,
  inventory: Boxes,
  leads: UserPlus,
  leave: CalendarOff,
  line: AudioLines,
  listings: Home,
  masking: EyeOff,
  meta: BadgeCheck,
  mobile: Smartphone,
  models: Brain,
  motion: MousePointer2,
  notices: Megaphone,
  onboarding: UserCheck,
  orders: ShoppingCart,
  otp: LockKeyhole,
  pages: BookOpen,
  patients: CalendarDays,
  performance: TrendingUp,
  permissions: KeyRound,
  prescriptions: Pill,
  profile: User,
  prompts: SlidersHorizontal,
  records: FileText,
  recruitment: UserSearch,
  reminder: Bell,
  save: CalendarPlus,
  search: Search,
  sheet: Table2,
  signin: LogIn,
  staff: Users,
  summary: MessageSquareText,
  support: LifeBuoy,
  themes: Palette,
  tools: Wrench,
  whatsapp: MessageCircle,
};

const Mark: React.FC<{ icon: string }> = ({ icon }) => {
  const Icon = ICONS[icon] ?? BadgeCheck;
  return <Icon aria-hidden="true" />;
};

const idOf = (project: string, i: number) => `part-${project}-${i}`;

/** Brings an explanation into view and lights it up for a moment. */
const goTo = (id: string) => {
  const part = document.getElementById(id);
  if (!part) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  part.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
  part.focus({ preventScroll: true });
};

interface Props {
  project: string;
  areas: ProjectArea[];
}

export const AreaBadges: React.FC<Props> = ({ project, areas }) => (
  <ul className="area-badges" aria-label="What is in this project">
    {areas.map(({ name, icon }, i) => (
      <li key={name}>
        <button type="button" onClick={() => goTo(idOf(project, i))}><Mark icon={icon} />{name}</button>
      </li>
    ))}
  </ul>
);

export const ProjectAreas: React.FC<Props> = ({ project, areas }) => (
  <div className="areas" data-n={areas.length}>
    {areas.map(({ name, icon, what, points }, i) => (
      <div key={name} className="areas__part" id={idOf(project, i)} tabIndex={-1}>
        <h5><Mark icon={icon} />{name}</h5>
        <p>{what}</p>
        {points && <ul>{points.map((point) => <li key={point}>{point}</li>)}</ul>}
      </div>
    ))}
  </div>
);
