# Design: Ink & Signal

The portfolio's visual identity. Every colour, type style and motion rule on the
site comes from what is written here; the values live as CSS variables in
`src/index.css` (`html.dark` / `html.light` blocks) and are exposed to Tailwind
as the `fam-*` colours in `tailwind.config.js`.

## Idea

A software engineer whose work is about communication: CRM and EMR systems,
WhatsApp and voice APIs, low-latency calling. The page reads like a printed
engineering journal: deep sea-ink and paper, set in an editorial serif, with one
colour reserved for the signal, the thing that matters on each screen.

## Research

The palette and fonts were picked after looking at these sources:

- 21st.dev theme **432 Editorial**: deep sea-ink `#031A29` on paper `#F7F5F0`,
  zero radius. This gave the base and the sharp, printed shape.
- 21st.dev theme **Paper and Ink**: ink on paper with a signal red
  (`#b3261e` / `#e5574e`). This gave the single accent.
- Rejected: Green Notes (forest and amber, too close to the old gold), Portfolio
  Pro Dark (lime on slate, a generic SaaS look), and the "Portfolio/Personal"
  row of the ui-ux-pro-max palette set (monochrome and blue).
- Type pairings from the ui-ux-pro-max typography set: **Newsreader** (News
  Editorial) for display, **IBM Plex Sans** with **JetBrains Mono** (Developer
  Mono) for body text and labels.

## Colour

Each theme is defined on its own. The light theme is not an inverted dark theme.
Values are worked out in OKLCH: neutrals use hue 232 (sea-ink) and the signal
uses hue 31 (vermilion).

| Token | Night (dark) | Day (light) | Use |
|---|---|---|---|
| `bg` | `#03131b` | `#f5f4f0` | page |
| `surface` | `#0a1c25` | `#fcfcf9` | raised panels |
| `surface-2` | `#13252f` | `#e3e9ec` | inputs, tags, footer |
| `text` | `#f1f0ec` | `#0b1d26` | primary text, 16.5:1 / 15.7:1 |
| `muted` | `#9fadb5` | `#4c5a62` | secondary text, 8.2:1 / 6.5:1 |
| `line` | paper @ 13% | `#ccd4d8` | hairlines, dividers |
| `accent` | `#f5624c` | `#bf2e1b` | the signal: one word per headline, CTAs, active state, 6.1:1 / 5.3:1 |
| `accent-hi` | `#fe9d8b` | `#902011` | hover and pressed accent |
| `tile` | `#1a2e39` | `#152933` | project tiles (ink in both themes) |
| `danger` / `success` | `#fb836f` / `#7bcba1` | `#a82514` / `#176e4a` | form states |

Rules:

- Red marks one thing at a time. Faint lines and glows are always neutral,
  never red.
- No gradient text and no colour glows.

## Type

- **Display**: Newsreader, light weight (400–450), tight tracking
  (−0.035em). The last word of each headline is set in italic in the signal
  colour.
- **Body**: IBM Plex Sans.
- **Labels, indices, meta**: JetBrains Mono, uppercase, tracked +0.18em.
- Each section opens with `SectionHeader` (`src/components/ui/SectionHeader.tsx`):
  a narrow index column with `(01)` and a label, then a large serif title and
  the intro text, with a hairline that draws in underneath.

## Shape

Corners are sharp: `--radius` is 0.3rem, and Tailwind's `xl`, `2xl` and `3xl`
are reduced to 8, 10 and 14 px. Facts are set as ruled ledgers (see the hero),
not as cards.

## Motion

- Framer Motion handles the hero stagger, the scroll-in stagger and filter
  reflow of the project and skill grids, and the role rotator. The shared
  variants are in `src/lib/motionVariants.ts`.
- CSS keyframes, triggered by IntersectionObserver in `src/lib/motion.ts`,
  handle word-by-word headline reveals, the section hairlines and the card
  spotlight.
