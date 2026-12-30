import type { SectionId } from '@/lib/activeSection';

// Opens the portfolio assistant (components/AssistantBot.tsx) from anywhere on
// the page: the header, the hero's question bar, a section's question, the
// search palette, a project, the footer.

export interface AssistantCall {
  /** Asked straight away. Left out: the panel just opens. */
  question?: string;
  /** What it has already answered to that out on the page (ChikuGuide.tsx): the chat goes on from there. */
  answer?: string;
  /** Open on the message form instead of the chat. */
  write?: boolean;
}

const EVENT = 'portfolio:assistant';

export const askAssistant = (call: AssistantCall = {}) => window.dispatchEvent(new CustomEvent(EVENT, { detail: call }));

export function onAskAssistant(fn: (call: AssistantCall) => void): () => void {
  const on = (event: Event) => fn((event as CustomEvent<AssistantCall>).detail);
  window.addEventListener(EVENT, on);
  return () => window.removeEventListener(EVENT, on);
}

/** What the assistant offers while each section is being read. */
export const SECTION_ASK: Record<SectionId, { label: string; question: string }> = {
  hero: { label: 'Ask about Ayush', question: 'Give me a quick summary of Ayush.' },
  experience: { label: 'Ask about his work', question: 'What does Ayush do at aNquest Media?' },
  projects: { label: 'Ask about a project', question: 'Which AI projects has he built?' },
  skills: { label: 'Ask about his stack', question: 'What is his tech stack?' },
  education: { label: 'Ask about his degree', question: 'What did Ayush study?' },
  contact: { label: 'Ask before you write', question: 'Is he open to new roles?' },
};
