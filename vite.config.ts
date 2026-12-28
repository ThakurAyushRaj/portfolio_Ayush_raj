import path from "path"
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { pages } from './tools/pages'

// In dev, serve the Vercel functions in /api (only /api/chat for now) from
// the Vite server, so the portfolio assistant works with `npm run dev`.
// Server-only secrets (GEMINI_API_KEY) come from .env into process.env here
// and are never exposed to the browser bundle.
const devApi = (): Plugin => ({
  name: 'dev-api',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/api/chat', async (req, res) => {
      try {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const request = new Request(`http://localhost${req.originalUrl ?? '/api/chat'}`, {
          method: req.method,
          headers: {
            'content-type': req.headers['content-type'] ?? 'application/json',
            'x-forwarded-for': req.socket.remoteAddress ?? 'local',
          },
          body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
        });
        const mod = await server.ssrLoadModule('/api/chat.ts');
        const response: Response = await mod.default(request);
        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        if (!response.body) return res.end();
        const reader = response.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      } catch (error) {
        server.config.logger.error(`[dev-api] ${String(error)}`);
        res.statusCode = 500;
        res.end('Dev API error');
      }
    });
  },
});

// The loading screen's first picture is in index.html itself. A stylesheet in
// the head would hold it back until the whole stylesheet has arrived, so the
// link goes behind it: a browser paints what comes before.
const pictureFirst = (): Plugin => ({
  name: 'picture-first',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => {
      const links: string[] = [];
      const head = html.replace(/\s*<link rel="stylesheet"[^>]*href="\/assets\/[^>]*>/g, (link) => {
        links.push(link);
        return '';
      });
      return head.replace(/(\s*)(<div id="root">)/, (_, space, root) => `${links.join('')}${space}${root}`);
    },
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of Object.keys(env).filter((k) => /^(GEMINI_|CHAT_LIMIT_|UPSTASH_REDIS_REST_|KV_REST_API_(URL|TOKEN)$)/.test(k))) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }
  return {
    plugins: [react(), devApi(), pictureFirst(), pages()],
    build: {
      rollupOptions: {
        output: {
          // Big libraries in their own files: they change less often than the
          // site's code, so browsers keep them cached between deploys.
          manualChunks: {
            motion: ['framer-motion'],
            react: ['react', 'react-dom'],
          },
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
})
