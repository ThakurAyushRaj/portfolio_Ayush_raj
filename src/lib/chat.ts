/** What goes back and forth with the assistant's server (api/chat.ts). */
export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

/** Asks the AI. `onText` gets the answer so far, each time more of it is there; at the end all of it is returned. */
export async function streamAnswer(messages: ChatTurn[], onText: (soFar: string) => void, signal: AbortSignal): Promise<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages: messages.map(({ role, text }) => ({ role, text })) }),
    signal,
  });
  if (!res.ok || !res.body) {
    const msg = (await res.text().catch(() => '')).slice(0, 200);
    throw new Error(msg || 'The assistant is unavailable right now.');
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let reply = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    reply += decoder.decode(value, { stream: true });
    onText(reply);
  }
  // Any bytes of a character split across the last two chunks.
  const tail = decoder.decode();
  if (tail) onText((reply += tail));
  if (!reply.trim()) throw new Error('No answer came back. Please try again.');
  return reply;
}
