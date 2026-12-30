import { PROJECTS } from '@/data/projects';

// What else Chiku has to say on a project's card (components/ChikuGuide.tsx), so
// that it does not offer the same thing in the same way each time: a riddle, a
// fact, a question it asks itself. All of it is in data/projects.ts too.

export interface Riddle {
  /** The right answer comes first here; on the page they are shuffled. */
  asks: string;
  options: [string, string, string];
  /** Did you know? */
  fact: string;
  /** Something to wonder about. */
  wonder: string;
  /** Each leads to the part of the project it is about, by its name. */
  about: { riddle: string; fact: string; wonder: string };
}

export const RIDDLES: Record<string, Riddle> = {
  'emr-healthcare': {
    asks: 'A bill is made. What does the stock do?',
    options: ['It counts down', 'Nothing', 'It waits'],
    fact: 'Doctors can write a prescription by hand here, on a canvas.',
    wonder: 'How does it know which medicine is in stock?',
    about: { riddle: 'Inventory', fact: 'Prescriptions', wonder: 'Prescriptions' },
  },
  hrms: {
    asks: 'Who tells the HRMS that somebody came late?',
    options: ['A biometric device', 'The boss', 'Nobody'],
    fact: 'Feedback can be anonymous here.',
    wonder: 'What happens once somebody is hired?',
    about: { riddle: 'Attendance & schedules', fact: 'Notices & feedback', wonder: 'Onboarding & offboarding' },
  },
  'crm-real-estate': {
    asks: 'A new lead comes in. Who calls first?',
    options: ['An AI agent', 'The boss', 'Nobody'],
    fact: 'Agents can call a lead straight from the browser.',
    wonder: 'Who gets to see which feature?',
    about: { riddle: 'AI calling', fact: 'Calls & WhatsApp', wonder: 'Users & permissions' },
  },
  'whatsapp-automation': {
    asks: 'Who approves every message template?',
    options: ['Meta', 'The patient', 'Nobody'],
    fact: 'A doctor goes on leave, and all patients get the dates by themselves.',
    wonder: 'Who decides which message goes out?',
    about: { riddle: 'Meta API & templates', fact: 'Prescriptions & leave', wonder: 'Admin control' },
  },
  'ai-voice-calling': {
    asks: 'In a call, what is Sarvam AI?',
    options: ['Ears and voice', 'The brain', 'The phone line'],
    fact: 'He compared five AI and voice services before he chose.',
    wonder: 'How do you keep an AI from making things up?',
    about: { riddle: 'Models compared', fact: 'Models compared', wonder: 'Prompts & tuning' },
  },
  'slack-bot': {
    asks: 'Where does the bot keep the month?',
    options: ['In Google Sheets', 'In Slack', 'On paper'],
    fact: 'It posts a summary at the end of the day, all by itself.',
    wonder: 'How does it work out the hours?',
    about: { riddle: 'Google Sheets', fact: 'Day-end summary', wonder: 'Working hours' },
  },
  'in-app-calling-bridge': {
    asks: 'A bridge call: whose phone rings first?',
    options: ['The agent\'s', 'The lead\'s', 'Both at once'],
    fact: 'Neither side ever sees the other\'s number.',
    wonder: 'What is left of a call once it is over?',
    about: { riddle: 'Bridge calls', fact: 'Number masking', wonder: 'Call records' },
  },
  'calendar-todo-app': {
    asks: 'You save an event in the app. Where does it go?',
    options: ['To Google Calendar', 'Nowhere else', 'Into an email'],
    fact: 'It works the other way, too: events from the calendar show in the app.',
    wonder: 'And if I forget a meeting?',
    about: { riddle: 'Save events', fact: 'Fetch events', wonder: 'Reminders' },
  },
  'blog-website': {
    asks: 'How many CRMs are in its directory?',
    options: ['20', '5', '100'],
    fact: 'It has buttons with eyes that follow the pointer. Like mine!',
    wonder: 'How can a menu open like a bubble?',
    about: { riddle: 'CRM directory', fact: 'Motion', wonder: 'Motion' },
  },
  'attendance-tracker-app': {
    asks: 'What runs from check-in to check-out?',
    options: ['A timer', 'A race', 'Nothing'],
    fact: 'It works out what you have earned so far this month.',
    wonder: 'How many days did I really work?',
    about: { riddle: 'Check in & out', fact: 'Month in numbers', wonder: 'Month in numbers' },
  },
  'erp-website': {
    asks: 'How many colour themes does the ERP have?',
    options: ['12', '2', '1'],
    fact: 'An order goes from Pending to Paid to Shipped.',
    wonder: 'What if something is nearly sold out?',
    about: { riddle: 'Themes', fact: 'Orders', wonder: 'Inventory' },
  },
  'real-estate-app': {
    asks: 'The website and the app: how many backends?',
    options: ['One for both', 'Two', 'None'],
    fact: 'Business and individual users have listing pages of their own.',
    wonder: 'How do you find a home in there?',
    about: { riddle: 'Website to app', fact: 'Property listings', wonder: 'Search & profiles' },
  },
};

/** The question that leads to that part. */
export const riddleAsks = (id: string, which: keyof Riddle['about']) =>
  `Tell me more about "${RIDDLES[id].about[which]}" in the ${PROJECTS.find((it) => it.id === id)!.title} project.`;
