import React from 'react';
import { AudioLines, BellRing, Braces, Database, Kanban, PhoneCall, Radio, Smartphone, Webhook, Wrench, type LucideIcon } from 'lucide-react';
import { MARK_COLORS, TOOL_MARKS } from '@/data/toolMarks';

// Tools without a mark of their own in data/toolMarks.ts.
const TOOL_ICONS: Record<string, LucideIcon> = {
  SQL: Database,
  'React Native': Smartphone,
  'REST APIs': Braces,
  Webhooks: Webhook,
  'Firebase Cloud Messaging (FCM)': BellRing,
  'Sarvam AI (STT / TTS)': AudioLines,
  LiveKit: Radio,
  'Vobiz Voice API': PhoneCall,
  'Agile / Scrum & Code Reviews': Kanban,
};

/**
 * A tool's mark, by its name in data/skills.ts. It is drawn in --tone, the
 * tool's own colour (toolTone in lib/toolTone.ts, .kb-tone in index.css);
 * black marks take the colour of the text.
 */
export const ToolMark: React.FC<{ name: string }> = ({ name }) => {
  const path = TOOL_MARKS[name];
  if (!path) {
    const Icon = TOOL_ICONS[name] ?? Wrench;
    return <Icon className="kb-mark" strokeWidth={1.7} aria-hidden="true" />;
  }
  const { fills, under, ink } = MARK_COLORS[name] ?? {};
  return (
    <svg className="kb-mark" viewBox="0 0 24 24" fill="currentColor" data-ink={ink || undefined} aria-hidden="true">
      {under && <path d={under[0]} fill={under[1]} />}
      {fills ? path.split(/(?=M)/).map((d, i) => <path key={i} d={d} fill={fills[i]} />) : <path d={path} />}
    </svg>
  );
};
