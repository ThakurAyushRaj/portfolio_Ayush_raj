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
