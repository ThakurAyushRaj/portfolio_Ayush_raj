import {
  AudioLines, Building2, CalendarCheck, Fingerprint, HeartPulse, Home, LayoutDashboard, MessageCircle, PenLine,
  PhoneForwarded, Slack, Users, type LucideIcon,
} from 'lucide-react';

interface Cover {
  /** Short enough for a small cover. */
  name: string;
  icon: LucideIcon;
  /** Its colour by day and, as an icon on ink, by night. */
  tone: [day: string, night: string];
}

/** The cover of each project (data/projects.ts) in the first section's deck, by its id. */
export const PROJECT_COVERS: Record<string, Cover> = {
  'emr-healthcare': { name: 'EMR', icon: HeartPulse, tone: ['#0f7f80', '#3cbdb9'] },
  hrms: { name: 'HRMS', icon: Users, tone: ['#6a4bb5', '#a58be6'] },
  'crm-real-estate': { name: 'CRM', icon: Building2, tone: ['#b26a14', '#e2a552'] },
  'whatsapp-automation': { name: 'WhatsApp', icon: MessageCircle, tone: ['#1c8a4b', '#4cc97f'] },
  'ai-voice-calling': { name: 'AI Voice', icon: AudioLines, tone: ['#3a50b8', '#8093ee'] },
  'slack-bot': { name: 'Slack Bot', icon: Slack, tone: ['#8a2f6b', '#d07ab3'] },
  'in-app-calling-bridge': { name: 'Calling', icon: PhoneForwarded, tone: ['#bf2e1b', '#ee6a55'] },
  'calendar-todo-app': { name: 'Calendar', icon: CalendarCheck, tone: ['#1d6fb5', '#5eaee8'] },
  'blog-website': { name: 'Blog', icon: PenLine, tone: ['#4a5c66', '#9db0ba'] },
  'attendance-tracker-app': { name: 'Attendance', icon: Fingerprint, tone: ['#a83a5c', '#e5799a'] },
  'erp-website': { name: 'ERP', icon: LayoutDashboard, tone: ['#2c6b4f', '#6bbd97'] },
  'real-estate-app': { name: 'Property', icon: Home, tone: ['#95511f', '#dc9460'] },
};
