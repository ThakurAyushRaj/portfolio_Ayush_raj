// Builds the site for the tests, into out/test-site. With made-up EmailJS ids
// (they win over those in .env), so that no test can ever send a real email.
import { build } from 'vite';

process.env.VITE_EMAILJS_SERVICE_ID = 'test-service';
process.env.VITE_EMAILJS_TEMPLATE_ID = 'test-template';
process.env.VITE_EMAILJS_PUBLIC_KEY = 'test-key';
await build({ logLevel: 'warn', build: { outDir: 'out/test-site', emptyOutDir: true } });
