// Rate limits for the portfolio assistant, so nobody can drain the Gemini
// quota.
//
// Fixed windows, counted per visitor IP, plus one site-wide daily cap.
//
// Durable mode: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
// (free Upstash Redis). Vercel > Storage > Upstash names them
// KV_REST_API_URL and KV_REST_API_TOKEN instead; both are read. Counts are
// then shared by every Edge instance.
//
// Fallback: without those, counts live in the memory of each running
// instance. That stops quick bursts, but a determined caller who hits
// fresh instances can get past it.

export interface Limit {
  name: string;
  max: number;
  windowSec: number;
  global?: boolean;
  /** Shifts the window edge, in seconds (the site cap resets with Google's quota at midnight Pacific). */
  offsetSec?: number;
}

const num = (v: string | undefined, d: number) => (v && Number(v) > 0 ? Number(v) : d);

export const LIMITS: Limit[] = [
  { name: 'min', max: num(process.env.CHAT_LIMIT_PER_MINUTE, 6), windowSec: 60 },
  { name: 'hour', max: num(process.env.CHAT_LIMIT_PER_HOUR, 30), windowSec: 3600 },
  { name: 'day', max: num(process.env.CHAT_LIMIT_PER_DAY, 60), windowSec: 86_400 },
  // Free tier: ~20 a day each on the Flash models and Helium, plus 500 on Flash Lite, so stop a
  // little short of that total and show a friendly note instead of an error.
  { name: 'site-day', max: num(process.env.CHAT_LIMIT_SITE_PER_DAY, 540), windowSec: 86_400, global: true, offsetSec: -8 * 3600 },
];

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0] || req.headers.get('x-real-ip') || 'unknown').trim().slice(0, 64);
}

export interface Verdict {
  ok: boolean;
  limit?: Limit;
  retryAfter?: number;
}

// ── memory fallback ──
const memory = new Map<string, { count: number; reset: number }>();

function hitMemory(key: string, windowSec: number, now: number) {
  if (memory.size > 5000) for (const [k, v] of memory) if (v.reset <= now) memory.delete(k);
  let entry = memory.get(key);
  if (!entry || entry.reset <= now) {
    entry = { count: 0, reset: now + windowSec * 1000 };
    memory.set(key, entry);
  }
  entry.count += 1;
  return { count: entry.count, ttl: Math.ceil((entry.reset - now) / 1000) };
}

// ── Upstash REST (no SDK) ──
async function hitRedis(keys: { key: string; windowSec: number }[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  const commands = keys.flatMap(({ key, windowSec }) => [
    ['INCR', key],
    ['EXPIRE', key, String(windowSec), 'NX'],
    ['TTL', key],
  ]);
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`upstash ${res.status}`);
    const out = (await res.json()) as { result?: number; error?: string }[];
    return keys.map((_, i) => ({ count: Number(out[i * 3]?.result ?? 0), ttl: Number(out[i * 3 + 2]?.result ?? 0) }));
  } catch (error) {
    console.error('[chat] rate limit store failed, using memory', String(error));
    return null;
  }
}

export async function checkRateLimit(req: Request): Promise<Verdict> {
  const ip = clientIp(req);
  const now = Date.now();
  const keys = LIMITS.map((l) => {
    const slot = Math.floor((now + (l.offsetSec ?? 0) * 1000) / (l.windowSec * 1000));
    return { key: `chat:${l.name}:${l.global ? 'all' : ip}:${slot}`, windowSec: l.windowSec };
  });
  const counts = (await hitRedis(keys)) ?? keys.map((k) => hitMemory(k.key, k.windowSec, now));
  for (let i = 0; i < LIMITS.length; i++) {
    if (counts[i].count > LIMITS[i].max) {
      return { ok: false, limit: LIMITS[i], retryAfter: Math.max(1, counts[i].ttl || LIMITS[i].windowSec) };
    }
  }
  return { ok: true };
}

export function limitMessage(v: Verdict): string {
  switch (v.limit?.name) {
    case 'min':
      return "You're asking quickly. Please wait a minute and try again.";
    case 'hour':
      return "You've reached the hourly question limit. Please try again a little later, or email rajayush226@gmail.com.";
    case 'day':
      return "You've reached today's question limit. For more, email Ayush at rajayush226@gmail.com or use the Contact form.";
    default:
      return 'The assistant is resting for today. Please email Ayush at rajayush226@gmail.com or use the Contact form.';
  }
}
