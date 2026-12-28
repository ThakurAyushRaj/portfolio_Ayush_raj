// The project's own TypeScript, loaded for a test. Without vite.config.ts,
// which would bring the real keys from .env along.
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

export const root = fileURLToPath(new URL('..', import.meta.url));

export async function openModules() {
  const server = await createServer({
    root,
    configFile: false,
    envDir: 'tests',
    logLevel: 'error',
    appType: 'custom',
    cacheDir: 'out/test-cache',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
    resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  });
  return {
    load: (file) => server.ssrLoadModule(file),
    /** As after a restart: what a module remembers is gone. */
    fresh: (file) => {
      server.moduleGraph.invalidateAll();
      return server.ssrLoadModule(file);
    },
    close: () => server.close(),
  };
}
