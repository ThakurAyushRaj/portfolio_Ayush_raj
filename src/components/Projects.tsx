import React, { useState, useEffect } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { gridStagger, riseItem, reflow } from '@/lib/motionVariants';
import { Github, Check, ArrowUpRight, AlertTriangle, ShieldCheck, Cpu, Copy, Layers, X, BookOpen, ExternalLink, Smartphone, LayoutGrid, Building2, Bot, Code2 } from 'lucide-react';
import { GlassIcons, GlassIconsItem } from '@/components/ui/glass-icons';
import { GlassIcon } from '@/components/ui/GlassIcon';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { SpotlightCard } from '@/components/ui/SpotlightCard';

interface ProjectCaseStudy {
  id: string;
  indexNum: string;
  title: string;
  subtitle: string;
  company?: string;
  isProduction?: boolean;
  description: string;
  problem: string;
  solution: string;
  tags: string[];
  features: string[];
  metrics: { label: string; value: string }[];
  contribution: string;
  github: string;
  cloneUrl?: string;
  liveUrl?: string;
  category: 'aNquest Media' | 'Full Stack' | 'Automation' | 'Mobile App' | 'Frontend';
  colorFrom: string;
  colorTo: string;
}

interface ProjectCardProps {
  project: ProjectCaseStudy;
  onOpenModal: (project: ProjectCaseStudy) => void;
}