- One easing curve is used everywhere: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Theme switch (`src/lib/themeTransition.ts`): a wave in the new theme's exact `--fam-bg` (`#03131b` / `#f5f4f0`) spreads from the toggle with an accent edge, sun/moon, sparks and three accent ripples; it carries twinkling stars on the way to dark and turning sun rays on the way to light (520 ms), the theme flips with colour transitions frozen (`html.theme-switching`), then a second wave uncovers it (680 ms).
- `MotionConfig reducedMotion="user"` and the `prefers-reduced-motion` rules
  switch all of this off for visitors who ask for less motion.

## Cards

All section cards use `SpotlightCard` (`src/components/ui/SpotlightCard.tsx`), adapted from the 21st.dev
[Spotlight Card](https://21st.dev/@jahed/components/spotlight-card). Layouts in Experience, Skills and
Education follow the 21st.dev [bento grid 01](https://21st.dev/@avanishverma4/components/bento-grid-01) idea of mixed spans.

- Surface `--fam-surface`, 1px `--fam-line` border, 14px radius, soft shadow.
- On hover, a vermilion light follows the pointer across the face (`.spot-card__light`) and lights the edge nearest to it (`.spot-card__ring`). The card lifts 4px and tilts at most 1.5 to 4 degrees (framer-motion springs). Tilt and lift are off under reduced motion.
- Supporting pieces: `.spot-numeral` (outlined serif index that warms on hover), `.spot-chip` (mono tag), `.spot-arrow` (turns 45 degrees and fills with accent on hover).
- Live visuals stay decorative (`aria-hidden`) and pause under reduced motion. They are: the Experience focus cards (modules, request flow, waveform), the Skills level meters (Advanced = 3, Proficient = 2), and the Education year track.

## Scroll connector

`src/components/ui/ScrollConnector.tsx` wraps Experience, Projects and Skills (see `App.tsx`, `CONNECTOR_STOPS`). It is a circuit trace in the left gutter, after 21st's Tracing Beam and Animated Beam:
- The unpowered trace is a dotted `line-strong` SVG path; scrolling "powers" it with a 2px accent stroke (dash length = path length at the head, spring-eased on the live distance between the wrapper top and 55% of the viewport). A short `accent-hi` pulse loops down the powered part while the wrapper is on screen.
- At each section the trace bends 45° between two lanes and meets a numbered chip (01/02/03); a branch then draws into the heading's index. The chip and branch tip turn accent, with one ripple, when the power reaches them. A vertical mono label (Experience / Projects / Tech Stack) sits under each chip. A terminal circle marks the end.
- The gutter width sets the level of detail: 14px (mobile) and 22px (md up to 1339px) get a plain trace with dots; 60px from 1340px and 104px from 1680px get chips, bends, branches and labels.
- Powered part: a soft 7px halo under the 2px line, three `accent-hi` data packets looping down it a third of a loop apart, and a three-step comet tail ending at the head. The head is a diamond with a ping; from 1680px a `%` readout (share of the trace powered) rides beside it. The chip of the section in view (`.is-current`) gets a turning dashed ring.
- A chip lighting for the first time throws a burst of ten sparks (framer-motion), a packet then loops along its branch into the heading, and the heading number it points to glows (`.sec-head__index.is-powered`, using the separate `scale` property so it does not fight the reveal animation). The moving head sheds small sparks (Web Animations API, pooled to 24).
- Decorative (`aria-hidden`). Reduced motion drops the spring, packets, sparks, ping, ring and ripples. The wrapper carries `data-connector`, which `lib/offscreenSections.ts` includes in its selector.

## Brand

- The AR monogram is drawn in SVG (`ARMark` in `ui/BrandMark.tsx`; the same drawing as a file is `public/ar-mark.svg`, used as the favicon and the splash glint's mask). The A is an open chevron in `--fam-text`; its right foot is the foot of the R's stem; the crossbar and the R are an accent gradient with a soft glow. Strokes draw themselves in, in writing order; hovering the brand writes the R again.
- In the navbar and footer it sits in `BrandTile` (after 21st "Stroke Interlock Logo"): an SVG hairline frame draws itself in and an accent stroke keeps circling it, faster and longer on hover beside "Ayush *Raj*" and a mono line that rotates "SDE · aNquest Media" / "Full-stack · MERN" / "Open to SDE roles" with a green dot. The footer and the Contact avatars use the same mark.
- On hover the name's letters roll up to fresh copies (`RollText`, after 21st "Hover Brand Logo") and the tile tilts in 3D.
- Only the navbar mark carries `data-brand-logo`: the splash logo flies to it.

## Contact

Set as a messenger (`src/components/Contact.tsx`):
- **Profile card:** an animated cover (two drifting accent colour fields under a dot grid, little chat bubbles floating up; runs only on screen), the AR logo in an avatar with a turning conic ring and an online dot, name and role, three quick facts (live IST time from `ui/LocalTime.tsx`, replies < 24 hours, Greater Noida), then channel tiles (Email and Phone with copy and a "Copied" bubble; GitHub, LinkedIn and Resume with arrows). Tiles spring in from the left, nudge right on hover and wiggle their icon.
- **Chat card:** `spot-card--beam` sends a light round the border.
  - The header has the avatar, "Online / typing…", four numbered step chips (`.ct-steps`: Name, Email, Topic, Message; the current one is accent with a pulse, finished ones turn into green checks; labels hide on phones) with a progress bar (`.cf-progress`), and a restart button once something is answered.
  - The thread opens with a conversation-start intro (`ThreadIntro`: avatar under a halo, name, role, Online / replies / IST chips); messages sit at the bottom, by the compose bar.
  - The bot greets once the card is in view, then asks for name, email, topic (quick-reply chips or own text) and message, showing a typing indicator before each line.
  - Problems come back as replies: an invalid email or a message under 10 characters is marked dashed red and answered with an error bubble; an empty reply shakes the compose bar and shows the hint under it.
  - A review bubble lists the message, with "Send message" / "Start over". Sending shows a loading bar, then "Message sent" with a drawn check.
  - Rows follow 21st's "Chat Card"/"Chat": each run of bubbles opens with a name + time line (and Ayush's AR face); bubbles in a run stack tightly. Your latest bubble shows "Delivered", then "Read" in accent once answered. Your bubbles are an accent gradient and a glint crosses each one as it lands.
  - Bubbles are solid (`--bubble`) so the last of each run can carry an iMessage-style curved tail (SVG mask). Your replies rise from the compose bar; Ayush's pop from his avatar. Good answers get a reaction badge (👋 name, 👍 topic, ❤️ message), and the receipt reads "Read hh:mm".
  - Quick replies live in the footer above the compose bar (after 21st's chef chat) and replace it when the next step is a choice; on phones they are one swipeable line.
  - The send button's paper plane flies out and a new one flies in on each reply; "Message sent" throws a ring of sparks.
  - The thread fades out under the header and compose bar; its scrollbar shows only on hover. On phones the thread is at least min(26rem, 64svh) tall.
  - The thread is an absolutely placed scroller, so new bubbles never resize the card. It has no `data-lenis-prevent` or overscroll lock: Lenis (`allowNestedScroll`) scrolls the thread while it can move, then the page.
  - Enter sends; Shift+Enter makes a new line.
- Sending goes through EmailJS (`src/lib/sendEmail.ts`, REST endpoint, no SDK). Keys come from `.env` (`VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY`; on Vercel, set them under Environment Variables). If sending fails or the keys are missing, the bot says so and offers Try again / Open email app (prefilled mailto) / Start over.

## Footer

- The bottom line is a sign-off, not a copyright line: "Thanks for visiting! I hope you enjoyed the tour, and I'd love to hear from you." with a hand that waves every few seconds (`.ft-thanks`).
