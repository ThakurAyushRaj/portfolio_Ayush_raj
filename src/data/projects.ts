// The projects shown in "Things I've Built" (components/Projects.tsx).

export type ProjectCategory = 'aNquest Media' | 'Automation' | 'Mobile App' | 'Frontend';

/** One step of how a project works: its scene acts it out (ui/ProjectScene.tsx). */
export interface FlowStep {
  title: string;
  detail: string;
}

/** One part of a project. `icon` names its mark in ui/ProjectAreas.tsx. */
export interface ProjectArea {
  name: string;
  icon: string;
  /** What it does, for someone who has never seen it. */
  what: string;
  /** Details that `what` leaves out, a few words each. */
  points?: string[];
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
  /** On the card. */
  features: string[];
  /** In the dialog: badges at the top, and each explained further down. */
  areas: ProjectArea[];
  metrics: { label: string; value: string }[];
  /** One step for each of its features; the scene for this id must know as many. */
  flow: FlowStep[];
  /** Which part of it is my work, in a few words (never a percentage), and then what exactly. */
  share: string;
  contribution: string;
  /** Its public repository, if it has one. The code of the work at aNquest Media is the company's. */
  github?: string;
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
    description: 'One platform for a hospital or clinic, from the patient\'s appointment to the bill. Every spot, a place where a doctor practises, has its own staff and stock: a prescription suggests what is in stock there, and its bill takes it off the count. WhatsApp keeps patients informed, and a super admin looks after plans, permissions and the global medicine list.',
    problem: 'A hospital or clinic runs patients, appointments, prescriptions, staff, stock and billing at once, and keeping them in separate tools makes the day hard to manage.',
    solution: 'Every module works from one platform: React.js and TypeScript in front, Node.js behind it, and Supabase (PostgreSQL) for the data. Stock is kept for each spot, so a prescription, its bill and a return all change the right inventory. The Meta WhatsApp Business API is built in, for the login OTP and for messages to patients.',
    tags: ['React.js', 'TypeScript', 'Node.js', 'Supabase', 'PostgreSQL', 'Meta WhatsApp Business API'],
    metrics: [
      { label: 'Covers', value: '9 areas' },
      { label: 'Frontend', value: 'React.js + TS' },
      { label: 'Backend', value: 'Node.js' },
      { label: 'Database', value: 'Supabase' }
    ],
    features: [
      'Patients, appointments and prescriptions, to print or share by link',
      'Medicines suggested from the spot\'s own stock, with the batch',
      'Handwritten prescriptions on a canvas',
      'Inventory that follows every bill and return',
      'A public page for each doctor, with booking and verified reviews',
      'WhatsApp for appointments, prescriptions and a doctor\'s leave'
    ],
    areas: [
      {
        name: 'Patients & appointments', icon: 'patients',
        what: 'Every patient has a record with all appointments and prescriptions. When an appointment is made or changed, the patient gets the time and a link on WhatsApp.',
        points: ['Forms with different fields for each doctor', 'Print, or share by public link']
      },
      {
        name: 'Prescriptions', icon: 'prescriptions',
        what: 'The app picks the spot from the time of the prescription and suggests medicines that are in stock there. What is not in stock comes from the global list, and it says so.',
        points: ['Batch shown with the suggestion', 'Medicine details fill in by themselves', 'Handwritten prescriptions on a canvas', 'Print or share by link, with the bills']
      },
      {
        name: 'Doctors', icon: 'doctors',
        what: 'Doctors set up their own spots, the places where they practise, and their own schedule. Each has a public page where patients book, and WhatsApp tells both sides.',
        points: ['On leave: all patients get the dates', 'Reviews from verified numbers, one each']
      },
      {
        name: 'Staff & departments', icon: 'staff',
        what: 'Everyone who works there is created and managed in one place: doctors, compounders, pharmacists and pathology.',
        points: ['Departments of doctors and compounders', 'Staff chosen for each spot', 'Accounts switched on and off']
      },
      {
        name: 'Inventory', icon: 'inventory',
        what: 'Every admin and every spot has a separate stock of medicines. A bill takes them off the count, and a return puts them back.',
        points: ['Upload, edit and delete one by one or in bulk', 'Purchases, suppliers, payments and returns', 'Low-stock warnings at a level the admin sets']
      },
      {
        name: 'Billing', icon: 'billing',
        what: 'Bills are made for a prescription and for its medicines, or directly, without a prescription.',
        points: ['Every patient\'s bills, payments and returns']
      },
      {
        name: 'WhatsApp control', icon: 'whatsapp',
        what: 'Each admin decides which message goes out, when, to whom and with which template. New templates and credits are requested from the super admin, who approves or rejects them.',
        points: ['OTPs at login, for a new password, before a review', 'Usage, with all its details']
      },
      {
        name: 'Super admin', icon: 'admin',
        what: 'The level above all admins: it manages the users, their permissions and their plans, and uploads the global medicine list that everyone gets suggestions from.',
        points: ['Subscription plans: on a demo or paying', 'A plan page adapted to each admin', 'Login OTP switched on or off']
      },
      {
        name: 'Support & sessions', icon: 'support',
        what: 'When something goes wrong, users raise a ticket. Admins also manage the sessions, their own and those of their users.',
        points: ['A timeline for every user', 'Permissions set user by user']
      }
    ],
    flow: [
      { title: 'A patient books', detail: 'On the doctor\'s public page. WhatsApp sends the time and the link.' },
      { title: 'Medicines are suggested', detail: 'From the spot\'s own stock with the batch, or else from the global list.' },
      { title: 'Doctors run their own spots', detail: 'Own places, own schedule. On leave, all their patients get the dates.' },
      { title: 'All staff in one place', detail: 'Doctors, compounders, pharmacists and pathology, by department.' },
      { title: 'The stock counts along', detail: 'A bill takes medicines off it, a return puts them back. It warns when low.' },
      { title: 'Bills are made', detail: 'For a prescription and its medicines, or directly without one.' },
      { title: 'The admin controls WhatsApp', detail: 'Which message goes out, when, to whom and with which template.' },
      { title: 'The super admin is above all', detail: 'Users, permissions, plans and the global medicine list.' },
      { title: 'Support and sessions', detail: 'Users raise a ticket. Admins manage the sessions, and every user has a timeline.' }
    ],
    share: 'Patients, stock and billing',
    contribution: 'Built its modules: patients and prescriptions, inventory, billing, staff, the super admin, the login OTP and the messages on WhatsApp.',
    category: 'aNquest Media'
  },
  {
    id: 'hrms',
    featured: true,
    indexNum: '02',
    title: 'HRMS',
    subtitle: 'Complete HR Platform, from Hiring to Offboarding',
    company: 'aNquest Media',
    isProduction: true,
    description: 'One HR platform for the whole employee lifecycle. Attendance comes in from biometric devices and is worked out from each employee\'s shift, and approved leave goes into it. Recruitment runs from the career page through the interview rounds to onboarding, and appraisals are suggested from performance and attendance.',
    problem: 'HR work spans attendance, leave, appraisals, documents and hiring, and running it across disconnected manual processes is slow and error-prone.',
    solution: 'One product for all of it, with React.js in front, Node.js and Express.js behind, and MongoDB for the data. Each organisation has its own biometric devices, and generated GET and POST APIs connect the recruitment to the career page of its website.',
    tags: ['React.js', 'JavaScript', 'Node.js', 'Express.js', 'MongoDB'],
    metrics: [
      { label: 'Covers', value: '9 areas' },
      { label: 'Frontend', value: 'React.js' },
      { label: 'Backend', value: 'Node.js + Express' },
      { label: 'Database', value: 'MongoDB' }
    ],
    features: [
      'Biometric attendance: late, on time, early and total hours by shift',
      'Leave that goes into the attendance once it is approved',
      'Recruitment connected to a career page through generated APIs',
      'As many interview rounds as needed, with reviews and marks',
      'Onboarding with a checklist, from a hired candidate or from scratch',
      'Appraisals suggested from performance and attendance'
    ],
    areas: [
      {
        name: 'Dashboard & employees', icon: 'dashboard',
        what: 'Each person sees the dashboard that their permissions allow. Active employees are in one tab, inactive and suspended ones in another.',
        points: ['Inactive can be activated again, suspended cannot']
      },
      {
        name: 'Attendance & schedules', icon: 'attendance',
        what: 'Attendance comes from the biometric device or is entered by hand, and a badge says which. The shift decides who is on time, late or early, and the hours are added up.',
        points: ['Any number of schedules, with shifts and days off', 'Every employee is counted by their own schedule', 'Biometric devices set up for every organisation']
      },
      {
        name: 'Leave', icon: 'leave',
        what: 'An application is approved or rejected, and approved leave goes into the attendance by itself.',
        points: ['Leave balance of each employee', 'New types of leave when needed']
      },
      {
        name: 'Departments & documents', icon: 'departments',
        what: 'There can be any number of departments, each with its own employees. The documents of an employee are uploaded with a description, to open again later.'
      },
      {
        name: 'Onboarding & offboarding', icon: 'onboarding',
        what: 'A checklist says what to collect from each new employee. It works for someone already created in the CRM and for someone completely new.',
        points: ['From the CRM: details, employee ID, checklist', 'New: details, checklist, then a password', 'Offboarding suspends the account']
      },
      {
        name: 'Recruitment', icon: 'recruitment',
        what: 'A user connects the career page of their own website through generated GET and POST APIs, and the candidates arrive in the HRMS.',
        points: ['Job openings with a choice of form fields', 'Candidates can be entered by hand too', 'Shortlist, hold, reject and more', 'Assigned to one HR, or in round robin']
      },
      {
        name: 'Interviews & hiring', icon: 'interviews',
        what: 'The rounds are planned at shortlisting: how many, when, and who takes them. Reviews and marks are saved at every round, and a hired candidate is onboarded from there.',
        points: ['Rounds that are required or can be skipped', 'The final CTC completes the hiring', 'Shared details are already filled in']
      },
      {
        name: 'Performance & appraisal', icon: 'performance',
        what: 'Tasks are kept with their deadline and the day they were completed. From performance and attendance the app suggests an appraisal, which can be changed.',
        points: ['Promotion and salary hike applied by themselves', 'A history of who got what, and how much']
      },
      {
        name: 'Notices & feedback', icon: 'notices',
        what: 'Notices go to all users, with a start, an end and a priority. Employees give feedback with their profile or anonymously.',
        points: ['Birthday notices with several photos']
      }
    ],
    flow: [
      { title: 'Everyone has a dashboard', detail: 'It shows what their permissions allow. Inactive employees can be activated again.' },
      { title: 'Attendance comes in', detail: 'From the biometric device. Late, on time and total hours follow from the shift.' },
      { title: 'Leave is approved', detail: 'It goes into the attendance by itself, and every employee has a leave balance.' },
      { title: 'Departments and documents', detail: 'Every department has its employees, and each of them their documents.' },
      { title: 'Candidates arrive', detail: 'From the career page through generated APIs, for one HR or in round robin.' },
      { title: 'Interviews, round by round', detail: 'The review and the marks of every round are saved.' },
      { title: 'Hired, then onboarded', detail: 'Known details fill in by themselves, and a checklist covers the rest.' },
      { title: 'An appraisal is suggested', detail: 'From performance and attendance. It can be changed, then applies by itself.' },
      { title: 'Notices and feedback', detail: 'Notices have a priority, birthdays have photos. Feedback can be anonymous.' }
    ],
    share: 'Interface, API and database',
    contribution: 'Built the complete product independently: attendance, leave, recruitment, onboarding, appraisals and the dashboard over all of it.',
    category: 'aNquest Media'
  },
  {
    id: 'crm-real-estate',
    indexNum: '03',
    title: 'CRM (Real Estate)',
    subtitle: 'Leads and Follow-ups for Real Estate',
    company: 'aNquest Media',
    isProduction: true,
    description: 'Helps real-estate teams track and follow up on leads in one place. Each lead is saved and assigned to a user, an AI agent calls the new ones by itself, agents call straight from the browser, and WhatsApp sends the follow-ups. Permissions decide which features each user gets.',
    problem: 'Real-estate teams handle many incoming leads, and tracking them by hand leads to missed follow-ups.',
    solution: 'REST APIs on a Supabase (PostgreSQL) schema, under an interface of reusable components. Permissions set the features and the profile of each user. AI calling, agent calling on Vobiz and WhatsApp follow-ups are integrated, and the AI agent writes the lead\'s description and changes its status.',
    tags: ['React.js', 'TypeScript', 'Node.js', 'Supabase', 'PostgreSQL', 'REST APIs'],
    metrics: [
      { label: 'Domain', value: 'Real Estate' },
      { label: 'Frontend', value: 'React.js + TS' },
      { label: 'Backend', value: 'Node.js' },
      { label: 'Database', value: 'Supabase' }
    ],
    features: [
      'Every lead\'s data saved, and the lead assigned to a user',
      'Permissions that decide which features each user gets',
      'An AI agent that calls new leads, writes their description and changes their status',
      'Calls from the browser and bridge calls on Vobiz',
      'WhatsApp follow-ups built in',
      'REST APIs, a Supabase (PostgreSQL) schema and reusable UI components'
    ],
    areas: [
      {
        name: 'Leads', icon: 'leads',
        what: 'A lead is a possible customer. Each one is saved with its data and assigned to a user, who follows it up.',
        points: ['Tracked and followed up in one place']
      },
      {
        name: 'Users & permissions', icon: 'permissions',
        what: 'Permissions decide which features a user gets, and the profile of each user is set up to match.'
      },
      {
        name: 'AI calling', icon: 'agent',
        what: 'An AI agent calls every new lead and asks for the details. From the answers it writes the description and changes the status.',
        points: ['Follows up by itself']
      },
      {
        name: 'Calls & WhatsApp', icon: 'calls',
        what: 'Agents call a lead straight from the browser, or through a bridge: their own phone rings first, then the lead\'s.',
        points: ['Automatic WhatsApp follow-ups']
      },
      {
        name: 'Interface & APIs', icon: 'interface',
        what: 'The interface uses components that can be used again. Behind it are the REST APIs of the CRM and its Supabase (PostgreSQL) schema.'
      }
    ],
    flow: [
      { title: 'A lead is saved and assigned', detail: 'Its data goes into the CRM, and the lead to a user.' },
      { title: 'Permissions for each user', detail: 'They decide which features a user gets.' },
      { title: 'The AI agent calls', detail: 'It asks for the details, writes the description and changes the status.' },
      { title: 'An agent calls too', detail: 'From the browser, or over a bridge that rings the agent first, then the lead.' },
      { title: 'Follow up on WhatsApp', detail: 'Follow-up messages go out from the CRM.' },
      { title: 'Notes and status saved', detail: 'REST APIs write them to Supabase (PostgreSQL).' }
    ],
    share: 'UI, APIs and AI calling',
    contribution: 'Worked on the interface, built the REST APIs, the Supabase schema and the permissions, had leads saved and assigned to users, and integrated AI calling, agent calling and WhatsApp follow-ups.',
    category: 'aNquest Media'
  },
  {
    id: 'whatsapp-automation',
    indexNum: '04',
    title: 'WhatsApp Automation',
    subtitle: 'OTPs, Appointments & Lead Follow-ups',
    company: 'aNquest Media',
    isProduction: true,
    description: 'WhatsApp messages that send themselves, through Meta\'s API. In the EMR, an appointment that is booked or changed, a prescription and a doctor\'s leave each send their own message, and OTPs protect the login, a new password and the reviews. In the CRM, leads get their follow-ups. Every message uses a template approved by Meta.',
    problem: 'Telling patients about appointments, prescriptions and a doctor\'s leave, and chasing leads, is slow by hand and easy to miss.',
    solution: 'The message templates were taken through Meta\'s approval, then the Meta WhatsApp Business API was connected to what happens in the EMR: an appointment made or changed, a prescription, a leave, a login. The message goes out in the same way whether the appointment comes from the EMR, the doctor\'s portfolio page or the app.',
    tags: ['Meta WhatsApp Business API', 'Node.js', 'Webhooks'],
    metrics: [
      { label: 'API', value: 'Meta WhatsApp' },
      { label: 'Templates', value: 'Meta-approved' },
      { label: 'EMR', value: 'OTPs + updates' },
      { label: 'CRM', value: 'Lead follow-ups' }
    ],
    features: [
      'Appointment booked or changed: the message goes out by itself',
      'Booked on the doctor\'s portfolio page or in the app: patient and doctor are both told',
      'Prescriptions with their link, and a doctor\'s leave with its dates',
      'OTPs at login, for a new password and before a review',
      'Message templates approved by Meta',
      'Automatic lead follow-ups in the CRM'
    ],
    areas: [
      {
        name: 'Meta API & templates', icon: 'meta',
        what: 'Each message starts as a template that Meta has to approve. The Meta WhatsApp Business API is built into the EMR, so messages go out by themselves.',
        points: ['Follow-ups to leads from the CRM']
      },
      {
        name: 'Appointments', icon: 'patients',
        what: 'The patient gets a message when an appointment is made, and another when it is changed. When a patient books, the doctor gets one as well.',
        points: ['Booked on the doctor\'s portfolio page', 'Booked in the app']
      },
      {
        name: 'Prescriptions & leave', icon: 'prescriptions',
        what: 'A prescription reaches the patient with its link. When a doctor takes leave, all patients hear from which day to which day.'
      },
      {
        name: 'OTPs', icon: 'otp',
        what: 'A one-time password goes out by itself wherever someone has to be verified.',
        points: ['At login', 'When the password is changed', 'Before a review, to verify the patient\'s number']
      },
      {
        name: 'Admin control', icon: 'control',
        what: 'Each admin decides what goes out, when, to whom and with which template. New templates and credits are requested from the super admin, who approves or rejects them.',
        points: ['Usage, with all its details']
      }
    ],
    flow: [
      { title: 'Meta approves the template', detail: 'Each message starts as a template that Meta has to approve.' },
      { title: 'An OTP is sent', detail: 'At login, for a new password, and before a review.' },
      { title: 'Patient and doctor are told', detail: 'A new booking goes to both of them, a change to the patient.' },
      { title: 'Prescriptions and leave', detail: 'A prescription comes with its link, a doctor\'s leave with its dates.' },
      { title: 'The admin decides', detail: 'What goes out, when and to whom. Templates and credits need the super admin\'s approval.' },
      { title: 'Lead follow-up', detail: 'The CRM follows up with its leads the same way.' }
    ],
    share: 'Start to finish',
    contribution: 'Handled all of it: the templates and their approval by Meta, the API in the EMR, the automatic messages to patients and doctors, the OTPs, and the lead follow-ups in the CRM.',
    category: 'aNquest Media'
  },
  {
    id: 'ai-voice-calling',
    featured: true,
    indexNum: '05',
    title: 'AI Voice Calling Agent',
    subtitle: 'Calls New Leads, Takes Notes and Follows Up',
    company: 'aNquest Media',
    isProduction: true,
    description: 'Live in the CRM, where it calls new leads automatically, talks to them and follows up. With tools of its own it writes and saves notes, updates the lead\'s status and makes the follow-up calls. Prompts, temperature and response delay are tuned to reduce hallucinations and keep the conversation natural.',
    problem: 'An AI call only helps when it sounds natural and keeps to the facts. Every answer passes through speech-to-text, the language model and text-to-speech: each step adds a delay the caller can hear, and a model left to itself makes things up.',
    solution: 'OpenAI, Claude, Sarvam AI, LiveKit and Plivo were integrated and compared, and the best-performing setup went ahead: Node.js and TypeScript, OpenAI as the brain, Sarvam AI for speech-to-text and text-to-speech, LiveKit for the live audio and Plivo for the phone line.',
    tags: ['Node.js', 'TypeScript', 'OpenAI API', 'Claude API', 'Sarvam AI STT', 'Sarvam AI TTS', 'LiveKit', 'Plivo'],
    metrics: [
      { label: 'Brain', value: 'OpenAI' },
      { label: 'Speech', value: 'Sarvam AI' },
      { label: 'Audio', value: 'LiveKit' },
      { label: 'Phone line', value: 'Plivo' }
    ],
    features: [
      'Calls new leads automatically, talks to them and follows up',
      'Writes and saves notes, and updates the lead\'s status',
      'Works in the CRM through its own tools and permissions',
      'Prompts and temperature tuned to reduce hallucinations',
      'Response delay tuned, so that the conversation stays natural',
      'OpenAI, Claude, Sarvam AI, LiveKit and Plivo compared, the best setup carried forward'
    ],
    areas: [
      {
        name: 'Calls to leads', icon: 'calls',
        what: 'When a new lead comes in, the agent calls automatically, talks to them and asks for the details.',
        points: ['Makes the follow-up calls too']
      },
      {
        name: 'Prompts & tuning', icon: 'prompts',
        what: 'The prompts tell the agent how to talk to a lead. Temperature and response delay are tuned to reduce hallucinations, where an AI makes things up, and to keep the conversation natural.'
      },
      {
        name: 'Models compared', icon: 'models',
        what: 'OpenAI, Claude, Sarvam AI, LiveKit and Plivo were all integrated and compared, and the best-performing setup carried forward.',
        points: ['OpenAI for the replies', 'Sarvam AI for speech-to-text and text-to-speech']
      },
      {
        name: 'Tools', icon: 'tools',
        what: 'Tool calls let the agent act in the CRM while it talks, instead of only talking.',
        points: ['Writes and saves notes on the lead', 'Updates the lead\'s status', 'Makes the follow-up call']
      },
      {
        name: 'Permissions', icon: 'permissions',
        what: 'They set what the agent may do in the CRM, and were built together with the tool calls so that both work as one.'
      },
      {
        name: 'Phone line', icon: 'line',
        what: 'Plivo carries the phone call, and LiveKit streams the audio in real time, with low latency.'
      }
    ],
    flow: [
      { title: 'A new lead gets a call', detail: 'The agent dials it automatically from the CRM, on Plivo.' },
      { title: 'It asks, the lead answers', detail: 'Sarvam AI hears and speaks, OpenAI thinks, LiveKit carries the audio.' },
      { title: 'Tuned to talk naturally', detail: 'Prompts, temperature and response delay, tuned against made-up answers.' },
      { title: 'Models compared', detail: 'OpenAI, Claude, Sarvam AI, LiveKit and Plivo compared, the best setup kept.' },
      { title: 'Tools do the work', detail: 'With its permissions, it writes and saves notes and updates the status.' },
      { title: 'It follows up', detail: 'The agent makes the follow-up call as well.' }
    ],
    share: 'The agent and its tools',
    contribution: 'Integrated and compared the AI and voice services, wrote the prompts, tuned temperature and response delay, and built the tools and permissions the agent uses for notes, lead status and follow-up calls.',
    category: 'aNquest Media'
  },
  {
    id: 'slack-bot',
    indexNum: '06',
    title: 'Slack Attendance Bot',
    subtitle: 'Attendance by Command, Recorded in Google Sheets',
    isProduction: false,
    description: 'Teammates type a command in Slack for entry, exit or a break. The bot reads it, replies in the channel, posts a summary at the end of the day, and keeps a month-wise record of every employee in Google Sheets.',
    problem: 'Clocking in by hand and updating spreadsheets takes time, and entries go missing.',
    solution: 'A Node.js and Express.js bot on the Slack API with commands of its own. It works out the hours and writes them to Google Sheets through the Sheets API, with OAuth 2.0.',
    tags: ['Node.js', 'Express.js', 'Slack API', 'Google Sheets API', 'Webhooks'],
    metrics: [
      { label: 'Commands', value: 'Entry, exit, break' },
      { label: 'Backend', value: 'Node.js + Express' },
      { label: 'Records', value: 'Google Sheets' },
      { label: 'Summary', value: 'Every day end' }
    ],
    features: [
      'Custom commands for entry, exit and breaks',
      'A reply in the Slack channel to every command',
      'A summary posted at the end of the day',
      'Month-wise records of every employee in Google Sheets',
      'Working hours calculated from entry, exit and breaks'
    ],
    areas: [
      {
        name: 'Commands', icon: 'commands',
        what: 'Teammates type a command in Slack for entry, exit or a break. The bot reads it and replies in the channel.'
      },
      {
        name: 'Working hours', icon: 'hours',
        what: 'The hours of the day are worked out from entry, exit and breaks.'
      },
      {
        name: 'Day-end summary', icon: 'summary',
        what: 'At the end of the day the bot posts a summary in Slack by itself.'
      },
      {
        name: 'Google Sheets', icon: 'sheet',
        what: 'Every employee has a month-wise record in Google Sheets, written through the Sheets API with OAuth 2.0.'
      }
    ],
    flow: [
      { title: 'Entry', detail: 'The bot reads the command and replies in the channel.' },
      { title: 'Break', detail: 'A break is logged with a command too.' },
      { title: 'Exit', detail: 'The exit command closes the day.' },
      { title: 'Working hours', detail: 'Worked out from entry, exit and breaks.' },
      { title: 'Day-end summary', detail: 'The bot posts it in Slack by itself.' },
      { title: 'Month-wise sheets', detail: 'Every employee\'s record in Google Sheets, month by month.' }
    ],
    share: 'The whole bot',
    contribution: 'Built the bot, its commands and replies, the day-end summary, and the Google Sheets that hold each employee\'s month.',
    github: 'https://github.com/ThakurAyushRaj/SLACK-ATTENDANCE',
    cloneUrl: 'https://github.com/ThakurAyushRaj/SLACK-ATTENDANCE.git',
    category: 'Automation'
  },
  {
    id: 'in-app-calling-bridge',
    indexNum: '07',
    title: 'In-App & Bridge Calling',
    subtitle: 'Direct & Number-Masked Calling in the CRM',
    company: 'aNquest Media',
    isProduction: true,
    description: 'Calling built into the CRM with the Vobiz API. An agent calls the lead straight from the browser, or through a bridge: Vobiz rings the agent\'s own phone first, then the lead\'s number, and shows neither side the other\'s.',
    problem: 'Agents have to reach leads at once, from where they already work, without personal phone numbers being shown to either side.',
    solution: 'The Vobiz Voice API is integrated into the CRM in two ways: a direct call over WebRTC, straight from the browser, and a bridge call, where Vobiz rings the agent\'s phone first and then the lead\'s number, so neither side sees the real one.',
    tags: ['Vobiz Voice API', 'Node.js', 'Express.js', 'Webhooks', 'REST APIs'],
    metrics: [
      { label: 'Voice API', value: 'Vobiz' },
      { label: 'Mode', value: 'Browser + bridge' },
      { label: 'Privacy', value: 'Number masking' },
      { label: 'Works in', value: 'The CRM' }
    ],
    features: [
      'Calls the lead straight from the browser, inside the CRM',
      'Bridge calls: the agent\'s phone rings first, then the lead\'s',
      'Neither side sees the other\'s real phone number',
      'Call status through webhooks, and a Call Detail Record for each call'
    ],
    areas: [
      {
        name: 'Calls from the browser', icon: 'direct',
        what: 'One click in the CRM calls the lead over WebRTC, without leaving the page.'
      },
      {
        name: 'Bridge calls', icon: 'bridge',
        what: 'Vobiz rings the agent\'s own phone first, then the lead\'s number, and joins the two.'
      },
      {
        name: 'Number masking', icon: 'masking',
        what: 'In a bridge call neither side sees the other\'s real phone number.'
      },
      {
        name: 'Call records', icon: 'records',
        what: 'Webhooks report the status of a call, and a Call Detail Record is saved for each one.'
      }
    ],
    flow: [
      { title: 'Direct, from the browser', detail: 'One click in the CRM calls the lead over WebRTC.' },
      { title: 'The agent\'s phone rings', detail: 'In a bridge call, Vobiz calls the agent first.' },
      { title: 'Then the lead\'s number', detail: 'Vobiz calls the lead next and joins the two.' },
      { title: 'Both numbers stay hidden', detail: 'Neither side sees the other\'s real phone number.' },
      { title: 'The call is logged', detail: 'Status webhooks come in and a Call Detail Record is saved.' }
    ],
    share: 'Both kinds of call',
    contribution: 'Integrated the Vobiz Voice API into the CRM: the direct calls from the browser and the number-masked bridge calls.',
    category: 'aNquest Media'
  },
  {
    id: 'calendar-todo-app',
    indexNum: '08',
    title: 'Google Calendar To-Do App',
    subtitle: 'A Mobile To-Do List on Your Google Calendar',
    isProduction: false,
    description: 'Connect a Google account, and the to-do app and the calendar work as one: events saved in the app go to Google Calendar, existing ones are fetched into the app, and push notifications remind you of them.',
    problem: 'Keeping tasks in a to-do list and dates in a calendar means looking in two places, and things get missed.',
    solution: 'A React Native app in TypeScript on the Google Calendar API. Users sign in with their Google account; the app then saves events, fetches existing ones and sends the reminders.',
    tags: ['React Native', 'TypeScript', 'Google Calendar API', 'Expo'],
    metrics: [
      { label: 'Platform', value: 'React Native' },
      { label: 'Calendar', value: 'Google Calendar API' },
      { label: 'Sync', value: 'Save + fetch' },
      { label: 'Reminders', value: 'Push' }
    ],
    features: [
      'Connects to the user\'s Google account',
      'Saves events to Google Calendar from the app',
      'Fetches existing events into the app',
      'Push notification reminders'
    ],
    areas: [
      {
        name: 'Google account', icon: 'signin',
        what: 'Users sign in with their Google account, and the app asks for access to the calendar.'
      },
      {
        name: 'Save events', icon: 'save',
        what: 'What is added in the app goes to Google Calendar.'
      },
      {
        name: 'Fetch events', icon: 'patients',
        what: 'What is already in the calendar shows in the app.'
      },
      {
        name: 'Reminders', icon: 'reminder',
        what: 'A push notification comes before an event is due.'
      }
    ],
    flow: [
      { title: 'Connect a Google account', detail: 'The app asks for access to the calendar.' },
      { title: 'Save an event', detail: 'What is added in the app goes to Google Calendar.' },
      { title: 'Fetch existing events', detail: 'What is already in the calendar shows in the app.' },
      { title: 'Get a reminder', detail: 'A push notification comes before it is due.' }
    ],
    share: 'App, sync and reminders',
    contribution: 'Built the mobile interface, the Google account connection, saving and fetching events with the Google Calendar API, and the push reminders.',
    github: 'https://github.com/ThakurAyushRaj/Google-Calender-Intregeted-To-Do-App-React-Native-',
    cloneUrl: 'https://github.com/ThakurAyushRaj/Google-Calender-Intregeted-To-Do-App-React-Native-.git',
    category: 'Mobile App'
  },
  {
    id: 'blog-website',
    indexNum: '09',
    title: 'Blog Website',
    subtitle: 'Estate Journal, an Animated Site about CRMs',
    isProduction: false,
    description: 'Estate Journal is an animated website about CRM software for real estate. It has articles, guides, and a directory of 20 CRMs with a page for each. Pictures trail behind the pointer, the menu opens in bubbles, and a line draws itself as you scroll.',
    problem: 'A real-estate team has many CRMs to choose from, and reading up on them is dry work when every page is plain text.',
    solution: 'A single-page app in React and TypeScript on React Router. GSAP moves the picture trail and the bubble menu, an SVG line follows the scroll, and Tailwind CSS sets the bold editorial type. The articles and the CRMs are typed data, so a new CRM is one more entry.',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'GSAP', 'React Router', 'Vite'],
    metrics: [
      { label: 'Subject', value: 'Real-estate CRMs' },
      { label: 'Directory', value: '20 CRMs' },
      { label: 'Motion', value: 'GSAP' },
      { label: 'Live on', value: 'Vercel' }
    ],
    features: [
      'A directory of 20 CRMs, with a search and a filter by category',
      'A page for each CRM: features, pros and cons, pricing and use cases',
      'A picture trail behind the pointer and a bubble menu, both in GSAP',
      'A line that draws itself with the scroll',
      'Buttons with eyes that follow the pointer',
      'Articles, and guides on what a CRM is and what it brings'
    ],
    areas: [
      {
        name: 'CRM directory', icon: 'search',
        what: '20 CRMs for real estate, with a search and a filter by category.'
      },
      {
        name: 'CRM pages', icon: 'pages',
        what: 'Each CRM has a page of its own: features, pros and cons, pricing and use cases.'
      },
      {
        name: 'Articles & guides', icon: 'articles',
        what: 'Articles, and guides on what a CRM is and what it brings.'
      },
      {
        name: 'Motion', icon: 'motion',
        what: 'Pictures trail behind the pointer and the menu opens in bubbles, both in GSAP. A line draws itself with the scroll.',
        points: ['Buttons with eyes that follow the pointer']
      }
    ],
    flow: [
      { title: 'The cover moves', detail: 'Pictures trail behind the pointer, with GSAP.' },
      { title: 'The menu is a bubble', detail: 'It opens in bubbles, with GSAP as well.' },
      { title: 'Find a CRM', detail: 'Search the 20 CRMs, or filter them by category.' },
      { title: 'Read its page', detail: 'Features, pros and cons, pricing and use cases.' },
      { title: 'Articles and guides', detail: 'On what a CRM is and what it brings, beside a line that draws itself.' },
      { title: 'Buttons with eyes', detail: 'Their eyes follow the pointer.' }
    ],
    share: 'The whole frontend',
    contribution: 'Designed and built the complete frontend with React, TypeScript and Tailwind CSS.',
    github: 'https://github.com/ThakurAyushRaj/Blog-Website',
    cloneUrl: 'https://github.com/ThakurAyushRaj/Blog-Website.git',
    liveUrl: 'https://blog-website-murex-sigma.vercel.app/',
    category: 'Frontend'
  },
  {
    id: 'attendance-tracker-app',
    indexNum: '10',
    title: 'Attendance Tracker App',
    subtitle: 'Check In, Check Out & the Month in Numbers',
    isProduction: false,
    description: 'A mobile app for your own attendance. Sign in with Google, check in, and a timer runs until you check out. Every day goes into the history, and the month is added up in days, hours and the salary earned so far.',
    problem: 'When nobody writes down the start and the end of a working day, it is hard to say later how many days and hours the month really had.',
    solution: 'A React Native app on Expo, in TypeScript. The attendance is kept in Supabase, one record a day, and a small Node.js and Express backend sends the push notifications through Firebase Cloud Messaging.',
    tags: ['React Native', 'Expo', 'TypeScript', 'Supabase', 'Express.js', 'FCM Push'],
    metrics: [
      { label: 'Platform', value: 'React Native' },
      { label: 'Sign-in', value: 'Google' },
      { label: 'Data', value: 'Supabase' },
      { label: 'Alerts', value: 'FCM push' }
    ],
    features: [
      'Google sign-in',
      'Check in and check out once a day, with a timer in between',
      'History of the month, with the hours of every day',
      'Days present, absent and half, total hours and attendance rate',
      'Salary earned so far, worked out from the days',
      'A push notification after sign-in, sent by its own backend',
      'Profile with a photo, light and dark theme'
    ],
    areas: [
      {
        name: 'Sign-in & push', icon: 'signin',
        what: 'Users sign in with Google. An Express backend then sends a welcome notification through Firebase Cloud Messaging.'
      },
      {
        name: 'Check in & out', icon: 'hours',
        what: 'One check-in and one check-out a day, saved in Supabase, with a timer that runs in between.'
      },
      {
        name: 'Month in numbers', icon: 'performance',
        what: 'Days present, absent and half, total hours, attendance rate, and the salary earned so far.'
      },
      {
        name: 'History & profile', icon: 'profile',
        what: 'The history of the month has the hours of every day. The profile has a photo, and the app a light and a dark theme.'
      }
    ],
    flow: [
      { title: 'Sign in with Google', detail: 'A push notification says welcome, sent through Firebase Cloud Messaging.' },
      { title: 'Check in', detail: 'The time is saved in Supabase and the timer starts.' },
      { title: 'Check out', detail: 'Once a day. The timer stops, and the hours of the day are saved.' },
      { title: 'Look at the history', detail: 'The month, with the hours of every day.' },
      { title: 'See the month in numbers', detail: 'Days present, total hours and the salary earned so far.' },
      { title: 'Profile and themes', detail: 'A photo of your own, and a light and a dark theme.' }
    ],
    share: 'App, backend and push',
    contribution: 'Built the app, its data in Supabase, and the Express backend that sends the push notifications.',
    github: 'https://github.com/ThakurAyushRaj/Google-Auth_FCM-Notification_Admin-Pannel_Attendence-Tracker_App-React-Native-',
    cloneUrl: 'https://github.com/ThakurAyushRaj/Google-Auth_FCM-Notification_Admin-Pannel_Attendence-Tracker_App-React-Native-.git',
    category: 'Mobile App'
  },
  {
    id: 'erp-website',
    indexNum: '11',
    title: 'ERP Website System',
    subtitle: 'Staff, Inventory, Orders & Reports in One Place',
    isProduction: false,
    description: 'An ERP web app that shows the work of a company in one place. The dashboard has revenue, orders, active staff and low stock; behind it are pages for employees, inventory, sales orders and reports. The whole workspace comes in 12 colour themes.',
    problem: 'When staff, stock and sales sit in separate spreadsheets, nobody sees the whole picture.',
    solution: 'One React and TypeScript app on React Router, with typed data for employees, stock and orders. The pages share the same records, kept in the browser, so an order shows up on the dashboard and in the reports as well. It is a frontend, without a server.',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'React Router', 'Vite'],
    metrics: [
      { label: 'Pages', value: '5 modules' },
      { label: 'Themes', value: '12 colours' },
      { label: 'Frontend', value: 'React + TS' },
      { label: 'Live on', value: 'Vercel' }
    ],
    features: [
      'Dashboard with revenue, orders, active staff and low-stock alerts',
      'Employees: add, search by name, role or department, switch on and off',
      'Inventory with stock, reorder level and value of every SKU',
      'Orders that go from Pending to Paid to Shipped',
      'Sales reports by month, exported as CSV',
      '12 colour themes for the whole workspace'
    ],
    areas: [
      {
        name: 'Dashboard', icon: 'dashboard',
        what: 'Revenue, orders, active staff and low-stock alerts on one page.'
      },
      {
        name: 'Employees', icon: 'staff',
        what: 'Add people, search them by name, role or department, and switch them on or off.'
      },
      {
        name: 'Inventory', icon: 'inventory',
        what: 'Stock, reorder level and value of every SKU, with low-stock alerts.'
      },
      {
        name: 'Orders', icon: 'orders',
        what: 'Each order goes from Pending to Paid to Shipped.'
      },
      {
        name: 'Reports', icon: 'performance',
        what: 'Sales by month, exported as CSV.'
      },
      {
        name: 'Themes', icon: 'themes',
        what: 'The whole workspace comes in 12 colour themes.'
      }
    ],
    flow: [
      { title: 'Dashboard', detail: 'Revenue, orders, active staff and low-stock alerts on one page.' },
      { title: 'Employees', detail: 'Add people, search them, and switch their status on or off.' },
      { title: 'Inventory', detail: 'Stock and reorder level of every SKU, with low-stock alerts.' },
      { title: 'Orders', detail: 'Each one goes from Pending to Paid to Shipped.' },
      { title: 'Reports', detail: 'Revenue by month, exported as CSV.' },
      { title: 'Themes', detail: 'The whole workspace comes in 12 colour themes.' }
    ],
    share: 'Landing page to dashboard',
    contribution: 'Built the whole app: the landing page, the dashboard and its modules, and the typed data behind them.',
    github: 'https://github.com/ThakurAyushRaj/ERP-Website',
    cloneUrl: 'https://github.com/ThakurAyushRaj/ERP-Website.git',
    liveUrl: 'https://erp-website-gamma.vercel.app/',
    category: 'Frontend'
  },
  {
    id: 'real-estate-app',
    featured: true,
    indexNum: '12',
    title: 'Real Estate Property App',
    subtitle: 'A Property Website, Turned into a Mobile App',
    description: 'A MagicBricks-style property website as a native mobile app, on the same backend. It has a home page, listing pages for individual and business users, search filters and user profiles.',
    problem: 'The property listings lived only on a website, and the mobile experience needed a native app without building a second backend.',
    solution: 'Rebuilt the website as a React Native CLI app on top of the existing REST APIs, so web and mobile share one backend.',
    tags: ['React Native CLI', 'REST APIs'],
    metrics: [
      { label: 'Platform', value: 'React Native CLI' },
      { label: 'Backend', value: 'Same as the website' },
      { label: 'Users', value: 'Individual + business' },
      { label: 'Domain', value: 'Real Estate' }
    ],
    features: [
      'Home page and property listing pages',
      'Separate listing pages for individual and business users',
      'Search filters',
      'User profiles'
    ],
    areas: [
      {
        name: 'Website to app', icon: 'mobile',
        what: 'The property website became a native app on the same REST APIs, so there is no second backend to build.'
      },
      {
        name: 'Property listings', icon: 'listings',
        what: 'Individual and business users each have their own listing pages.'
      },
      {
        name: 'Search & profiles', icon: 'search',
        what: 'A home page, search filters and user profiles.'
      }
    ],
    flow: [
      { title: 'It began as a website', detail: 'The property listings lived only on the web.' },
      { title: 'Same REST APIs', detail: 'The app reuses the backend, so there is no second one to build.' },
      { title: 'A home page', detail: 'The native app opens with one of its own.' },
      { title: 'Listings for both', detail: 'Separate pages for individual and business users.' },
      { title: 'Search filters', detail: 'They narrow the listings down.' },
      { title: 'User profiles', detail: 'Every user has a profile in the app.' }
    ],
    share: 'From website to app',
    contribution: 'Turned the existing website into a mobile app on the same backend, and built the home, listing, search and profile screens.',
    category: 'Mobile App'
  }
];