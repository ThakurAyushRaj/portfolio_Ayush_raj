import React, { useState, useEffect, useRef, useId } from 'react';
import { Search, CornerDownLeft, Github, Mail, FileText, Code2, User, Briefcase, Sparkles } from 'lucide-react';
import { CloseButton } from '@/components/ui/CloseButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { AiFace } from '@/components/ui/AiFace';
import { ASSISTANT } from '@/data/site';
import { smoothScrollTo } from '@/lib/smoothScroll';
import { askAssistant } from '@/lib/assistant';
import { showProject } from '@/lib/projectLink';

interface CommandItem {
  id: string;
  title: string;
  category: 'Assistant' | 'Navigation' | 'Projects' | 'Links & Actions';
  icon: React.ReactNode;
  kind: 'ask' | 'jump' | 'link' | 'download';
  action: () => void;
  keywords?: string;
}

type Scope = 'All' | Exclude<CommandItem['category'], 'Assistant'>;
const SCOPES: Scope[] = ['All', 'Navigation', 'Projects', 'Links & Actions'];
const SCOPE_LABEL: Record<Scope, string> = {
  All: 'All',
  Navigation: 'Sections',
  Projects: 'Projects',
  'Links & Actions': 'Links',
};
const KIND_LABEL: Record<CommandItem['kind'], string> = {
  ask: 'Ask',
  jump: 'Jump',
  link: 'Open',
  download: 'Download',
};

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wraps the parts of `text` that match any search word in <mark>. */
const highlight = (text: string, words: string[]) => {
  if (words.length === 0) return text;
  const re = new RegExp(`(${words.map(escapeRe).join('|')})`, 'ig');
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="cp-mark">
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
};

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [scope, setScope] = useState<Scope>('All');
  const paletteId = useId();

  const handleScrollTo = (id: string) => {
    onClose();
    const element = document.getElementById(id);
    if (element) {
      smoothScrollTo(id === 'hero' ? 0 : element);
    }
  };

  const handleProject = (id: string) => {
    onClose();
    showProject(id);
  };

  const handleOpenLink = (url: string) => {
    onClose();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadResume = () => {
    onClose();
    const link = document.createElement('a');
    link.href = '/Ayush_Raj_CV.pdf';
    link.download = 'Ayush_Raj_CV.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const items: CommandItem[] = [
    // Navigation
    { id: 'nav-hero', title: 'Go to top', category: 'Navigation', icon: <User className="w-4 h-4" />, kind: 'jump', action: () => handleScrollTo('hero'), keywords: 'home top intro bio' },
    { id: 'nav-experience', title: 'Go to Experience', category: 'Navigation', icon: <Briefcase className="w-4 h-4" />, kind: 'jump', action: () => handleScrollTo('experience'), keywords: 'work sde job timeline' },
    { id: 'nav-projects', title: 'Go to Projects', category: 'Navigation', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleScrollTo('projects'), keywords: 'case studies work apps repository' },
    { id: 'nav-skills', title: 'Go to Skills', category: 'Navigation', icon: <Sparkles className="w-4 h-4" />, kind: 'jump', action: () => handleScrollTo('skills'), keywords: 'react node typescript mern stack tools' },
    { id: 'nav-education', title: 'Go to Education', category: 'Navigation', icon: <FileText className="w-4 h-4" />, kind: 'jump', action: () => handleScrollTo('education'), keywords: 'btech college iimt bseb cbse degree academic' },
    { id: 'nav-contact', title: 'Go to Contact', category: 'Navigation', icon: <Mail className="w-4 h-4" />, kind: 'jump', action: () => handleScrollTo('contact'), keywords: 'email message hire touch connect' },

    // Projects
    { id: 'proj-emr', title: 'EMR Healthcare (aNquest Media)', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('emr-healthcare'), keywords: 'anquest emr healthcare hospital clinic patient appointment prescription medicine billing inventory doctor staff super admin react typescript node supabase' },
    { id: 'proj-hrms', title: 'HRMS (aNquest Media)', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('hrms'), keywords: 'anquest hrms human resource management attendance biometric schedule shift leave appraisal performance recruitment interview hiring onboarding department notice react node express mongodb' },
    { id: 'proj-crm', title: 'CRM Real Estate (aNquest Media)', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('crm-real-estate'), keywords: 'anquest crm real estate lead assign permission react typescript node supabase postgresql rest api' },
    { id: 'proj-whatsapp', title: 'WhatsApp Automation (EMR & CRM)', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('whatsapp-automation'), keywords: 'meta whatsapp business api automation leads otp login password review appointment prescription leave template message' },
    { id: 'proj-ai-calling', title: 'AI Voice Calling Agent (OpenAI, Sarvam AI, LiveKit)', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('ai-voice-calling'), keywords: 'ai voice calling agent openai claude llm prompt hallucination temperature tool calling permissions sarvam stt tts speech livekit plivo latency real-time' },
    { id: 'proj-slack', title: 'Slack Attendance Bot (GitHub Repo)', category: 'Projects', icon: <Github className="w-4 h-4" />, kind: 'link', action: () => handleOpenLink('https://github.com/ThakurAyushRaj/SLACK-ATTENDANCE'), keywords: 'node express slack api sheets attendance bot github clone' },
    { id: 'proj-vobiz', title: 'In-App & Bridge Calling (Vobiz API)', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('in-app-calling-bridge'), keywords: 'vobiz crm browser voice calling bridge masked telephony' },
    { id: 'proj-calendar', title: 'Google Calendar To-Do App (GitHub Repo)', category: 'Projects', icon: <Github className="w-4 h-4" />, kind: 'link', action: () => handleOpenLink('https://github.com/ThakurAyushRaj/Google-Calender-Intregeted-To-Do-App-React-Native-'), keywords: 'react native google calendar to do app task manager expo github clone' },
    { id: 'proj-blog', title: 'Blog Website', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('blog-website'), keywords: 'react tailwind gsap animated blog estate journal crm directory live website github repo code' },
    { id: 'proj-attendance', title: 'Attendance Tracker App (GitHub Repo)', category: 'Projects', icon: <Github className="w-4 h-4" />, kind: 'link', action: () => handleOpenLink('https://github.com/ThakurAyushRaj/Google-Auth_FCM-Notification_Admin-Pannel_Attendence-Tracker_App-React-Native-'), keywords: 'react native expo supabase firebase fcm push notifications attendance tracker check in salary google auth github clone' },
    { id: 'proj-erp', title: 'ERP Website System', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('erp-website'), keywords: 'react typescript dashboard employees inventory orders reports erp website live github repo code' },
    { id: 'proj-realestate', title: 'Real Estate Property App (React Native CLI)', category: 'Projects', icon: <Code2 className="w-4 h-4" />, kind: 'jump', action: () => handleProject('real-estate-app'), keywords: 'real estate property listing mobile app react native cli rest api magicbricks' },

    // Links & Actions
    { id: 'link-github', title: 'GitHub Profile (ThakurAyushRaj)', category: 'Links & Actions', icon: <Github className="w-4 h-4" />, kind: 'link', action: () => handleOpenLink('https://github.com/ThakurAyushRaj'), keywords: 'code repos thakurayushraj' },
    { id: 'link-linkedin', title: 'LinkedIn Profile (Ayush Raj)', category: 'Links & Actions', icon: <User className="w-4 h-4" />, kind: 'link', action: () => handleOpenLink('https://www.linkedin.com/in/ayush-raj-8348a9260'), keywords: 'linkedin network profile' },
    { id: 'link-email', title: 'Email (rajayush226@gmail.com)', category: 'Links & Actions', icon: <Mail className="w-4 h-4" />, kind: 'link', action: () => handleOpenLink('mailto:rajayush226@gmail.com'), keywords: 'mail message contact rajayush226' },
    { id: 'link-resume', title: 'Download resume / CV', category: 'Links & Actions', icon: <FileText className="w-4 h-4" />, kind: 'download', action: handleDownloadResume, keywords: 'cv resume pdf download' },
  ];

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  // Every word must match somewhere; titles that start with (or contain) the
  // query rank above keyword-only matches. Category order stays fixed.
  const found = SCOPES.slice(1).flatMap((category) => {
    if (scope !== 'All' && scope !== category) return [];
    return items
      .filter((item) => item.category === category)
      .map((item, order) => {
        const title = item.title.toLowerCase();
        const haystack = `${title} ${item.category.toLowerCase()} ${item.keywords || ''}`;
        if (!words.every((w) => haystack.includes(w))) return null;
        const q = words.join(' ');
        const rank = !q ? 0 : title.startsWith(q) ? 0 : words.every((w) => title.includes(w)) ? 1 : 2;
        return { item, rank, order };
      })
      .filter((x): x is { item: CommandItem; rank: number; order: number } => x !== null)
      .sort((a, b) => a.rank - b.rank || a.order - b.order)
      .map((x) => x.item);
  });

  // The assistant takes any question: first in line with nothing typed or
  // nothing found, otherwise after the results.
  const question = query.trim();
  const ask: CommandItem = {
    id: 'ask-ai',
    title: question ? `Ask ${ASSISTANT}, the AI assistant: “${question}”` : `Ask ${ASSISTANT}, the AI assistant, about Ayush`,
    category: 'Assistant',
    icon: <AiFace className="w-5 h-5" />,
    kind: 'ask',
    action: () => {
      onClose();
      askAssistant(question ? { question } : {});
    },
  };
  const filteredItems = (!question && scope === 'All' ? [ask] : []).concat(found, question ? [ask] : []);

  const countFor = (sc: Scope) =>
    items.filter((item) => {
      if (sc !== 'All' && item.category !== sc) return false;
      const haystack = `${item.title} ${item.category} ${item.keywords || ''}`.toLowerCase();
      return words.every((w) => haystack.includes(w));
    }).length;

  // Focus input when the palette opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setScope('All');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // On close, focus goes back to whatever opened the palette (the navbar's
  // search button, or wherever Ctrl/⌘K was pressed), so Tab carries on from
  // there instead of starting over at the top of the page.
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!isOpen) return;
    const from = document.activeElement;
    returnFocus.current = from instanceof HTMLElement && from !== document.body ? from : null;
    return () => {
      const el = returnFocus.current;
      returnFocus.current = null;
      if (el?.isConnected) el.focus({ preventScroll: true });
    };
  }, [isOpen]);

  // Keyboard: arrows move, Enter runs, Tab switches the filter, Esc closes
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < filteredItems.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredItems.length - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        filteredItems[selectedIndex]?.action();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const step = e.shiftKey ? -1 : 1;
        setScope((prev) => SCOPES[(SCOPES.indexOf(prev) + step + SCOPES.length) % SCOPES.length]);
        setSelectedIndex(0);
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredItems, selectedIndex, onClose]);

  // Keep the selected row in view
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${selectedIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, scope]);

  if (!isOpen) return null;

  const optionId = (index: number) => `${paletteId}-opt-${index}`;
  let lastCategory = '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command menu"
      className="cp-scrim fixed inset-0 z-50 flex items-start justify-center pt-14 md:pt-24 px-3 sm:px-4"
      onClick={onClose}
      data-lenis-prevent
    >
      <div className="cp-panel w-full max-w-xl flex flex-col max-h-[78vh] relative" onClick={(e) => e.stopPropagation()}>
        {/* Search field */}
        <div className="cp-head flex items-center gap-3 px-4">
          <Search className="cp-head__icon w-5 h-5 flex-shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${paletteId}-list`}
            aria-activedescendant={filteredItems.length ? optionId(selectedIndex) : undefined}
            aria-label="Search sections, projects and links, or ask a question"
            placeholder="Search, or ask a question…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            className="cp-input w-full py-4 bg-transparent focus:outline-none text-base"
            autoComplete="off"
            spellCheck={false}
          />
          <CloseButton size="sm" label="Close command menu" hint onClick={onClose} />
        </div>

        {/* Filter chips */}
        <div className="cp-scopes flex items-center gap-1.5 px-3 py-2 overflow-x-auto" role="tablist" aria-label="Filter results">
          {SCOPES.map((sc) => {
            const count = countFor(sc);
            return (
              <GlassButton
                key={sc}
                size="xs"
                role="tab"
                aria-selected={scope === sc}
                onClick={() => {
                  setScope(sc);
                  setSelectedIndex(0);
                  inputRef.current?.focus();
                }}
              >
                {SCOPE_LABEL[sc]}
                <span className="cp-scope__count">{count}</span>
              </GlassButton>
            );
          })}
        </div>

        {/* Results */}
        <div ref={listRef} id={`${paletteId}-list`} role="listbox" className="cp-list overflow-y-auto overscroll-contain px-2 pb-2">
          {found.length === 0 && (
            <p className="cp-none">Nothing here matches &ldquo;{query}&rdquo;. The assistant may know.</p>
          )}
          {filteredItems.map((item, index) => {
              const isSelected = index === selectedIndex;
              const heading = scope === 'All' && item.category !== 'Assistant' && item.category !== lastCategory ? SCOPE_LABEL[item.category] : null;
              lastCategory = item.category;
              return (
                <React.Fragment key={item.id}>
                  {heading && (
                    <div className="cp-group" role="presentation">
                      {heading}
                    </div>
                  )}
                  <button
                    type="button"
                    id={optionId(index)}
                    data-index={index}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => item.action()}
                    onMouseMove={() => !isSelected && setSelectedIndex(index)}
                    className={`cp-item ${isSelected ? 'is-selected' : ''} ${item.kind === 'ask' ? 'cp-item--ask' : ''}`}
                  >
                    <span className="cp-item__icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="cp-item__title">{item.kind === 'ask' ? item.title : highlight(item.title, words)}</span>
                    <span className="cp-item__kind">
                      {isSelected ? (
                        <>
                          {KIND_LABEL[item.kind]}
                          <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        </>
                      ) : (
                        KIND_LABEL[item.kind]
                      )}
                    </span>
                  </button>
                </React.Fragment>
              );
            })}
        </div>

      </div>
    </div>
  );
};
