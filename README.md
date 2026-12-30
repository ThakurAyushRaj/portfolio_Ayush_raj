# Ayush Raj: portfolio

[![Check](https://github.com/ThakurAyushRaj/portfolio_Ayush_raj/actions/workflows/check.yml/badge.svg)](https://github.com/ThakurAyushRaj/portfolio_Ayush_raj/actions/workflows/check.yml)

The website of Ayush Raj, Software Development Engineer at aNquest Media: EMR, HRMS and CRM products, AI voice calling and mobile apps, with an AI assistant that answers questions about them.

**Live: [portfolio-ayush-raj.vercel.app](https://portfolio-ayush-raj.vercel.app)**

[![The first screen, by day](docs/home.jpg)](https://portfolio-ayush-raj.vercel.app)

## What is in it

- **12 projects, each acted out.** Every card has a drawing that plays the product's steps with sample data. Its popup explains the project part by part and has an address of its own, such as [/projects/hrms](https://portfolio-ayush-raj.vercel.app/projects/hrms), with its own preview picture for WhatsApp and LinkedIn.
- **Chiku, an AI assistant** that answers from the facts of this portfolio only and says so when something is not in them. It also hops about on the cards and buttons and explains, when it is pressed, what it stands on. On every project it does what that project is about, from the doctor's visit on the EMR to a ringing telephone on the AI calling agent. It asks riddles, answers the site's own questions at once from the site's own data, and types on the keyboard of tools. It can be picked up and thrown.
- **Day and night**, a search on <kbd>Ctrl</kbd> <kbd>K</kbd>, and a layout from 320 px up. It calms down for visitors who prefer reduced motion and for slower computers.

[![A project's popup, by night](docs/project.jpg)](https://portfolio-ayush-raj.vercel.app/projects/emr-healthcare)

## Built with

| Part | With |
| --- | --- |
| Page | React 18, TypeScript, Vite, Tailwind CSS |
| Movement | Framer Motion, and CSS animations that the browser ties to its own scroll; the dust figure is WebGL in a web worker, without a 3D library |
| AI | Google Gemini behind a Vercel Edge Function, streamed to the page |
| Limits | Requests counted per visitor and per day in Upstash Redis |
| Messages | EmailJS |
| Tests | Node's own test runner and a real Chrome, on every push with GitHub Actions |

The key to Gemini stays on the server. When one model is busy or its quota is spent, the next one answers.

## Run it

You need Node 22 or newer.

```bash
npm ci
npm run dev
```

The page works without any keys. For the assistant and the contact form, put these into a file named `.env`:

| Name | What for |
| --- | --- |
| `GEMINI_API_KEY` | The assistant |
| `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY` | Messages from the contact form and the assistant |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional: limits that hold across all servers. Without them each server counts for itself |
| `GEMINI_MODELS`, `CHAT_LIMIT_PER_MINUTE`, `CHAT_LIMIT_PER_HOUR`, `CHAT_LIMIT_PER_DAY`, `CHAT_LIMIT_SITE_PER_DAY`, `CHAT_PATIENCE_MS` | Optional: another order of models, other limits, how long to wait before the next model is asked as well |

## Check it

```bash
npm run lint
npm run build
npm test
```

`npm test` builds the site and opens it in Chrome: the popup and its addresses, every link, the search, phone widths, day and night, the assistant, Chiku on the page and the message form. The AI and the email service are played by the tests, so nothing is sent.

## Where things are

```
api/            the assistant's server side: chat, facts, rate limit
src/components/ the sections of the page, the popup, the assistant
src/data/       the projects and skills, as data
src/lib/        scrolling, addresses, opening the assistant
tests/          what npm test runs
tools/          the pages for each project and their preview pictures
DESIGN.md       how the site looks and moves, and why
```

After a change to `src/lib/skyArt.ts`, `node tools/switch-art.mjs` draws the theme switch's small pictures again. After a change to a project, `node tools/share-cards.mjs http://localhost:5173` takes its preview picture again while `npm run dev` is running.

## Contact

[rajayush226@gmail.com](mailto:rajayush226@gmail.com) · [LinkedIn](https://www.linkedin.com/in/ayush-raj-8348a9260) · [GitHub](https://github.com/ThakurAyushRaj)
