// Sends the contact chat's message through EmailJS (https://www.emailjs.com),
// using its REST endpoint directly so no SDK is bundled.
//
// The three IDs come from .env (VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID,
// VITE_EMAILJS_PUBLIC_KEY; on Vercel, Environment Variables). They are baked into the
// build, which is expected: the EmailJS public key is meant for browsers.
// Restrict the allowed origins in the EmailJS dashboard (Account → Security).
//
// Template variables sent: {{name}}, {{email}}, {{reply_to}}, {{subject}},
// {{message}}, {{time}}.

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined;
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined;

const ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';
const TIMEOUT_MS = 15_000;

export const emailConfigured = Boolean(SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY);

export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function sendContactEmail(msg: ContactMessage): Promise<void> {
  if (!emailConfigured) {
    throw new Error('EmailJS is not configured: set the VITE_EMAILJS_* values in .env and rebuild.');
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        service_id: SERVICE_ID,
        template_id: TEMPLATE_ID,
        user_id: PUBLIC_KEY,
        template_params: {
          name: msg.name,
          email: msg.email,
          reply_to: msg.email,
          subject: msg.subject,
          message: msg.message,
          time: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        },
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`EmailJS ${res.status}${detail ? `: ${detail}` : ''}`);
    }
  } finally {
    window.clearTimeout(timer);
  }
}