// -------------------------------------------------------------
// Project card: a SpotlightCard (pointer light + edge ring, framer-motion
// lift/tilt) with an outlined index numeral, meta line, serif title, the
// project's own stack facts, tag chips and the actions.
// -------------------------------------------------------------
const ProjectCard: React.FC<ProjectCardProps> = ({ project, onOpenModal }) => {
  const meta = project.company && project.company !== project.category
    ? `${project.category} · ${project.company}`
    : project.category;
  return (
    <SpotlightCard as="article" tilt={3} reveal={false} className="h-full">
      <div className="relative flex flex-col h-full p-6 md:p-8 gap-5 overflow-hidden rounded-[inherit]">
        <span className="spot-numeral absolute -right-2 -top-3 text-[7.5rem] md:text-[9rem] select-none" aria-hidden="true">
          {project.indexNum}
        </span>

        <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1.5 pr-16 font-mono text-[11px] uppercase tracking-[0.14em]">
          <span className="text-fam-muted">
            <span className="text-fam-accent tabular-nums mr-2">{project.indexNum}</span>
            {meta}
          </span>
          {project.isProduction && (
            <span className="flex items-center gap-1.5 text-fam-accent">
              <motion.span
                className="w-1.5 h-1.5 rounded-full bg-fam-accent"
                animate={{ opacity: [1, 0.25, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                aria-hidden="true"
              />
              Production
            </span>
          )}
        </div>

        <div className="relative space-y-2 pr-10">
          <h3 className="font-display text-[1.75rem] md:text-[2.1rem] leading-[1.05] tracking-[-0.025em] text-fam-text">
            <button
              type="button"
              onClick={() => onOpenModal(project)}
              className="text-left hover:text-fam-accent transition-colors"
            >
              {project.title}
            </button>
          </h3>
          <p className="text-fam-muted text-sm md:text-[0.95rem] leading-relaxed">{project.subtitle}</p>
        </div>

        {project.metrics.length > 0 && (
          <dl className="relative grid grid-cols-2 gap-px rounded-lg overflow-hidden border border-fam-line bg-fam-line">
            {project.metrics.slice(0, 4).map((m) => (
              <div key={m.label} className="bg-fam-surface px-3.5 py-2.5">
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-fam-muted">{m.label}</dt>
                <dd className="text-sm text-fam-text leading-snug">{m.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <ul className="relative flex flex-wrap gap-1.5">
          {project.tags.slice(0, 5).map((t) => (
            <li key={t} className="spot-chip">{t}</li>
          ))}
          {project.tags.length > 5 && <li className="spot-chip">+{project.tags.length - 5}</li>}
        </ul>

        <div className="relative mt-auto pt-5 border-t border-fam-line flex items-center gap-2">
          <CreepyButton
            onClick={() => onOpenModal(project)}
            variant="ghost"
            className="creepy-btn--sm text-[0.7rem] font-bold uppercase tracking-wider"
            coverClassName="px-4"
            aria-label={`More info about ${project.title}`}
          >
            More Info
          </CreepyButton>
          {project.liveUrl && (
            <a href={project.liveUrl} target="_blank" rel="noreferrer" className="Btn Btn--card" aria-label="Live demo" data-tip="Live demo">
              <div className="BG bg-download" />
              <div className="svgContainer">
                <ExternalLink className="w-4 h-4 text-fam-text" />
              </div>
            </a>
          )}
          <a href={project.github} target="_blank" rel="noreferrer" className="Btn Btn--card" aria-label="GitHub repository" data-tip="GitHub repository">
            <div className="BG bg-github" />
            <div className="svgContainer">
              <Github className="w-4 h-4 text-fam-text" />
            </div>
          </a>
          <span className="ml-auto block w-[38px] h-[38px] shrink-0" aria-hidden="true">
            <GlassIcon className="Btn--follow Btn--arrow">
              <ArrowUpRight className="w-4 h-4" />
            </GlassIcon>
          </span>
        </div>
      </div>
    </SpotlightCard>
  );
};

// -------------------------------------------------------------
// Detailed Project Modal Dialog
// -------------------------------------------------------------
const ProjectDetailModal: React.FC<{
  project: ProjectCaseStudy | null;
  onClose: () => void;
}> = ({ project, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (project) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  const handleCopyClone = () => {
    if (!project) return;
    const targetClone = project.cloneUrl || (project.github.endsWith('.git') ? project.github : `${project.github}.git`);
    navigator.clipboard.writeText(`git clone ${targetClone}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return createPortal(
    <AnimatePresence>
      {project && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 project-modal-scrim"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="project-modal relative w-full max-w-3xl rounded-2xl overflow-hidden z-10 my-8"
          >
          {/* Modal Header */}
          <div className="pm-head p-6 sm:p-8 flex items-start justify-between gap-4">
            <div className="space-y-2">
              <h3 className="pm-title text-2xl sm:text-3xl font-display font-medium">
                {project.title}
              </h3>
              <p className="pm-muted text-sm font-mono">
                {project.subtitle}
              </p>
            </div>

            <button
              onClick={onClose}
              className="pm-close p-2 rounded-xl transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="pm-body p-6 sm:p-8 space-y-6 max-h-[60vh] overflow-y-auto overscroll-contain" data-lenis-prevent>
            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {project.metrics.map((metric, i) => (
                <div key={i} className="pm-tile p-3 rounded-xl text-center space-y-1">
                  <div className="pm-muted text-xs font-mono uppercase">{metric.label}</div>
                  <div className="pm-accent text-base sm:text-lg font-bold font-mono">{metric.value}</div>
                </div>
              ))}
            </div>

            {/* Architecture Overview */}
            <div className="space-y-2">
              <div className="pm-muted text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="pm-accent w-4 h-4" />
                <span>Overview</span>
              </div>
              <p className="pm-text text-sm leading-relaxed">
                {project.description}
              </p>
            </div>

            {/* Problem & Engineering Solution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="pm-problem p-4 rounded-xl space-y-2">
                <div className="pm-problem-label flex items-center gap-2 text-xs font-mono font-bold uppercase">
                  <AlertTriangle className="w-4 h-4" />
                  <span>The problem</span>
                </div>
                <p className="pm-text text-xs leading-relaxed">
                  {project.problem}
                </p>
              </div>

              <div className="pm-built p-4 rounded-xl space-y-2">
                <div className="pm-accent flex items-center gap-2 text-xs font-mono font-bold uppercase">
                  <ShieldCheck className="w-4 h-4" />
                  <span>What I built</span>
                </div>
                <p className="pm-text text-xs leading-relaxed">
                  {project.solution}
                </p>
              </div>
            </div>

            {/* Key Technical Features */}
            <div className="space-y-3">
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
            </div>

            {/* Engineering Contribution */}
            <div className="pm-tile pm-text p-4 rounded-xl text-xs space-y-1">
              <span className="pm-accent font-mono font-semibold uppercase tracking-wider block">My role:</span>
              <p className="leading-relaxed">{project.contribution}</p>
            </div>

            {/* Technology Tags */}
            <div className="pm-rule space-y-2 pt-2 border-t">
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
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="pm-foot p-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <CreepyButton
                href={project.github}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-none text-xs font-bold font-mono"
                coverClassName="px-5 py-3"
              >
                <Github className="w-4 h-4" />
                <span>View on GitHub</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </CreepyButton>

              {project.liveUrl && (
                <CreepyButton
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="ghost"
                  className="flex-1 sm:flex-none text-xs font-bold font-mono"
                  coverClassName="px-5 py-3"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Live Demo</span>
                </CreepyButton>
              )}
            </div>

            <CreepyButton
              onClick={handleCopyClone}
              variant="ghost"
              className="w-full sm:w-auto text-xs font-bold font-mono"
              coverClassName="px-5 py-3"
              aria-label="Copy git clone command"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span aria-live="polite">{copied ? 'Copied!' : 'Copy git clone'}</span>
            </CreepyButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export const Projects: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);

  const caseStudies: ProjectCaseStudy[] = [
    {
      id: 'emr-healthcare',
      indexNum: '01',
      title: 'EMR (Healthcare)',
      subtitle: 'Hospital & Clinic Management Platform',
      company: 'aNquest Media',
      isProduction: true,
      description: 'Hospital and clinic management platform with modules for patients, appointments, prescriptions, scheduling, departments, staff management, inventory management, billing, spot billing and direct medicine billing.',
      problem: 'A hospital or clinic runs patients, appointments, prescriptions, staff, stock and billing at once, and keeping them in separate tools makes the day hard to manage.',
      solution: 'Build full-stack features for the EMR with React.js, TypeScript and Node.js, with Supabase (PostgreSQL) as the database, so every module works from one platform.',
      tags: ['React.js', 'TypeScript', 'Node.js', 'Supabase', 'PostgreSQL', 'Healthcare'],
      metrics: [
        { label: 'Domain', value: 'Healthcare' },
        { label: 'Frontend', value: 'React.js + TS' },
        { label: 'Backend', value: 'Node.js' },
        { label: 'Database', value: 'Supabase' }
      ],
      features: [
        'Patients, appointments, prescriptions and scheduling',
        'Departments and staff management',
        'Inventory management',
        'Billing, spot billing and direct medicine billing'
      ],
      contribution: 'Build full-stack features for the EMR (healthcare) product using React.js, TypeScript and Node.js, with Supabase (PostgreSQL) as the database, at aNquest Media.',
      github: 'https://github.com/ThakurAyushRaj',
      category: 'aNquest Media',
      colorFrom: '#134e4a',
      colorTo: '#042f2e'
    },
    {
      id: 'hrms',
      indexNum: '02',
      title: 'HRMS',
      subtitle: 'End-to-End Human Resource Management System',
      company: 'aNquest Media',
      isProduction: true,
      description: 'End-to-end HR platform: attendance with biometric integration, employee, leave, appraisal, document, notice and feedback management; job postings, candidate page and hiring; onboarding/offboarding, departments, schedules and assignment rules.',
      problem: 'HR work spans attendance, leave, appraisals, documents and hiring, and running it across disconnected manual processes is slow and error-prone.',
      solution: 'Develop the HRMS end to end with React.js, Node.js, Express.js and MongoDB, bringing the whole employee lifecycle into one product.',
      tags: ['React.js', 'JavaScript', 'Node.js', 'Express.js', 'MongoDB', 'HRMS'],
      metrics: [
        { label: 'Domain', value: 'Human Resources' },
        { label: 'Frontend', value: 'React.js' },
        { label: 'Backend', value: 'Node.js + Express' },
        { label: 'Database', value: 'MongoDB' }
      ],
      features: [
        'Attendance with biometric integration',
        'Employee, leave, appraisal, document, notice and feedback management',
        'Job postings, candidate page and hiring',
        'Onboarding/offboarding, departments, schedules and assignment rules'
      ],
      contribution: 'Develop the HRMS (Human Resource Management System) end to end with React.js, Node.js, Express.js and MongoDB at aNquest Media.',
      github: 'https://github.com/ThakurAyushRaj',
      category: 'aNquest Media',
      colorFrom: '#312e81',
      colorTo: '#172554'
    },
    {
      id: 'ai-voice-calling',
      indexNum: '03',
      title: 'AI Voice Calling Agent',
      subtitle: 'OpenAI Brain, Sarvam AI Speech & LiveKit',
      company: 'aNquest Media',
      description: 'Real-time AI calling for CRM leads: Sarvam AI handles speech-to-text and text-to-speech, OpenAI acts as the brain that understands context and replies, and LiveKit streams audio in real time to cut latency for natural conversations.',
      problem: 'A voice AI call only feels natural when replies come quickly. Every turn passes through speech-to-text, the language model and text-to-speech, and each hand-off adds delay the caller can hear.',
      solution: 'Built the agent with Node.js and TypeScript: Sarvam AI for speech-to-text and text-to-speech, OpenAI as the conversational brain, and LiveKit streaming the audio in real time.',
      tags: ['Node.js', 'TypeScript', 'OpenAI', 'Sarvam AI STT', 'Sarvam AI TTS', 'LiveKit'],
      metrics: [
        { label: 'Brain', value: 'OpenAI' },
        { label: 'Speech-to-Text', value: 'Sarvam AI' },
        { label: 'Text-to-Speech', value: 'Sarvam AI' },
        { label: 'Transport', value: 'LiveKit' }
      ],
      features: [
        'Real-time AI calling for CRM leads',
        'OpenAI as the brain that understands context and replies',
        'Sarvam AI speech-to-text and text-to-speech',
        'LiveKit real-time audio streaming to cut latency'
      ],
      contribution: 'Built an AI voice-calling agent (OpenAI + Sarvam AI + LiveKit) for CRM leads at aNquest Media.',
      github: 'https://github.com/ThakurAyushRaj',
      category: 'aNquest Media',
      colorFrom: '#8a1506',
      colorTo: '#162832'
    },
    {
      id: 'whatsapp-automation',
      indexNum: '04',
      title: 'WhatsApp Automation',
      subtitle: 'EMR Notifications & CRM Lead Follow-ups',
      company: 'aNquest Media',
      isProduction: true,
      description: 'Automated WhatsApp messages in the EMR for doctors and patients on prescriptions, appointments and holidays, plus lead follow-ups in the CRM, on the Meta WhatsApp Business API.',
      problem: 'Sending prescription, appointment and holiday updates and chasing leads by hand is slow and easy to miss.',
      solution: 'Integrated the Meta WhatsApp Business API so the EMR and CRM send these messages automatically.',
      tags: ['Meta WhatsApp Business API', 'Node.js', 'Webhooks', 'EMR', 'CRM'],
      metrics: [
        { label: 'Channel', value: 'WhatsApp' },
        { label: 'API', value: 'Meta Business' },
        { label: 'EMR', value: 'Doctors + Patients' },
        { label: 'CRM', value: 'Lead Follow-ups' }
      ],
      features: [
        'Prescription messages for doctors and patients in the EMR',
        'Appointment and holiday notifications',
        'Automated lead follow-ups in the CRM',
        'Built on the Meta WhatsApp Business API'
      ],
      contribution: 'Integrated WhatsApp automation into the EMR and CRM on the Meta WhatsApp Business API at aNquest Media.',
      github: 'https://github.com/ThakurAyushRaj',
      category: 'aNquest Media',
      colorFrom: '#064e3b',
      colorTo: '#022c22'
    },
    {
      id: 'crm-real-estate',
      indexNum: '05',
      title: 'CRM (Real Estate)',
      subtitle: 'Lead Management for Real Estate',
      company: 'aNquest Media',
      isProduction: true,
      description: 'Lead-management platform for real estate, built with React.js, TypeScript, Node.js and Supabase; I built the REST APIs and the Supabase schema.',
      problem: 'Real-estate teams handle many incoming leads, and tracking them by hand leads to missed follow-ups.',
      solution: 'Built the REST APIs and Supabase schema behind the lead-management platform, and integrated calling and WhatsApp automation into it.',
      tags: ['React.js', 'TypeScript', 'Node.js', 'Supabase', 'PostgreSQL', 'REST APIs'],
      metrics: [
        { label: 'Domain', value: 'Real Estate' },
        { label: 'Frontend', value: 'React.js + TS' },
        { label: 'Backend', value: 'Node.js' },
        { label: 'Database', value: 'Supabase' }
      ],
      features: [
        'Lead management for real-estate teams',
        'REST APIs and Supabase (PostgreSQL) schema',
        'Calling and WhatsApp automation integrated into the CRM',
        'AI voice calling for CRM leads'
      ],
      contribution: 'Build full-stack features for the CRM (real estate) using React.js, TypeScript and Node.js with Supabase; built the REST APIs and Supabase schema at aNquest Media.',
      github: 'https://github.com/ThakurAyushRaj',
      category: 'aNquest Media',
      colorFrom: '#1e3a8a',
      colorTo: '#172554'
    },
    {
      id: 'slack-bot',
      indexNum: '06',
      title: 'Slack Attendance Bot',
      subtitle: 'Entry/Exit Tracking & Google Sheets API Automation',
      isProduction: false,
      description: 'A Slack bot that automates entry/exit tracking, working-hours calculation, and break management with daily summaries synced live to Google Sheets.',
      problem: 'Manual employee clock-ins and spreadsheet updates caused administrative overhead, missing entries, and inaccurate payroll calculation.',
      solution: 'Built a Node.js/Express bot integrated with Slack Webhooks and Google Sheets API via OAuth 2.0 to automate time tracking directly from team channels.',
      tags: ['Node.js', 'Express', 'Google Sheets API', 'Slack API', 'Webhooks'],
      metrics: [
        { label: 'Platform', value: 'Slack' },
        { label: 'Backend', value: 'Node.js + Express' },
        { label: 'Integration', value: 'Google Sheets API' },
        { label: 'Sync', value: 'OAuth 2.0' }
      ],
      features: [
        'Automated entry/exit tracking and break time logging via Slack slash commands',
        'Live synchronization of employee timestamps to Google Sheets spreadsheets',
        'Automated daily and weekly hours calculation digests for managers',
        'Edge case handling for timezones and missed checkout reminders'
      ],
      contribution: 'Built Slack bot logic, Google Sheets OAuth 2.0 sync engine, and hours calculation pipelines.',
      github: 'https://github.com/ThakurAyushRaj/SLACK-ATTENDANCE',
      cloneUrl: 'https://github.com/ThakurAyushRaj/SLACK-ATTENDANCE.git',
      category: 'Automation',
      colorFrom: '#0f766e',
      colorTo: '#042f2e'
    },
    {
      id: 'in-app-calling-bridge',
      indexNum: '07',
      title: 'In-App & Bridge Calling',
      subtitle: 'Direct & Number-Masked Calling on Vobiz',
      company: 'aNquest Media',
      isProduction: true,
      description: 'Lets agents call leads straight from the app, or through a masked bridge call that hides both phone numbers, using the Vobiz Voice API.',
      problem: 'Agents needed to contact prospective leads instantly while preventing exposure of personal phone numbers to preserve customer privacy and corporate data security.',
      solution: 'Built two voice engines: direct in-app WebRTC dialing and masked bridge calling where Vobiz calls the agent back and bridges to the lead so neither party sees the real phone number.',
      tags: ['Vobiz Voice API', 'Node.js', 'Express.js', 'Webhooks', 'Telephony', 'REST APIs'],
      metrics: [
        { label: 'Voice API', value: 'Vobiz' },
        { label: 'Mode', value: 'Direct + Bridge' },
        { label: 'Privacy', value: 'Number Masking' },
        { label: 'Backend', value: 'Node.js + Express' }
      ],
      features: [
        'In-app direct click-to-call straight to lead phone numbers via Vobiz API',
        'Number-masked bridge calling with automated agent callback and call bridging',
        'Zero phone number exposure for complete agent and client privacy protection',
        'Real-time call status webhook listeners and automatic Call Detail Record (CDR) logging'
      ],
      contribution: 'Designed and built in-app direct calling and number-masked bridge calling integrations on Vobiz Voice API at aNquest Media.',
      github: 'https://github.com/ThakurAyushRaj',
      category: 'aNquest Media',
      colorFrom: '#4c1d95',
      colorTo: '#2e1065'
    },
    {
      id: 'calendar-todo-app',
      indexNum: '08',
      title: 'Google Calendar To-Do App',
      subtitle: 'Mobile Task Manager with Calendar Synchronization',
      isProduction: false,
      description: 'Mobile task manager built in React Native featuring bi-directional Google Calendar sync, automated reminder triggers, and real-time updates for productivity tracking.',
      problem: 'Managing tasks across separate to-do lists and calendar apps led to missed deadlines and disjointed daily scheduling.',
      solution: 'Created a React Native productivity app that synchronizes tasks and reminders directly with Google Calendar events in real-time.',
      tags: ['React Native', 'TypeScript', 'Google Calendar API', 'Expo', 'Mobile UI'],
      metrics: [
        { label: 'Sync', value: 'Google Calendar' },
        { label: 'Updates', value: 'Real-Time' },
        { label: 'Platform', value: 'React Native' },
        { label: 'Reminders', value: 'Scheduled' }
      ],
      features: [
        'Task manager with bi-directional Google Calendar synchronization',
        'Automated task reminders, priority flags, and recurring schedules',
        'Real-time status updates and productivity progress tracking',
        'Clean, accessible mobile interface optimized for single-handed use'
      ],
      contribution: 'Built the mobile user interface, Google Calendar API synchronization, and notification handlers.',
      github: 'https://github.com/ThakurAyushRaj/Google-Calender-Intregeted-To-Do-App-React-Native-',
      cloneUrl: 'https://github.com/ThakurAyushRaj/Google-Calender-Intregeted-To-Do-App-React-Native-.git',
      category: 'Mobile App',
      colorFrom: '#881337',
      colorTo: '#4c0519'
    },
    {
      id: 'blog-website',
      indexNum: '09',
      title: 'Blog Website',
      subtitle: 'Blog with Framer Motion Page Transitions',
      isProduction: false,
      description: 'Animated blog website built with React, TypeScript, and Tailwind CSS with Framer Motion page transitions between posts.',
      problem: 'Traditional technical blogs often feel static and visually uninspiring, with jarring page reloads and lack of micro-animations.',
      solution: 'Built a blog with animated page transitions, markdown parsing, and high-contrast typography.',
      tags: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'UI/UX'],
      metrics: [
        { label: 'Language', value: 'TypeScript' },
        { label: 'Motion', value: 'Framer Motion' },
        { label: 'Styling', value: 'Tailwind CSS' },
        { label: 'UX', value: 'Immersive' }
      ],
      features: [
        'Smooth Framer Motion route transitions and micro-interactions',
        'Responsive typography and clean code syntax highlighting',
        'Optimized asset loading and dark/light ambient aesthetics',
        'Structured category filtering and quick search indexing'
      ],
      contribution: 'Designed and built the full frontend blog experience with React, TypeScript, and Tailwind CSS.',
      github: 'https://github.com/ThakurAyushRaj/Blog-Website',
      cloneUrl: 'https://github.com/ThakurAyushRaj/Blog-Website.git',
      liveUrl: 'https://blog-website-murex-sigma.vercel.app/',
      category: 'Frontend',
      colorFrom: '#0f172a',
      colorTo: '#020617'
    },
    {
      id: 'attendance-tracker-app',
      indexNum: '10',
      title: 'Attendance Tracker App',
      subtitle: 'Cross-Platform React Native Mobile App with FCM',
      isProduction: false,
      description: 'Cross-platform mobile attendance application featuring Google OAuth sign-in, Firebase Cloud Messaging (FCM) alerts, admin dashboard, and attendance reporting.',
      problem: 'Remote and field employees needed an easy, secure mobile app to log daily check-ins with reliable push notification reminders.',
      solution: 'Developed a React Native mobile application powered by Firebase Auth, Cloud Firestore, and FCM push notifications with admin reporting.',
      tags: ['React Native', 'TypeScript', 'Firebase Auth', 'FCM Push', 'Firestore'],
      metrics: [
        { label: 'Platforms', value: 'iOS + Android' },
        { label: 'Auth', value: 'Google OAuth' },
        { label: 'Data', value: 'Firebase' },
        { label: 'Alerts', value: 'FCM Notifications' }
      ],
      features: [
        'Google OAuth 2.0 single sign-on authentication flow',
        'Firebase Cloud Messaging (FCM) automated push notification alerts',
        'Admin dashboard for employee attendance verification and logs',
        'Comprehensive attendance reporting and leave request management'
      ],
      contribution: 'Developed the React Native mobile client, integrated Firebase auth/data stores, and configured FCM push delivery.',
      github: 'https://github.com/ThakurAyushRaj/Google-Auth_FCM-Notification_Admin-Pannel_Attendence-Tracker_App-React-Native-',
      cloneUrl: 'https://github.com/ThakurAyushRaj/Google-Auth_FCM-Notification_Admin-Pannel_Attendence-Tracker_App-React-Native-.git',
      category: 'Mobile App',
      colorFrom: '#27272a',
      colorTo: '#18181b'
    },
    {
      id: 'erp-website',
      indexNum: '11',
      title: 'ERP Website System',
      subtitle: 'Unified Finance, HR, Inventory & Sales Dashboard',
      isProduction: false,
      description: 'An Enterprise Resource Planning (ERP) web app that puts Finance, Human Resources, Inventory Control, and Sales in one place, replacing manual spreadsheets.',
      problem: 'Companies struggled with fragmented data across multiple disconnected spreadsheets, leading to inventory discrepancies, duplicated entries, and delayed accounting reconciliations.',
      solution: 'Built a unified React and TypeScript web platform with centralized state management, automated double-entry accounting, and multi-warehouse tracking.',
      tags: ['React', 'TypeScript', 'Tailwind CSS', 'ERP Architecture'],
      metrics: [
        { label: 'Modules', value: 'Finance • HR • Sales' },
        { label: 'Language', value: 'TypeScript' },
        { label: 'Frontend', value: 'React' },
        { label: 'Styling', value: 'Tailwind CSS' }
      ],
      features: [
        'Unified ERP platform replacing manual spreadsheet-based workflows',
        'Multi-department modules: Finance, HR, Inventory Control, and Sales Management',
        'Automated invoice calculation and financial summary reconciliations',
        'Responsive, modern dashboard interface built with Tailwind CSS'
      ],
      contribution: 'Built the whole ERP app on my own: its structure, frontend modules, and data interfaces.',
      github: 'https://github.com/ThakurAyushRaj/ERP-Website',
      cloneUrl: 'https://github.com/ThakurAyushRaj/ERP-Website.git',
      liveUrl: 'https://erp-website-gamma.vercel.app/',
      category: 'Full Stack',
      colorFrom: '#8c1708',
      colorTo: '#192b35'
    },
    {
      id: 'real-estate-app',
      indexNum: '12',
      title: 'Real Estate Property App',
      subtitle: 'MagicBricks-style Listings as a Native App',
      description: 'Converted an existing property-listing website into a native mobile app with React Native CLI, reusing the same backend; built the home page, listing pages for individual and business users, search filters and user profiles.',
      problem: 'The property listings lived only on a website, and the mobile experience needed a native app without building a second backend.',
      solution: 'Rebuilt the website as a React Native CLI app on top of the existing REST APIs, so web and mobile share one backend.',
      tags: ['React Native CLI', 'REST APIs', 'Mobile App', 'Real Estate'],
      metrics: [
        { label: 'Platform', value: 'React Native CLI' },
        { label: 'Backend', value: 'Reused REST APIs' },
        { label: 'Users', value: 'Individual + Business' },
        { label: 'Domain', value: 'Real Estate' }
      ],
      features: [
        'Home page and property listing pages',
        'Separate listing pages for individual and business users',
        'Search filters',
        'User profiles'
      ],
      contribution: 'Converted the property-listing website into a native mobile app reusing the same backend, and built the home, listing, search and profile screens.',
      github: 'https://github.com/ThakurAyushRaj',
      category: 'Mobile App',
      colorFrom: '#14532d',
      colorTo: '#052e16'
    }
  ];

  const filteredProjects = activeFilter === 'All' ? caseStudies : caseStudies.filter(p => p.category === activeFilter);

  const glassItems: GlassIconsItem[] = [
    {
      icon: <LayoutGrid className="w-6 h-6 text-fam-text" />,
      color: 'slate',
      label: 'All',
      active: activeFilter === 'All',
      onClick: () => setActiveFilter('All')
    },
    {
      icon: <Building2 className="w-6 h-6 text-fam-text" />,
      color: 'blue',
      label: 'aNquest',
      active: activeFilter === 'aNquest Media',
      onClick: () => setActiveFilter('aNquest Media')
    },
    {
      icon: <Layers className="w-6 h-6 text-fam-text" />,
      color: 'purple',
      label: 'Full Stack',
      active: activeFilter === 'Full Stack',
      onClick: () => setActiveFilter('Full Stack')
    },
    {
      icon: <Bot className="w-6 h-6 text-fam-text" />,
      color: 'green',
      label: 'Automation',
      active: activeFilter === 'Automation',
      onClick: () => setActiveFilter('Automation')
    },
    {
      icon: <Smartphone className="w-6 h-6 text-fam-text" />,
      color: 'indigo',
      label: 'Mobile',
      active: activeFilter === 'Mobile App',
      onClick: () => setActiveFilter('Mobile App')
    },
    {
      icon: <Code2 className="w-6 h-6 text-fam-text" />,
      color: 'orange',
      label: 'Frontend',
      active: activeFilter === 'Frontend',
      onClick: () => setActiveFilter('Frontend')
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
            className="w-max text-xs font-mono"
            coverClassName="px-5 py-3"
          >
            <Github className="w-4 h-4" />
            <span>View All GitHub Repos</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </CreepyButton>
          }
        >
          Products I work on at <strong className="text-fam-text font-semibold">aNquest Media</strong>, plus my own projects: web apps, mobile apps, calling and WhatsApp integrations, and bots.
        </SectionHeader>

        {/* GlassIcons Interactive Filter Bar replaces old text pills */}
        <div className="w-full">
          <GlassIcons items={glassItems} />
        </div>

        {/* Uiverse 3D Interactive Landscape Book Cards Grid - 3 Per Row */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6"
          variants={gridStagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.12 }}
        >
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project) => (
              <motion.div
                key={project.id}
                layout="position"
                variants={riseItem}
                exit="exit"
                transition={reflow}
                className="h-full"
              >
                <ProjectCard
                  project={project}
                  onOpenModal={(p) => setSelectedProject(p)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Detailed Blueprint & Engineering Popup Modal */}
      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
};

