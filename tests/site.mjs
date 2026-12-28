// Serves the built site as Vercel does, with an assistant that answers from
// here: the real AI is never asked.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { root } from './modules.mjs';

export const SITE = path.join(root, 'out', 'test-site');

const KINDS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.pdf': 'application/pdf',
};

/** `replies` says what each address under /api answers; `asked` keeps what it was sent. */
export async function serveSite(replies) {
  const asked = [];
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://site');
    if (pathname in replies) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      asked.push({ to: pathname, body: JSON.parse(Buffer.concat(chunks).toString()) });
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      // In pieces that don't end where a word or a line does, as from the AI.
      for (const piece of replies[pathname].match(/[^]{1,70}/g)) {
        res.write(piece);
        await new Promise((resolve) => setTimeout(resolve, 15));
      }
      return res.end();
    }
    let file = path.join(SITE, decodeURIComponent(pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const found = file.startsWith(SITE) && existsSync(file);
    if (!found) file = path.join(SITE, '404.html');
    res.writeHead(found ? 200 : 404, { 'content-type': KINDS[path.extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    asked,
    close: () => {
      server.closeAllConnections();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}
