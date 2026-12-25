// The projects shown in "Things I've Built" (components/Projects.tsx).

export type ProjectCategory = 'aNquest Media' | 'Full Stack' | 'Automation' | 'Mobile App' | 'Frontend';

/** One step of how a project works: its scene acts it out (ui/ProjectScene.tsx). */
export interface FlowStep {
  title: string;
  detail: string;
}

export interface ProjectCaseStudy {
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
  /** 3 or 4 steps; the scene for this id must know as many. */
  flow: FlowStep[];
  contribution: string;
  github: string;
  cloneUrl?: string;
  liveUrl?: string;
  category: ProjectCategory;
  /** There is much to tell: the card gets a row of its own, with more on it. */
  featured?: boolean;
}

export const PROJECTS: ProjectCaseStudy[] = [
  {
    id: 'emr-healthcare',
    featured: true,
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
    flow: [
      { title: 'Appointments', detail: 'Patients, their appointments and the schedule on one platform.' },
      { title: 'Prescriptions', detail: 'Prescriptions are handled on the same platform.' },
      { title: 'Staff and inventory', detail: 'Departments, staff management and inventory management.' },
      { title: 'Billing', detail: 'Billing, spot billing and direct medicine billing.' }
    ],
    contribution: 'Build full-stack features for the EMR (healthcare) product using React.js, TypeScript and Node.js, with Supabase (PostgreSQL) as the database, at aNquest Media.',
    github: 'https://github.com/ThakurAyushRaj',
    category: 'aNquest Media'
  },
  {
    id: 'hrms',
    featured: true,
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
    flow: [
      { title: 'Biometric attendance', detail: 'Attendance comes in through the biometric integration.' },
      { title: 'Leave and appraisals', detail: 'Employee, leave, appraisal, document, notice and feedback management.' },
      { title: 'Hiring', detail: 'Job postings, a candidate page and hiring.' },
      { title: 'Onboarding to offboarding', detail: 'Onboarding, offboarding, departments, schedules and assignment rules.' }
    ],
    contribution: 'Develop the HRMS (Human Resource Management System) end to end with React.js, Node.js, Express.js and MongoDB at aNquest Media.',
    github: 'https://github.com/ThakurAyushRaj',
    category: 'aNquest Media'
  },
  {
    id: 'crm-real-estate',
    indexNum: '03',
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
    flow: [
      { title: 'A lead comes in', detail: 'Real-estate leads are managed in one place.' },
      { title: 'Call from the CRM', detail: 'Calling is built in, with AI voice calling for CRM leads.' },
      { title: 'Follow up on WhatsApp', detail: 'WhatsApp automation is integrated into the CRM.' },
      { title: 'Saved through REST APIs', detail: 'REST APIs on a Supabase (PostgreSQL) schema.' }
    ],
    contribution: 'Build full-stack features for the CRM (real estate) using React.js, TypeScript and Node.js with Supabase; built the REST APIs and Supabase schema at aNquest Media.',
    github: 'https://github.com/ThakurAyushRaj',
    category: 'aNquest Media'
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
    flow: [
      { title: 'Prescription message', detail: 'The EMR messages doctors and patients about prescriptions.' },
      { title: 'Appointment and holiday notices', detail: 'Appointment and holiday updates go out automatically.' },
      { title: 'Lead follow-up', detail: 'The CRM follows up with its leads the same way.' }
    ],
    contribution: 'Integrated WhatsApp automation into the EMR and CRM on the Meta WhatsApp Business API at aNquest Media.',
    github: 'https://github.com/ThakurAyushRaj',
    category: 'aNquest Media'
  },
  {
    id: 'ai-voice-calling',
    featured: true,
    indexNum: '05',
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
    flow: [
      { title: 'The lead speaks', detail: 'LiveKit streams the audio in real time.' },
      { title: 'Speech becomes text', detail: 'Sarvam AI handles speech-to-text.' },
      { title: 'OpenAI writes the reply', detail: 'As the brain, it understands the context and answers.' },
      { title: 'The reply is spoken', detail: 'Sarvam AI turns it into speech and LiveKit streams it back.' }
    ],
    contribution: 'Built an AI voice-calling agent (OpenAI + Sarvam AI + LiveKit) for CRM leads at aNquest Media.',
    github: 'https://github.com/ThakurAyushRaj',
    category: 'aNquest Media'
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
    flow: [
      { title: 'Entry from Slack', detail: 'A slash command logs the entry time.' },
      { title: 'Break is logged', detail: 'Break time is logged the same way.' },
      { title: 'Exit from Slack', detail: 'Exit closes the day; a missed checkout gets a reminder.' },
      { title: 'Hours in Google Sheets', detail: 'Hours are calculated and synced live, with digests for managers.' }
    ],
    contribution: 'Built Slack bot logic, Google Sheets OAuth 2.0 sync engine, and hours calculation pipelines.',
    github: 'https://github.com/ThakurAyushRaj/SLACK-ATTENDANCE',
    cloneUrl: 'https://github.com/ThakurAyushRaj/SLACK-ATTENDANCE.git',
    category: 'Automation'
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
    flow: [
      { title: 'Direct call from the app', detail: 'One click dials the lead over WebRTC.' },
      { title: 'Vobiz calls the agent back', detail: 'A bridge call rings the agent first.' },
      { title: 'Then joins the lead', detail: 'Both sides talk, and neither sees the real phone number.' },
      { title: 'The call is logged', detail: 'Status webhooks come in and a Call Detail Record is saved.' }
    ],
    contribution: 'Designed and built in-app direct calling and number-masked bridge calling integrations on Vobiz Voice API at aNquest Media.',
    github: 'https://github.com/ThakurAyushRaj',
    category: 'aNquest Media'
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
    flow: [
      { title: 'Add a task', detail: 'Tasks carry reminders, priority flags and recurring schedules.' },
      { title: 'It lands in Google Calendar', detail: 'The task syncs to Google Calendar.' },
      { title: 'Changes sync back', detail: 'Sync runs both ways: move the event and the task follows.' },
      { title: 'The reminder fires', detail: 'Scheduled reminders, with progress updated in real time.' }
    ],
    contribution: 'Built the mobile user interface, Google Calendar API synchronization, and notification handlers.',
    github: 'https://github.com/ThakurAyushRaj/Google-Calender-Intregeted-To-Do-App-React-Native-',
    cloneUrl: 'https://github.com/ThakurAyushRaj/Google-Calender-Intregeted-To-Do-App-React-Native-.git',
    category: 'Mobile App'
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
    flow: [
      { title: 'Browse by category', detail: 'Category filtering and quick search.' },
      { title: 'A post opens', detail: 'Framer Motion animates the change of page.' },
      { title: 'Read it, dark or light', detail: 'Responsive type and code syntax highlighting.' }
    ],
    contribution: 'Designed and built the full frontend blog experience with React, TypeScript, and Tailwind CSS.',
    github: 'https://github.com/ThakurAyushRaj/Blog-Website',
    cloneUrl: 'https://github.com/ThakurAyushRaj/Blog-Website.git',
    liveUrl: 'https://blog-website-murex-sigma.vercel.app/',
    category: 'Frontend'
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
    flow: [
      { title: 'Sign in with Google', detail: 'Google OAuth 2.0 sign-in through Firebase Auth.' },
      { title: 'A push reminder arrives', detail: 'Firebase Cloud Messaging sends the alert.' },
      { title: 'Check in for the day', detail: 'The check-in is stored in Cloud Firestore.' },
      { title: 'The admin sees it', detail: 'A dashboard for attendance, reports and leave requests.' }
    ],
    contribution: 'Developed the React Native mobile client, integrated Firebase auth/data stores, and configured FCM push delivery.',
    github: 'https://github.com/ThakurAyushRaj/Google-Auth_FCM-Notification_Admin-Pannel_Attendence-Tracker_App-React-Native-',
    cloneUrl: 'https://github.com/ThakurAyushRaj/Google-Auth_FCM-Notification_Admin-Pannel_Attendence-Tracker_App-React-Native-.git',
    category: 'Mobile App'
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
    flow: [
      { title: 'Finance', detail: 'Automated invoice calculation and double-entry accounting.' },
      { title: 'Human resources', detail: 'HR on the same platform as the other departments.' },
      { title: 'Inventory', detail: 'Stock tracked across several warehouses.' },
      { title: 'Sales', detail: 'Sales management on the same dashboard.' }
    ],
    contribution: 'Built the whole ERP app on my own: its structure, frontend modules, and data interfaces.',
    github: 'https://github.com/ThakurAyushRaj/ERP-Website',
    cloneUrl: 'https://github.com/ThakurAyushRaj/ERP-Website.git',
    liveUrl: 'https://erp-website-gamma.vercel.app/',
    category: 'Full Stack'
  },
  {
    id: 'real-estate-app',
    featured: true,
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
    flow: [
      { title: 'It began as a website', detail: 'The property listings lived only on the web.' },
      { title: 'Same REST APIs', detail: 'The app reuses the backend, so there is no second one to build.' },
      { title: 'Listings in a native app', detail: 'Separate pages for individual and business users.' },
      { title: 'Search filters', detail: 'Filters, a home page and user profiles.' }
    ],
    contribution: 'Converted the property-listing website into a native mobile app reusing the same backend, and built the home, listing, search and profile screens.',
    github: 'https://github.com/ThakurAyushRaj',
    category: 'Mobile App'
  }
];