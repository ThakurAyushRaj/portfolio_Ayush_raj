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
Values are worked out in OKLCH. The night is plum: the sky just after sunset (hue
307), almost black on the page and clearly lighter on what lies on it (lightness 0.165
on the page, 0.235 on a panel, 0.29 on inputs, up to 0.37 on the largest grounds), so
that a card is seen as a card. It is lit from above along a slant (`--fam-sheen`), with a
brighter top edge. Large washes take `--fam-wash-rgb` (rose by day, a violet light
by night), never red. Text is a warm paper. Not blue, not grey, not red on black, not
green: a graphite, a wine black, a black with a breath of red and a pine green were each
sent back. On green, its opposite, the red looked dull and the page too dark to like; on
plum it glows. Day text keeps a sea-ink hue (232).

The signal is vermilion (hue 31) by day. By night it has more light in it, or it would
sink into the dark, and stands a little further from orange (hue 29), as plum pushes it
there. Text on red is paper in both.

| Token | Night (dark) | Day (light) | Use |
|---|---|---|---|
| `bg` | `#130a1b` | `#f5f4f0` | page |
| `surface` | `#23172e` | `#fcfcf9` | raised panels |
| `surface-2` | `#322440` | `#e3e9ec` | inputs, tags, footer |
| `text` | `#f3ede8` | `#0b1d26` | primary text, 16.6:1 / 15.7:1 |
| `muted` | `#b9b1be` | `#4c5a62` | secondary text, 9.3:1 / 6.5:1 |
| `line` | `#f8effe` @ 13% | `#ccd4d8` | hairlines, dividers |
| `accent` | `#d82a20` | `#bf2e1b` | the signal: one word per headline, CTAs, active state, 3.9:1 / 5.3:1 (paper on it: 4.7:1 / 5.6:1) |
| `accent-hi` | `#a21b16` | `#902011` | hover and pressed accent |
| `accent-text` | `#f35a50` | `#bf2e1b` | small accent text and icons (labels, numbers, links), 5.9:1 / 5.3:1; the same red with more light again by night |
| `tile` | `#3d2c4d` | `#152933` | project tiles (dark in both themes) |
| `danger` / `success` | `#f46959` / `#35a272` | `#a82514` / `#176e4a` | form states |

Rules:

- Red marks one thing at a time. Faint lines and glows are always the theme's own
  neutral, never red.
- By night a new dark colour is a token, or a plum between `#090410` and `#4b3361`
  (hue 307), never a red or a neutral black. The exceptions are two grounds of the
  focus sheet, petrol (`#16323d`) and indigo (`#2d2560`), so that its three areas
  differ by night as well. Large cards take the sheen (`html.dark :where(…)`
  after the tokens in index.css), small tiles stay flat.
- No gradient text and no colour glows.
- **No orange and no peach, by day or by night.** A pale tint of the vermilion turns
  into peach, so no ground, area or sky is mixed from it. A pale ground is mist
  (`#e4eaeb`), lavender (`#e5e1ef`) or an area's own colour; where something has to be
  a pale red it leans towards rose (hue 5 to 20): `--fam-blush-rgb`, which is what the
  washes and the ground of a chosen or pointed-at item use. Ambers stay with the logos and tools
  that own them.
- EMR is teal, HRMS violet and CRM crimson, wherever they appear: the loading screen,
  the hero, the plates and the list in Experience. All of it comes from
  `data/projectCovers.ts`.
- Other colours only where they mean something: a tool's own colour
  (`lib/toolTone.ts`), a project's cover (`data/projectCovers.ts`), the three
  areas of the focus sheet, and the months and the job's cover in Experience, where
  the three products' colours run together. Nowhere else as decoration.
- What lies on the page follows the theme: a card is light by day and dark by
  night.

## Type

- **Display**: Newsreader, light weight (400–450), tight tracking
  (−0.035em). The last word of each headline is set in italic in the signal
  colour.
- **Body**: IBM Plex Sans.
- **Labels, indices, meta**: JetBrains Mono, uppercase, tracked +0.18em.
- The files are the site's own (`src/fonts/`) and preloaded; no font server.
- Each section opens with `SectionHeader` (`src/components/ui/SectionHeader.tsx`):
  a narrow index column with `(01)` and a label, then a large serif title and
  the intro text, with a hairline that draws in underneath.

## Shape

Corners are sharp: `--radius` is 0.3rem, and Tailwind's `xl`, `2xl` and `3xl`
are reduced to 8, 10 and 14 px. Facts are set as ruled ledgers (see the hero),
not as cards.

## Buttons

Two kinds, and no third:

- **Creepy button** (`ui/CreepyButton.tsx`): the face tips up and a pair of eyes looks at the pointer. Only for the five large calls to action: See my projects and Download CV in the hero, Download CV on the folder in Experience, View All GitHub Repos, Send me a message. Never for Ask or Send, and never small.
- **Glass button** (`ui/GlassButton.tsx`): everything else, from the header's Ask Chiku and Search to the last filter chip. Solid at rest (`#e2e7ea` by day, `#291c36` by night); under the pointer, or when it is on, the glass clears to 62% with a 12px blur and a red tile tips out from behind it: 35 degrees for an icon alone, 3 with a word, 7 for the theme switch, 22 for the assistant's launcher. `does` says how its icon moves (out, down ...).
  - `ui/SendButton.tsx` is the one Send of both chats; while an answer comes it is a stop button. `ui/GlassIcon.tsx` is the same tile as decoration inside a larger target.
- **Window controls** are the exception (`ui/LockButton.tsx`, `ui/CloseButton.tsx`): close, new chat, larger and smaller, start over. See "Close button".

## Tooltips

One tooltip for the whole site (`ui/Tooltip.tsx`, styled by `.tip` in index.css) replaces the browser's title box. Any control with `data-tip="…"` gets it, and every such control keeps its own `aria-label`, so the tooltip is visual only. It is a small glass label in the theme's own surface: plum rgba(50,36,64,.95) with #e8e8e8 text by night, paper rgba(252,252,249,.94) with ink #0b1d26 by day, both with a 12px blur. The text is JetBrains Mono capitals at 0.64rem with 0.11em tracking, like the site's labels. A red hairline sits on the side away from the arrow, and the arrow points at the control's centre. It shows above the control, or below when there is no room (the navbar). It appears after 320ms on hover, at once when moving from one tipped control to the next, and on keyboard focus. It never appears on touch or in a field being typed in, and a click, a key press or scrolling hides it. Do not add a tooltip that repeats text already on screen.

## Motion

- Framer Motion handles the hero's entrance, the filter of the project grid and
  the role rotator.
- What comes up the page arrives with the scroll as its clock ("Arrivals" in
  index.css, below): the words of a heading, its hairline, a few small parts.
- One easing curve is used everywhere: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Theme change (`src/lib/themeTransition.ts`, `src/lib/skyArt.ts`, `src/lib/skyPlates.ts`): a sky, hills and a sea spread over the page; the theme flips behind it, and after about 3 s it has uncovered the page again. Chiku lands about a second later, over a page that can be used by then. While the sky is out the switch has no sun or moon of its own (`html.sky-over`). Never use the View Transitions API here: together with WebGL it crashed the tab.
  - The theme is CSS only. App's page parts are memoized (`Backdrop`, `PageContent`), so a switch re-renders the navbar alone; never read the theme while rendering a section, or framer-motion's layout components measure the page mid-switch.
  - **Chiku comes along and falls into the AI box** (`src/lib/chikuDrop.ts`). It hangs from the grips of a red and white parachute with both paws, all of it to be seen: head, belly, arms and feet, a fifth of the window's height. Its mood goes with the hour. In the evening it watches the sun go down, yawns, its antenna lights up as a small lamp, and it waves "Good night!". In the morning it comes down asleep with the lamp on, wakes with a start as the sun rises, puts the lamp out and waves "Good morning!". Then it lets go, is startled, turns a somersault with its feet running on air and drops in behind the upper edge of its box. The box gives way and jumps, little diamonds splash out, and Chiku looks out of it again. The box is the launcher; the question bar where the launcher has stepped aside; "Ask Chiku" while the phone menu is open; and the field one writes in while the chat is open.
  - Everything in it but Chiku is made of fine uneven dots, as the portrait and the figures are: a red sun that thins out below, the moon as it really looks, hills in the haze, waves, stars. A flat drawn scene (boat, lighthouse, clouds, a sun with rays) was sent back as looking like a cartoon. The small sun and moon of the switch turn into the large ones on their way out of it, and back.
  - Chiku in the shape of the sun and the moon was sent back too, and so were its dark glasses and its nightcap.
  - **Evening comes before the night, and morning before the day** (`HOURS`). To night: the sky, the hills and the water turn to rose, birds fly home, the sun lingers on the horizon, magenta dusk follows, then the moon comes up with the stars and a star falls. To day: the moon sets, first light comes up behind the hills, the sun rises out of the mist over the water, birds fly out, and it is day. Rose and lavender, never orange or peach.
  - Three skies lie one over the other and only fade in; the hills have a third picture for the low sun (`low` in `RANGES`). One curve (`glide`) turns the wheel, slowest at the horizon, and the light on the water follows it. The view shifts a little with the wheel, the near more than the far.
  - All of it moves on the compositor, one layer for each part. What makes it stand still all the same is drawing: the graphics card finishes what it was given before it shows the next picture. So it is never given much at once:
    - The page takes its new colours in small parts (`restyle` in `lib/offscreenSections.ts`), each once the one before is drawn: first what is on the screen, then the rest. Its colour transitions are ended at once.
    - The pictures and Chiku's parts are brought in two a frame. The sculpture and the cursor's fluid rest meanwhile (`setPageHeld`).
    - Nothing in `.sky` takes a colour from the theme, not even a border 0 wide (Tailwind gives every element one). A changed border colour has the whole layer drawn again, seen or not.
    - Slowed down as on a battery, the longest halt is 31 to 56 ms, against 102 to 172 before (about 60 pictures a second against 52 to 57).
  - The 16 pictures are drawn once for the window's size, by a worker, after the page has opened: about a second of work and 29 MB for a laptop. Pressed before they are ready, the sky comes over the page and the sun flies out at once, and the rest follows as soon as they are there. Without a worker it plays with the drawn sun and moon and no land.
- The switch (`ui/ThemeToggle.tsx`) is a small window on to that same scene: dotted sun and hills by day, the true moon and stars by night. Its pictures come from the scene's own code and lie on one sheet (`src/assets/switch.webp`, by `tools/switch-art.mjs`; run it again after a change to `lib/skyArt.ts`). It was a flat drawing with a boat and a lighthouse before; don't bring that back. It has depth: near layers move more than far ones under the pointer (`--px`, `--py`, `.tt__deep`). Pointed at, it shows the next hour: the sun sinks and the sky turns to evening, or the moon sets before first light, and a tiny Chiku comes down on its parachute. Once pressed it rests until the pointer comes again (`data-done`). Nothing in it moves by itself. Light is the default, and a visitor's choice is remembered.
- `MotionConfig reducedMotion="user"` and the `prefers-reduced-motion` rules
  switch all of this off for visitors who ask for less motion.

## Scrolling and frame budget

These rules keep scrolling, and everything that moves with it, smooth on any laptop, phone and refresh rate.

- **Scrolling is the browser's own** (`src/lib/smoothScroll.ts`): wheel, trackpad, keys and finger. It moves the page on a thread of its own, so the page glides at the screen's full rate however busy the site is or however slow the processor.
  - Never move the page from JavaScript. A library (Lenis) did that for a while, for a longer glide. Every bit of work on the page's thread then held the scroll up: 0.1 s on a good laptop, over half a second on a slow one. That was the jitter people saw.
  - Never listen for `wheel` or `touchmove` without `{ passive: true }`: the browser then waits for the page before it scrolls.
  - A dialog and the chat's thread scroll in the same way.
- **What follows the scroll is tied to it by the browser.** A `ScrollTimeline` (`pageScroll` in `src/lib/scrub.ts`) or a CSS scroll timeline moves it on the same thread as the page, so the two cannot shake against each other: the connector's ink and nib, the sculpture's rail, the scroll dial, the grid behind the hero.
  - Firefox and older Safari cannot do that yet. There the same things follow by hand (`scrub`): a paused browser animation that only translates, moved by its `currentTime`. Setting a style per frame makes Chrome build all of the page's layers again (4 to 8 ms here).
  - Give `el.animate()` two keyframes or more. With one, the movement starts from no transform at all, the corner of the screen.
- **Arrivals** (`data-arrives`, `data-arrive` in index.css). Nothing waits out of sight until a script has seen it: on a busy computer that was an empty gap. The block's own way into the window is the clock, and a browser that cannot do this shows everything in its place.
  - Each part that arrives is a layer that has to be painted first. So: few at a time, no fading for anything larger than a line, and nothing for the large sheets (Experience, Education, Contact). Those cost four or five pictures each.
- **One frame loop.** Everything per-frame runs on framer-motion's loop (`frame` / `cancelFrame`), not its own `requestAnimationFrame`. Style writes go in `frame.render`. While the page scrolls, read no boxes at all.
- **Pace** (`src/lib/pace.ts`). A computer that cannot keep up gets less behind the page, in two steps. The first drops the cursor's trail, some grains and the blurred glass. The second also draws the figure every second frame and ends the small loops. A computer without a graphics card starts at the second. It never goes up again during a visit.
  - It is measured in two places (`src/lib/rhythm.ts`): the figure's worker hears when the screen gets its pictures late, and the page's own thread is watched while the page scrolls. The second may be a little late, as nothing in sight waits for it.
  - On battery, Chrome and Edge show 30 pictures a second (Energy Saver). No site can change that.
- **Drawn in a worker.** The sculpture (`ui/sculpture`) and the cursor's fluid (`ui/fluid`) each draw their canvas in a worker of their own, or on the page where a browser cannot. The page only sends the sculpture's worker notes (where the page is, how large the window is), and the worker eases between them by itself. Its places on the screen are worked out in `ui/sculpture/stand.ts`.
- **Frame time.** Anything moved by hand by elapsed time takes it from `frameTime()` (`src/lib/frameTime.ts`): the frame's own start time, the one `requestAnimationFrame` passes. Never use framer-motion's `timestamp` / `delta` or `performance.now()` for this. They land 0 to 6 ms after the frame starts, so each step comes out a different size, which reads as jitter on a steady screen.
- **Scroll and size.** Read them from `src/lib/viewport.ts` (`viewport.scrollY / width / height`, `onViewportScroll`, `onViewportResize`), never from `window.scrollY`, `innerHeight` or `getBoundingClientRect` inside a per-frame loop.
- **Animate on the GPU.** A looping animation moves `transform` or `opacity` only.
  - In framer-motion, use a transform string (`transform: 'scale(1.6)'`), not `scale` / `x` / `rotate` / `left`. A transform string runs as a browser animation off the main thread; independent transform values run in JavaScript every frame.
  - Never animate `height`, `width`, `left`, `top` or an SVG `pathLength` in a loop. Examples: the creepy-eye blink is `scaleY`; the hero pulse line is a CSS `stroke-dashoffset` animation on a `pathLength="1"` path; the Experience pipeline dot rides a full-width rail moved with `translateX`.
- **Canvas.** The sculpture (`ui/BrassSculpture.tsx`) and the fluid cursor (`ui/SplashCursor.tsx`) draw about 60 times a second at most, at an even rhythm, through `src/lib/frameDivider.ts`.
  - Every frame on 60 to 119 Hz screens, every 2nd frame at 120 to 179 Hz, every 4th at 240 Hz.
  - Never skip frames by a time threshold: on 90, 100 or 165 Hz screens that gives an uneven 1-2-1-2 rhythm, which reads as judder.
  - The sculpture still moves every frame; only its particles are drawn less often.
  - Their resolution never changes with load, so they look the same on every machine.
- **Phones.** The address bar sliding away resizes the window mid-scroll. Anything costly that runs on `resize` (the sculpture's layout, section measuring) ignores height-only changes under 160 px on touch-only devices.
- **Off-screen loops.** `src/lib/offscreenAnimations.ts` pauses infinite animations more than a fifth of a screen above or below the viewport, or clipped out of sight (the hidden menu toggle's stars), and plays them again before they arrive; the loops of one element pause and play together. Where they are comes from an IntersectionObserver, never from reading boxes: a box read inside a `content-visibility: auto` section lays that whole section out on the spot.
  - A loop that must keep real time goes inside `[data-realtime]`, like the clock's second hand.
  - Never pause by opacity or visibility: things fading in would look frozen.
- **Tucking.** The AI launcher and the scroll dial tuck with an IntersectionObserver whose root margin is the control's own box (`src/lib/covering.ts`), not with rect reads on scroll.
- **Off-screen sections** (`src/lib/offscreenSections.ts`). Every section stands laid out and ready before anyone gets to it: the first two before the loading screen opens, the rest right after it, one at a time, and they stay ready. A new theme or another width lets those away from the screen stand back (`content-visibility: auto`) and makes them ready again, the nearest first. Their placeholder has the height of the content box: the browser adds padding and border on top, and counted twice they make the page change length mid-scroll.
- **Never `:has()` with `<html>` as its subject**, and no style that hangs on every element: each change then restyles the whole page.
- **Blur.** A `backdrop-filter` or `filter: blur()` is redone in every frame, as the canvases behind the page move. Laptop graphics have little to spare at the end of the page.
  - Never put one behind a solid or nearly solid surface. The glass buttons turn theirs on only while the glass is clear.
  - A large one goes on an empty `::before` sheet, not on the element with the content (the footer).
  - A moving blurred shape is a radial gradient with the blur's own fade (the Contact cover).
- **Hover lights up at once, also in the middle of a scroll.** A card that slides under a still pointer lights as it passes, through `useLit` (`src/lib/lit.ts`) and `[data-lit]`. So whatever lights up has to be cheap to draw while the page moves:
  - The card's light is a finished gradient on a layer that only moves (`.spot-card__light i`). Its ring is painted, so during a scroll it stays where it came on.
  - Ink fills (tool tiles, the footer wordmark) are layers that slide in, never a colour that tweens over a large area.
  - While the page flies (over 700 px a second) a clear sheet takes the pointer, so nothing lights up in passing (`src/lib/scrollShield.ts`). It is gone below 260 px a second: clicks and links must work while the page still glides to its stop.
  - Work that a section starts on arrival and that renders again (the chat's first lines, the light of a question bar) waits with `whenAtRest` or `useSeenAtRest`.
- **Loops cost something in every frame of a scroll.** The launcher has one (its light); the header's button has a glint that plays once per section instead of a loop. A loop on an element that starts out of sight belongs on a pseudo-element: `offscreenAnimations.ts` stops loops on elements it cannot see.
- **Masks.** A `mask` on a box with something moving inside, or the size of a card, is drawn in passes of its own in every frame. The chat thread has its fade only while it is long enough to scroll (`[data-scrolls]`), and the chat card's edge is painted as a background under a clear border.
- **The scroll dial** (`ui/ScrollDial.tsx`): its ring is two halves, each turning in a window of its own, with the head and the orbit on layers beside them. All of them are turned by the scroll itself. Only the number and the ticks are written by the page, ten times a second.
- **Per-frame style.** A custom property set on a container restyles everything inside it. Set it on the elements that use it (the card light, `data-lean`), or use a transform on the whole (the marquee's lean). `--lean-x` and `--lean-y` are registered with `inherits: false` for this.
- **One animation per property and element.** The browser takes an element with two animations on the same property off the compositor, even if one of them has finished and only holds its end (`fill`). Cancel the first; or split the move over `translate`, `scale`, `rotate` and `transform`, or over two boxes in one another.
  - A part that keeps turning inside an SVG lays out the page around it in every frame. Give it an `<svg>` of its own (the clock's second hand).

## Cards

Each section has its own kind of card, so no two look alike:

- **Experience** is a printed record: flat sheets under a heavy rule, no radius, no light (`.x-sheet`).
- **Projects**, the hero's facts and Contact are `SpotlightCard`s (`src/components/ui/SpotlightCard.tsx`), adapted from the 21st.dev [Spotlight Card](https://21st.dev/@jahed/components/spotlight-card).
- **What I Build With** is a keyboard.
- **Education** is paper: a certificate, and two smaller ones of the same family.
- **The CV** in Experience is a folder, and **the footer** has a visiting card (both below).

Large outlined numbers (`.spot-numeral`) stay on all of them. They glow red as soon as the pointer is on their card.

The spotlight card:

- Surface `--fam-surface`, 1px `--fam-line` border, 14px radius, soft shadow.
- On hover, a vermilion light follows the pointer across the face (`.spot-card__light`) and lights the edge nearest to it (`.spot-card__ring`). The card lifts 4px (CSS `translate`) and tilts at most 1.5 to 4 degrees (framer-motion springs). Tilt and lift are off under reduced motion.
- Supporting pieces: `.spot-numeral` and `.spot-chip` (mono tag).
- Live visuals stay decorative (`aria-hidden`) and pause under reduced motion. They are: the Experience drawings and month ruler, the level bars on the keyboard's screen (Advanced = 3, Proficient = 2), the Education year track, and the project scenes (below).
- Project cards open their details from anywhere on the card: the title's button covers it (`.pc-open::after`), and the links in the last row sit above that. More Info and the corner arrow open them too (`.pc-arrow`, a real button that steps right on hover, dips when pressed and tips its tile for a keyboard too).
- The project dialog (`ProjectDetailModal` in `Projects.tsx`) comes and goes by `lib/cardFlight.ts`: the card is a pair of doors. The connector's pen draws a red line down its middle (0.2 s), the card opens along it in 3D, both halves swinging out towards the reader, and the paper behind them grows to the size of the dialog while the row and the sections rise on it. About a second in all, and it can be read from the first half. Closing is the same film backwards, nearly twice as fast: the doors swing shut, the pen takes its line back, and the red runs out along the card's edge. A plain morph from card to dialog was there before and was too little to notice. After 21st [Foldable](https://21st.dev/@ncdai/components/chanhdai-foldable), [3D Flip Card](https://21st.dev/@ayushmxxn/components/3d-flip-card) and [Morphing Dialog](https://21st.dev/@ibelick/components/morphing-dialog).
- It is one timeline of browser animations, on transforms and opacity only, so it keeps its 60 frames while React and the page are busy. The halves are still copies of the card, made before the dialog is rendered (`berthOf`), laid onto whole pixels and faded in over it, so nothing jumps; it sets off once that is painted. Esc in the middle turns it round where it is, and a page scrolled meanwhile is followed. Reduced motion: a plain fade.
- One slim row (56px) is all that stays in place: the number out of twelve, "Ask Chiku", the links, close. Title, facts and everything else scroll, so nine tenths of the dialog are the project (the old header and footer left it half of a low screen). It is up to 72rem wide and as high as the screen allows. Once the large title has scrolled away the row names the project (`data-past`), and its lower edge is the page's connector laid on its side (`ui/ReadLine.tsx`): a ruler, the ink written along it by the nib as one reads, and a diamond for each part further down that fills when the line gets there. Going back, the nib turns round. After 21st [Sticky Header](https://21st.dev/@ddoemonn/components/sticky-header).
- Its body is read from top to bottom, and each thing is said only once: the head (number, title, "My part", then the badges from edge to edge), "How it works" (the scene and its steps), three short texts side by side (what it is, the problem, how it is built), "Part by part", and "Built with" (four facts and the technology). Chapters have a name in the serif (`.pm-chapter`) and a hairline, not a box each. The earlier version told the parts three times in small boxes and read as clutter. In one column everything keeps this order. Under 960px the links are icons.
- Under 640px it is a bottom sheet (94dvh, rounded top, grab handle) that comes out of the same doors; dragging the row down far or fast closes it, a short pull springs back, and the body still scrolls by touch. Under 480px "Ask Chiku" becomes its icon when the title comes into the row.
- The page behind is held by `holdPage` (`lib/smoothScroll.ts`), not by `overflow: hidden`: that takes the scrollbar away, and the whole page is laid out again while the dialog opens. For the same reason no rule under `html.has-project-dialog` may end in `*`. Arrow keys, Page Up/Down, Space, Home and End scroll the dialog wherever its focus is.
- It is a real dialog: focus starts on the close button, Tab stays inside, Esc closes, and focus returns to the control that opened it.
- The arrow keys and the two buttons at its end move to the previous or next project in the filtered list. It then closes into that project's card, which is scrolled into view first if it is off the screen.

- A project without a public repository has no GitHub button: it would only lead to the profile. The six from aNquest Media say "Private company code" beside "Production" instead (`.code-private`).
- "Copy link" in the row copies the project's own address; on phones it opens the system's share sheet. See "Links and previews".

### The CV's folder

`ui/ResumeCard.tsx`, "The CV in its folder" in index.css. A red board with a tab that has the file's name, the page, and a pocket in white or black stock with my photo on it.

- The page is the real PDF with bars for its lines: where each line, name in bold and link stands, in millimetres. Last measured for the CV of 28 December 2026 ("Feb 2026 – Present"). When the CV changes much, change the numbers in `ResumeCard.tsx`, and the place of the marker (`.cvf__mark`).
- Open (hover, keyboard focus, or on screen where there is no hover) it turns to the visitor, the pocket tips forward, the page comes up and a marker goes over "Professional experience". Taken, the page flies off to where browsers show downloads and the next one comes up.
- The photo is the hero's dust (`ui/DotPhoto.tsx`), in the figure's own colours by day and by night, on paper cut out along his outline. When the folder is first seen, the dots come off the rings round the disc and settle, the face first; then they stand still and only make way for the pointer. It is a little taller than the pocket, so the head stands out over its edge, in front of a red disc with fine rings.
- After 21st [Frosted Folder Lookbook](https://21st.dev/@kedhareswer/components/frosted-folder-lookbook) and [Memo Folder](https://21st.dev/@emiralbayrak038/components/memo-folder).

### The visiting card

`ui/VisitingCard.tsx`, "The visiting card" in index.css. Made like a banknote: one thick board, white by day and plum by night, engraved with fine lines that shine like foil under the light.

- Its corners are cut inwards (`BITE` in the component, `--bite` in the CSS: keep them the same), and a frame with a chain in it follows them.
- Its edge is painted red. A strip of it shows below, and more on the side that leans up (`lib/useLean.ts`). There are no loose sheets under it.
- "Save my card" saves the picture for the theme on screen (`public/ayush-raj-card.png`, `-dark.png`). Both pictures and `contact-qr.svg` have to be made again when a contact detail changes.
- After 21st [Membership Card](https://21st.dev/@vora-aryan/components/prestige-membership-card), [Grain Light Card](https://21st.dev/@fransederr/components/grain-light-card), [Engraved Ticket](https://21st.dev/@kedhareswer/components/engraved-ticket) and [Admit One Ticket](https://21st.dev/@larsen66/components/admit-one-ticket).

## Project scenes

Every project acts out how it works (`ui/ProjectScene.tsx`, "Project scenes" in index.css). Its steps are the `flow` in `src/data/projects.ts`: one for each thing the project can do, so that the drawing shows all of its `areas` (four to nine steps). They are written only from facts in the CV, from Ayush, or from the project's own code (Blog and ERP are described from their repositories). A step that changes in the data changes in its scene too.

Every project also says how much of it is my work: `share`, a few words in the serif that name the part ("UI, APIs and AI calling", never a percentage), and `contribution`, what exactly. Both stand under "My part" on the card and in the dialog. The chat's `api/_lib/knowledge.ts` repeats these facts: change them there as well.

Every project also has `areas`, its parts (three to nine): a name, an icon, `what` it does for someone who has never seen it, and sometimes a few short `points` that `what` leaves out. The dialog names them once and explains them once (`ui/ProjectAreas.tsx`, "Project areas" in index.css). At the top, under the title and "My part", they are badges in one block from edge to edge: what is in this project, at a glance. Further down, "Part by part", each is explained, all of it in the open: nobody has to click to find out. A badge leads to its explanation and lights it up for a moment. Each part is a row: its name, what it does, and the details beside it, so the eye can run down the names; on tablets the details stand under the text, on phones all of it is one column. After 21st [Feature Section](https://21st.dev/@ravikatiyar162/components/feature-section). `features` is only for the card.

The chat knows the same steps word for word and the same parts with longer wording (`api/_lib/knowledge.ts`; the tests compare them), a list of where each skill was used, and the technical words in plain ones. Its rules (`api/chat.ts`) say how to explain a whole project, one part, or a quick fact. After an answer about a project it offers questions about that project's parts.

The dialog itself is opaque, and the scrim behind it is a dense plain colour without a blur: a blur is worked out again for the whole screen in every frame the dialog scrolls.

**How it scrolls.** The browser's own way, like the page. While it is open the dust figure and the trail behind the pointer are not drawn (`onPageHeld` in `lib/viewport.ts`), and the scene inside changes step only once the scroll is over (`noteMotion`). `.pm-body` has one plain background colour. Never give it a picture that scrolls along (`background-attachment: local`): the whole dialog was then painted again in every frame, 22 ms instead of 6.

- **On a card** the scene sits at the top, without a grid behind it, with "2/6 They talk in real time" and a small bar per step under it. **In the dialog** it is larger, and its steps stand beside it in one list as high as the scene, each a button; picking one holds the scene there, and the button in the chapter's line plays or pauses it. Up to six steps say what they do in the list; more are only named, and what the current one does stands under the scene. After 21st [Video Synced Steps](https://21st.dev/@goosen-x/components/gooseui-video-synced-steps). It has the same speed in both places, a step every 2 s: slower in the dialog was tried and sent back. Two variables set the pace, `--sc-ms` for a step and `--sc-rate` for what moves inside it, so every delay inside a scene is multiplied by `--sc-rate` (`lag()` in `ui/scenes/place.ts` does). The scenes show sample data, and the dialog says so.
- **One red thing.** A part belongs to a step: `data-s="now"` is vermilion, `"past"` goes back to ink, and a part whose step has not come is muted or absent.
- **Something to read.** Each scene tells one case with sample data that can be read: a patient's name, the medicine and its stock before and after, a lead's budget, what was said in the call. No grey bars in place of text and no panel that stays empty; what comes later leaves its place marked. The parts all scenes share (`Tile`, `Head`, `Two`, `Turns`, `Wire`, `Tick`) are in `ui/scenes/parts.tsx`, the scenes in `scenes/emr.tsx`, `scenes/hrms.tsx`, `scenes/products.tsx` (the rest of the work at aNquest Media) and `scenes/apps.tsx`. EMR and HRMS have too many parts for one picture: theirs is the product's own window with its menu, and each step opens another page (`Page`; only the page on show is in the document).
- **Drawing.** A stage is 260 × 176 units and its font size follows its box (`cqw`), so 1em is always 10 units and nothing is laid out again for another size. Size every part in em or percent. Lines are one SVG for each scene, drawn with `stroke-dashoffset`; a light runs along the line of the current step.
- **The clock** is the bar that fills under the current step, a CSS animation: its end moves to the next step (`src/lib/useFlow.ts`). Pausing that one animation pauses the scene. It is paused while less than half the scene is on screen and while the dialog is open, because nobody sees it there and the dialog needs the time to scroll. A scene starts, stops and changes step only once the page is at rest (`useSeenAtRest` and `whenAtRest`), never in the middle of a scroll.
- **Light while scrolling.** A dozen scenes hold a thousand elements, and every element with its own opacity, transform or clip is sorted into layers again in each frame of a scroll. So a part whose step has not come is `visibility: hidden` (not only `opacity: 0`), icons do not clip, text is muted by colour instead of opacity, and a card gives up its transform once it has landed.
- **Reduced motion:** a card stands still at the step that shows most (`COVER` in `ui/ProjectScene.tsx`); in the dialog the steps are still there to pick.
- **Grid.** Two cards to a row. A `featured` project that starts a row takes all of it, and so does a last card that would be alone, so no filter leaves half a row empty. Wide cards put the scene beside the text from 1024px, in turn on the left and on the right.
- **Filters** always show their label and count here. The cards that stay glide to their new places (one `element.animate` each).
  - Never use framer-motion's `layout` inside `AnimatePresence` in this grid. It still reports on cards that have left, which puts the old list back.
  - Never use framer-motion's `whileInView`: it hides things until the page's thread gets round to them. On something a filter can remove it did worse, and stopped every animation on the page.

## Close button

`ui/CloseButton.tsx`, used by the project dialog and the assistant panel (after 21st "Animated Icon Buttons" from skiper-ui). It sits on `ui/LockButton.tsx` ("Lock button" in index.css), the icon tile it shares with the assistant's other header actions so they always match. At rest a quiet tile (`--fam-surface-2`, strong hairline) with a clear X in the text colour; its two strokes draw themselves in when it appears. Hovered or keyboard-focused, the logo's viewfinder brackets spring in around it (the visible focus indicator), it tints red, and the X draws through once in its own direction; pressed, it fills red with a white X and dips. The dialog's carries an Esc key inside it, shown only with a keyboard and a fine pointer. Hover effects apply only where hovering exists; reduced motion keeps the colours and drops the movement.

## Experience

- There is one job on the page: Software Development Engineer at aNquest Media, since February 2026. No other role is named anywhere, the AI's facts (`api/_lib/knowledge.ts`) included.
- **What I work on** (`FocusSheet`): one drawing for three areas, made of three plates. Each plate is solid in its product's colour, with white on it, and keeps that colour in all three arrangements. In one shared colour they could not be told apart. The three grounds differ too: mist, pale aqua and lavender by day, plum, deep petrol and indigo by night. They take turns for as long as the sheet is on screen; a click only says which one is next. Beside CRM, EMR and HRMS a small reel turns through what each one handles.
- **Month ruler** (`TenureRuler`): the scroll draws a path, climbing at first and then level, while the months count up. Under it each month has a strip of colour, from teal over violet to crimson, the colours of the three products; which colour a month gets says nothing about what was done in it. Then a light runs along the path again and again: each strip flashes and its diamond turns as it comes by, and "Now" beats when it is there. It is drawn from the dates in the data, so it grows by itself.
- **The job** (`JobSheet`): its facts on a lavender cover (plum by night), where three ribbons in the products' colours flow behind the words, on the right on a laptop and at the top on a phone; then six kinds of work in a grid, each drawn in the colour of its project; each links to its project's card (`src/lib/projectLink.ts`).

## What I Build With

- `Skills.tsx`, data in `src/data/skills.ts`, marks in `src/data/toolMarks.ts` (Simple Icons, CC0; a tool without one gets a line icon).
- A keyboard: six keys with the names of the groups, 33 tools, and a space bar on which Chiku lives (`src/components/KeyboardChiku.tsx`). It is the one who types: for each tool of the tour it throws a light in the tool's colour, and the key goes down where that lands. It looks at the key somebody points at, has a word to say about it, and explains the tool in a bubble over the keys. A key's way in (`kb-rise`) ends before the key is fully on the screen, so no row ever hangs. Its rows are 8, 16 or 48 columns wide, depending on the room, and have to stay full when tools are added.
- Its screen shows the tool pointed at, its level (three bars for Advanced, two for Proficient) and the projects it went into. Left alone, it goes through the tools used most.
- A key lights in the tool's own colour, and only while the page is at rest.

## Header navigation

- `ui/SectionNav.tsx`: the logo's viewfinder brackets hold the section being read, which is set in the serif italic, and go on to the next one.
- Which section that is comes from one place for the header, the scroll dial and the assistant: `src/lib/activeSection.ts`. It is the section that crosses a line 38% down the screen, watched by an observer on a thin band. Never go by how much of a section shows: a tall one never shows enough of itself.
- A click names its section at once and holds it until the page has arrived, or until the visitor scrolls somewhere else.
- Search has its word from 1280px and is a square below that. Ask Chiku is a square only from 1024 to 1179px, where the header is fullest. Under 640px both are in the phone menu instead.

## Navbar search

Search opens the command palette (also Ctrl K / ⌘K). It is a glass button like its neighbours, with the shortcut in a key chip, and its width never changes on hover, so the header stays still. One keyboard stop, labelled "Search the portfolio", with `aria-keyshortcuts`.

## Scroll connector

- `ui/ScrollConnector.tsx` wraps Experience to Contact (after Aceternity's "Timeline" / "Tracing Beam" on 21st) and is graduated like a ruler. It bends off to every card marked `data-stop` as the nib at its end passes it, and closes round the last marker. A faint track runs down the left gutter; scrolling fills it with an accent gradient ending in a glowing, pinging tip at 55% of the viewport. The scroll moves it by itself (see "Scrolling and frame budget").
- Each section has a ring marker level with its heading number (numbered on wide gutters, a dot on narrow ones). It lights and pulses once when the beam reaches it; the current one is filled. Wide gutters write the section name down beside it. Reached heading numbers glow (`.sec-head__index.is-powered`). A diamond ends the track.

## Brand

- The AR monogram (`ARMark` in `ui/BrandMark.tsx`; as a file `public/ar-mark.svg`, the favicon and the splash glint's mask) is the wordmark's initials in Newsreader: an upright A in `--fam-text` and an italic R in an accent gradient tucked into it, with an accent full stop. The letters write themselves as outlines and then fill; the stop pops in last. Hovering the brand writes them again.
- In the navbar and footer it sits in `BrandTile` (after 21st "Stroke Interlock Logo"): an SVG hairline frame draws itself in, then four accent corner brackets close in on the mark like a viewfinder and open outward on hover. It sits beside "Ayush *Raj*" and a mono line that rotates "SDE · aNquest Media" / "Full-stack · MERN" / "Open to SDE roles" with a green dot. The footer and the Contact avatars use the same mark.
- On hover the name's letters roll up to fresh copies (`RollText`, after 21st "Hover Brand Logo") and the tile tilts in 3D.
- Wherever the logo stands (header, loader, footer, visiting card, chats) it is `BrandTile`, with the same hover.

## Contact

Set as a messenger (`src/components/Contact.tsx`):
- **Profile card:** an animated cover (two drifting accent colour fields under a dot grid, little chat bubbles floating up; runs only on screen), the AR logo in an avatar with a turning conic ring and an online dot, name and role, three quick facts in one strip split by hairlines, with the tiles' line, surface and radius (live IST time from `ui/LocalTime.tsx` beside `ClockGlyph`, a small clock face set to IST with a red second hand sweeping; replies < 24 hours; Greater Noida). Each fact has a mono label with a muted icon over a larger value with a muted unit; under the pointer it tints red, its icon turns red and the logo's viewfinder brackets close on its corners. The profile column is a size container: under 360px of content (phones, and the side-by-side card at 1024px) the facts stack as rows, label left and value right. Then channel tiles (Email and Phone with copy and a "Copied" bubble; GitHub, LinkedIn and Resume with arrows). Tiles spring in from the left, nudge right on hover and wiggle their icon.
  - The header has the avatar, "Online / typing…", four numbered step chips (`.ct-steps`: Name, Email, Topic, Message; the current one is accent with a pulse, finished ones turn into green checks; labels hide on phones) with a progress bar (`.cf-progress`), and a restart button once something is answered.
  - A postcard over the thread writes itself while the chat goes on (`Postcard`): every answer lands on its line, and once the message is sent a postmark is pressed on (`Postmark`): a dial with the place, date and time, then waves that run off to the left. It may touch the stamp's margin, never the logo in it. It is decorative; the chat says all of it in words.
  - Between the heading and the cards a question bar offers a quick answer from Chiku.
  - The bot greets once the card is in view, then asks for name, email, topic (quick-reply chips or own text) and message, showing a typing indicator before each line.
  - Problems come back as replies: an invalid email or a message under 10 characters is marked dashed red and answered with an error bubble; an empty reply shakes the compose bar and shows the hint under it.
  - A review bubble lists the message, with "Send message" / "Start over". Sending shows a loading bar, then "Message sent" with a drawn check.
  - Rows follow 21st's "Chat Card"/"Chat": each run of bubbles opens with a name + time line (and Ayush's AR face); bubbles in a run stack tightly. Your latest bubble shows "Delivered", then "Read" in accent once answered. Your bubbles are an accent gradient and a glint crosses each one as it lands.
  - Bubbles are solid (`--bubble`) so the last of each run can carry an iMessage-style curved tail (SVG mask). Your replies rise from the compose bar; Ayush's pop from his avatar. Good answers get a reaction badge (👋 name, 👍 topic, ❤️ message), and the receipt reads "Read hh:mm".
  - Quick replies live in the footer above the compose bar (after 21st's chef chat) and replace it when the next step is a choice; on phones they are one swipeable line.
  - The send button's paper plane flies out and a new one flies in on each reply; "Message sent" throws a ring of sparks.
  - The thread fades out under the header and compose bar; its scrollbar shows only on hover. On phones the thread is at least min(26rem, 64svh) tall.
  - The thread is an absolutely placed scroller, so new bubbles never resize the card. It has no overscroll lock: the thread scrolls while it can move, then the page.
  - Enter sends; Shift+Enter makes a new line.
- Sending goes through EmailJS (`src/lib/sendEmail.ts`, REST endpoint, no SDK). Keys come from `.env` (`VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY`; on Vercel, set them under Environment Variables). If sending fails or the keys are missing, the bot says so and offers Try again / Open email app (prefilled mailto) / Start over.
- **Chat card:** a still accent edge fades from the top-left corner, and the logo's viewfinder brackets sit on its four corners, opening a little on hover. The thread scrolls first under the wheel, then hands over to the page.

## Footer

- "Take *my card*": the visiting card beside two buttons, a message or the assistant, and the address. Under it one line with the page's sections and where to find me.
- The wordmark is outlined, "Ayush" in ink and "Raj" in red. Under the pointer both fill, letter by letter from the foot.

- The bottom line is a sign-off, not a copyright line: "Thanks for visiting! I hope you enjoyed the tour, and I'd love to hear from you.", after a short accent rule that breathes (`.ft-thanks`). No emoji.

## Education

- The degree is a certificate with a seal. Its six courses are drawn like the subjects of the two small ones: number, moving drawing, name. Its years are a track (`YearTrack` in `Education.tsx`) that fills up to "Graduated" once in view.
- Class XII and Class X are two small certificates, always two separate cards. Each has its class on the seal, and a strip of squared paper on which the subjects are drawn with a pen (`ui/SubjectArt.tsx`, which has the degree's drawings too). They move with `transform` and `opacity` only, and stand still off screen.
- The seals after 21st [Rubber stamp](https://21st.dev/@xevrion/components/xevrion-rubber-stamp).

## Portrait (splash and hero)

- The portrait is dust made from his photo (`ui/portraitPoints.ts`, by `tools/portrait-points.py`): on the dark theme the grains sit where the light is, on the light theme where the shadows are. It is the hero's figure and turns into those of the other sections as the page scrolls (`ui/BrassSculpture.tsx`).
- **The same dust everywhere.** The loading screen's portrait and the photo on the CV's folder are the figure's own grains, at the same places and in the same colours: ink with a little red by day, light grey with a little red by night. Nothing in them is blue, not even the shirt, and evenly set dots (a halftone) were sent back. On the loading screen the figure draws them itself; the folder has the smaller set in a short form (`ui/portraitPrint.ts`, `ui/portraitPrintNight.ts`, by `tools/portrait-print.py` and then `tools/portrait-print.mjs`; read by `lib/photoPrint.ts`). In both, his outline lies behind them in the colour of the page or the folder, so that the red disc does not shine through him.
- The figure ripples once when it has formed after a load, on a theme change and on a click, and at no other time. No sun, disc or ticks behind it in the hero: leave this part as it is.
- The hero shows no time, no "click to ripple" and no number of points.
- **The hero's text** has room to breathe: one paragraph in a large size (what he does and where, how far he takes a feature, his degree, what he is open to), then the three products (`SHARES` in `Hero.tsx`: the name in the serif, the product's mark, and which part is his work, in words and never as a percentage), then one row of the tools' marks without words (`STACK`). No icons inside running text: that looked too full. Two bare sentences were too empty, and a list of seven small lines too crowded.
- The three facts play at the same time, not in turns. Products stand in the order EMR, HRMS, CRM, and then "+9 more": there are 12 projects.

## Loading screen

- **What is alive on it** is in `src/lib/loaderMotion.ts`, all with framer-motion's small `animate` (`animateMini`): it hands a whole movement, springs too, to the compositor at once. Never use the large `animate`, `useSpring` or a motion component there for what must not stop: they need the page's thread, which is busy building the page.
  - Each letter rises and leans as the nib passes under it. That is worked out from the ink itself (`lettersOn`), so the two never part, however slow the load is.
  - Behind everything stands the barrel of the lens (`.boot__barrel`, in `index.html`, so that it is there from the first picture): one ring with the openings 22 to 1.4 engraved on it, which turn past a red diamond, and round it a milled grip that turns more slowly. The edges stand still: thin lines that turn look like a flicker. It is faint, and the letters in outline are filled with the paper, so that it never shows through the name. It opens over the edges of the screen together with the paper.
  - **The ring is always whole.** Its size comes from the room round the lens (`--room`), at every shape of screen; it comes in from the lens outwards, and the ripples end at its edge. A larger grip that ran off the top and the bottom made the whole screen look cut off.
  - The nib loses drops of ink, and the ink splashes under Chiku's feet when it lands. Few of them: each is a layer of its own.
  - Below the name runs the connector's ruler, from the gauge to the corner. Its ink is what has loaded; its three diamonds turn as fonts, page and portrait really come in.
  - Chiku hops along it and says what is going on (`LINES` in `SplashScreen.tsx`): a greeting by the hour with its name, or "Welcome back!" to whoever has been here before, what is still loading, and "Say cheese!" before the shutter clicks. There is no other status text. Above the ruler the bubble would cover the tiles on a phone, so there it hangs below. It looks at the pointer, turns a somersault at the end, and once the page is open jumps into the assistant's button in that corner (`jumpHome`). On phones that button has stepped aside for the hero's own, so the bear hops down over the edge of the screen.
  - The picture has depth: tiles, photo, lens and name give way to a mouse, the nearer the more (`startDepth`). Before anything is measured for the opening they are put level. It is the one thing that runs frame by frame on the page's thread: as animations that set out anew with each move of the mouse, the layers jumped back by up to 20px whenever the thread was busy.
  - When the shutter clicks, a flash goes off from the lens. His photo lies over it and keeps its colours while all else pales for a moment; by night it is a warm light close round him, as a wide one turned the green brown. A spark at Chiku's antenna sets it off. The tiles are pushed away and swing back, the name jumps outwards, sparks and diamonds fly out, and the day's date is printed in the corner of the photo, as old cameras did. It goes as the page opens.
- **On a tall screen** the tiles stand by the photo (a share of its height) or below the name (rem), never in em of the name: on tablets five of them were once off the screen. The photo never takes more of its canvas than `INTRO_MOST`, or his hair is cut.
- Its first picture is in `index.html` (`#boot`), on screen before any script: the name in outline round a lens. `SplashScreen.tsx` brings it to life. As the fonts, the page and the portrait load, a nib fills the name with ink, the blades open, loose red dots circle the lens, take the figure's own colours on the way in and settle into his portrait, the face first, and the tools and products come out of the lens one after another. On the way to the hero the photo's dots become the hero's dust.
- **Nothing on it is thrown away** (`lib/opening.ts`). Once everything is in, the shutter clicks and the lens opens over the page. The name goes to the headline, the brackets to the portrait's frame, each tile to its place in the first section's list, the light becomes the sun or moon of the theme switch, the nib writes the line about his role, and the ruler's three pieces of ink become the upper edges of the three facts.
- **It must never jerk.** The ink has two runs, one while it waits and one home. The second starts at the very moment, place and speed that the first has reached (`flow` in `SplashScreen.tsx`, with `startTime`), and gathers speed from there. Never read the place from an animation: on a busy thread that answer is old, and everything steps back.
- **It must never stand still.** `App.tsx` holds only the loader and the figure; the page (`Page.tsx`) is loaded at once but built after the figure's first drawing. Building it blocks the page's thread, so nothing on the loader may depend on that thread: ink, number and lens are animations of the compositor, the dots run in the worker by its own clock. The number is a strip of 00 to 100 that is moved, not text that is written.
- **The lens turns evenly and by itself**: the dial once in 24 s, the blades and the red ticks the other way in 30 s. Never tie a turn to the load. The dial once followed it, and as a load races off, waits and then runs home, the dial did 64 degrees a second, then 17, then 140, which looked stuck; the ticks swung to and fro. Only the opening of the blades follows the load.
- **Judge it on a first visit too.** With an empty cache the browser first builds a graphics program for each new kind of drawing, and the whole screen waits for it, up to 0.8 s at a time. No single part of the loader is to blame, so keep the kinds of drawing few (gradients, blurs, rounded clips) rather than taking a part away.
- To have a new part of the first screen come out of the lens, give it `data-part`, or its parent `data-parts`; `data-part="late"` only fades in at the end.
- It is all measured during the shutter's click and then set off at once, on the compositor. The page cannot be scrolled before it opens. A reload further down fades straight to that place, and reduced motion only fades.

## Links and previews

- **Every project has an address**, `/projects/hrms`: the page with that project's dialog open. Opening a card puts it in the address bar, so Back closes the dialog and Forward opens it again; moving on to another project changes it in place (`Projects.tsx`, `lib/projectLink.ts`). The card's title is a real link and can be copied or opened in a new tab.
- **A visit by such a link** has the same loading screen. The page then stands at that project's card, and once the portrait's dust has gone behind the page (`figure-landed` in `lib/appSignals.ts`) the card's doors open. Closed, the visitor is on the normal page.
- **`tools/pages.ts`** writes, with every build, the head of the page and a file for each project: title, description, canonical address, preview tags, structured data (schema.org), and the text for readers without JavaScript. Also `sitemap.xml`, `robots.txt`, and `404.html`, which is the site itself. All of it comes from `src/data/site.ts` and `src/data/projects.ts`; a new domain is one line in `site.ts`.
- **The preview pictures** (`public/og/*.jpg`, 1200 x 630, the day theme) are photographs of the site by `tools/share-cards.mjs`: the last moment of the loading screen with his job under it, and for each project its number, name, part and drawing at its `COVER` step, with a diamond for every project on the connector's line and the current one filled. Run it again after a project's name, text or drawing has changed.

## Small screens

- Checked from 320px up. Under 640px the scroll dial shrinks and fades out about 1.4 s after scrolling stops, so it never covers a card while you read. Under 360px the navbar brand tightens so the theme switch and menu fit. Skill names wrap on phones instead of pushing the level off the card, and the Contact facts stack as rows when the profile card is narrow. The footer's "Back to top" button never wraps onto two lines.
- **The header fits at every width.** It is fullest at 640 to 720px and at 1024 to 1340px, a laptop at 150% among them. There Ask Chiku is a square or the links stand closer together. After a change to it, look at 640, 1024, 1180, 1280 and 1366px.
- **The figure behind text** is fainter where it has no column of its own: on phones and tablets, and half as much up to 1180px (`behind`).
- **A phone on its side** gets the chat over the whole screen, like an upright one (`NARROW` in `AssistantBot.tsx`), and the menu and the search end above the lower edge.
- Under 360px the stack keys in the hero stand without the name beside them. On touch, a hint says "Tap", not "Point at".

## Chiku, the portfolio assistant

- **Its name is Chiku**, a pet name as one has at home: it was to be as sweet as its face. The name is `ASSISTANT` in `src/data/site.ts`; `api/chat.ts` and `api/_lib/knowledge.ts` have it too, and a test compares them. Wherever the name stands for the first time (the header, a question bar, the panel's title), "AI" stands beside it (`ui/AiTag.tsx`): a name alone would leave open who is answering. It says so itself when asked (`api/chat.ts`).
- **Its face** is a small bear in a red hood with an antenna (`ui/AiFace.tsx`, "The assistant's face" in index.css): big eyes, red cheeks, and round ears that keep its shape readable at 20px. It is there to be played with. Under the pointer its button makes it hop, wiggle its ears and blink. The larger ones (launcher, panel) look at the pointer and at what is being typed, blink by themselves, and fall asleep after half a minute without anyone. In the panel (`AiPet`) it can be touched: it laughs, winks or is surprised, hearts come out of it, and it says a word. While it thinks it looks about and its antenna lights up; while an answer is written its mouth moves; it laughs when a message has been sent. None of it moves in a scroll or under reduced motion. The small ones have no part with an opacity or a transform of its own at rest, because there is one on every card. `AiTile` is the same face in a tile. A drop of ink and a robot with a visor were there before and were not sweet enough. After 21st [Kiki Ghost](https://21st.dev/@abdulahaddayatar10/components/kiki-ghost), [AI Agent Mascot States](https://21st.dev/@carolinaraulino/components/ai-agent-mascot) and [Pet Cursor](https://21st.dev/@anasaran05/components/pet-cursor).

- **Ways in** (`src/lib/assistant.ts`, `ui/AskBar.tsx`): the launcher, "Ask Chiku" in the header, a question bar in the hero and in Contact, a question under the headings of Experience, Projects and Education, the keyboard's space bar, a button on every project card and in its details, the search palette, the phone menu and the footer. All of them call `askAssistant()`; a question is asked straight away.
  - The question bar writes examples into itself and has a light running round its edge. Sent empty, it asks the example it shows. After 21st [AI Assistant Interface](https://21st.dev/@rafa-porto/components/ai-assistant-interface) and [Suggestions](https://21st.dev/@serafimcloud/components/suggestions).

- **Launcher:**
  - A floating pill in the bottom-right corner, with a quiet shadow and a faint accent halo: Chiku's face in the middle of a small tile of its own, as far from the left edge as from the upper and lower one, a label that follows the section being read ("Ask about his work", "Ask about his stack", …) with an "Chiku, the AI" mono line and green dot, and four little signal bars. A light runs round its edge, and a ring goes out from it once when another section comes up.
  - On hover a sheen passes over it and the disc tilts. On phones it shrinks to the disc alone.
  - It stays hidden until the splash ends, and sits above the scroll dial.
  - Like the scroll dial, it steps aside from anything marked `data-dial-avoid` (the hero's buttons and the footer's last row). While it would cover one, it fades out and ignores taps, and it comes back once you scroll past. Keyboard focus still shows it.
- **Out on the page** (`src/components/ChikuGuide.tsx`, "Chiku on the page" in index.css). The whole bear climbs up from behind the edge of a card, hops along it, turns a somersault, jumps to the next one, sits down on a button and lets its legs hang. It offers to explain what it stands on ("Should I explain the HRMS?"). Pressed, it asks the AI that very question, and the answer is written in a bubble right there; "Go on in the chat" takes both along without asking again. It does so in a project's dialog, too. The small bubble at the launcher that used to offer a question went for it.
  - Where it may stand, what it says and what it asks is one list: `src/data/perches.ts`. `tests/chiku.test.mjs` fails when one of them is no longer on the page.
  - It stands on nobody's words and on no small button's face. Which stretch of an edge is free is worked out each time (`src/lib/footing.ts`): all words and controls on the screen are read once, 3 ms at a time. Asking the browser for each point (`elementFromPoint`) took up to a second on a slow phone.
  - It lies in the page and scrolls along by itself. While anything scrolls it makes no move and looks at nothing. On a slow computer (`lib/pace.ts`) it hops less and comes a second later.
  - **On each card it does what the card is about** (`src/lib/trades.ts`), the first time it is there: it listens to the EMR's heart with a stethoscope, clocks in with its paw on the HRMS, builds a house on the CRM, sends paper planes (WhatsApp), picks up the telephone (AI calling), types a command (Slack bot), talks through two cans on a string (bridge calling), ticks off a list, writes a page, runs against the clock, stacks boxes, looks for a place to live; it plays the keyboard in Skills, studies in Education, posts letters in Contact and takes a photo of the visitor in the hero. A new project needs a line in `BY_PROJECT`; a test says so. Its things are drawn in teal, violet and crimson with a dark outline, small enough to stand on the edge beside it.
  - **It asks in five ways, in turn** (`offerAt` in ChikuGuide.tsx): it asks, wonders (a dashed cloud), tells a fact, lets choose between three questions, sets a riddle with three answers. What is said for each project is in `src/data/riddles.ts`, and all of it is in `data/projects.ts` too. When somebody takes the CV, copies the address or changes the filter, it has a word to say about that.
  - **It answers at once.** Whatever the site itself asks has its answer in the site's data, and `src/lib/byHeart.ts` puts it together, on the page and in the chat; a test goes through all of these questions. Only what a visitor writes goes to the AI, and there a slow model gets company after 3.5 seconds (`api/chat.ts`).
  - While the keyboard's Chiku is on the screen, this one stays in: there is only one.
  - **It can be played with.** Picked up (mouse or finger) it kicks and swings, and thrown it flies, turns over and lands on the next edge in its way. Stroked, it is all hearts. The card a pointer rests on is the one it goes to next ("Coming!"). A card that lifts under the pointer takes it along. A throw is never a press: nothing is asked. After 21st [Roly Poly Figure](https://21st.dev/@nachzugler/components/roly-poly-figure).
  - **In between it is up to something** (`src/lib/antics.ts`), one thing after the other: from where it stands it jumps head first into a button, runs about behind its glass and looks out of the next button; it shoves a card from the side until the card throws it back; it uses a card as a trampoline; it slips and hangs from an edge by its paws; it writes code; it paints the border red; it rides a skateboard, flies up with a balloon until that goes bang, juggles, dances and sneezes; it fishes for bugs. "Kabhi kisi button me ghus jaye, kabhi div ko dhakka de, weird things" was the wish: hopping and talking alone were not enough.
    - Whatever it moves on the page is moved by `translate` and `scale` only, for a moment, and always goes back. Scrolled, pressed or covered by something in the middle of it, it lets go at once and everything slides back.
    - It leaves a card or button alone that is pointed at. On a slow computer nothing on the page is moved, with reduced motion it does none of it.
  - It never says the same thing twice, waits while it is pointed at or something is typed, and falls asleep after seven places. × sends it away for the visit. Escape closes its answer before anything behind it. With reduced motion it only appears.
  - Its body and moves (`lib/chikuBody.ts`, `lib/chikuMoves.ts`) are the ones that hang from the parachute in the theme change. After 21st [AI Agent Mascot States](https://21st.dev/@carolinaraulino/components/ai-agent-mascot) and [Pet Cursor](https://21st.dev/@anasaran05/components/pet-cursor).
- **Morph:** the launcher and the panel are one surface.
  - On click the panel starts at the pill's exact size, corner and radius, and grows out of that corner (spring, 0.5 s). The content is pinned to that corner, so it is revealed rather than squashed, and it fades in from a light blur.
  - Closing shrinks the panel back into the pill.
  - This follows Motion Primitives' Morphing Popover on 21st, built with measured sizes because a shared layoutId didn't morph these fixed elements.
  - With reduced motion, the panel just fades.
- **Panel:**
  - Desktop: a card, 440px wide, or up to 860px when it is made larger. Phones: full screen, and the page stops scrolling underneath.
  - It shares the Contact chat card's frame: a still accent edge fading from the top-left, the logo's viewfinder brackets on the four corners, and an accent wash behind the header.
  - The thread's scrollbar is slim, with no arrow buttons.
  - Header: the bear and its name in Newsreader with the "AI" tag, over a small line ("Ayush's little AI assistant", or what it says when it is touched). While an answer is coming, the status becomes a shimmering "Thinking…" with a pulsing dot, and the bear thinks. Its actions are one tight group of lock tiles (`LockButton`, the same tile, brackets, red tint and press as the close button), kept clear of the corner bracket: New chat (a plus that turns on hover; shown once there is a conversation) and the shared close button.
  - Two tabs under the header, "Ask Chiku" and "Send a message": glass buttons side by side, half the width each, and the one that is on has its glass clear and its red tile out (`aria-pressed`).
  - Empty state: "What would you like to *know?*" and six questions; the one about the section on screen comes first and says so.
  - Thread, after 21st's message-thread pattern:
    - Visitor questions are accent-gradient bubbles.
    - Answers have no bubble: plain text beside a small face, with diamond accent bullets.
    - A blinking accent caret trails the text while it streams.
    - A Copy action sits under each answer.
    - After an answer, an "Ask next" row offers up to three suggestions not yet asked.
  - Composer: one row, with the send button at the end of the field. The button is neutral until there is text, then accent. A character count appears near the limit. The field gets an accent focus ring.
- **Message Ayush:** visitors can leave their name, email and message right in the chat.
  - It is sent through EmailJS with the same template as the Contact section (`sendContactEmail`, subject "Message via the portfolio assistant").
  - Ways in, all visible:
    - the "Send a message" tab under the panel's header
    - a "Leave a message" pill in the "Ask next" row
    - a "Need a personal reply? Message Ayush" link in the footer
    - a "Message Ayush" card under any answer that mentions it (the model is told to point to the button by that name)
  - The form has the panel to itself; the chat waits under its own tab:
    - a topic (optional, it goes into the subject), name, email and message, checked before sending
    - "Include this chat, so he sees what you asked" (on by default when there is a chat), which attaches the transcript
    - "Back to chat" and "Send to Ayush"
  - On success a green "Message sent" card thanks the visitor and says Ayush will reply to their email, usually within 24 hours. It stays in the thread but is never sent to the model.
  - On failure the form shows the error, "Try again", and a link to send the same message from the visitor's email app.
- **Behaviour:**
  - Answers stream from `/api/chat`, a Vercel Edge function that calls Gemini with the server-only `GEMINI_API_KEY`.
  - The bot answers only from `api/_lib/knowledge.ts`, and replies in the visitor's language.
  - The conversation is kept in sessionStorage. Esc closes the panel, and the reset button clears the chat.
- **Model chain:** Gemini 3.8 Flash, then 3.6 Flash, then Helium, then 3.5 Flash Lite. On the free tier these allow about 20, 20, 20 and 500 requests a day. When a model runs out of quota or is overloaded, the next one answers. A model whose quota is spent is skipped until Google resets it, and one that is overloaded or slow to start is skipped for three minutes. Set `GEMINI_MODELS` to change the order. Gemini 3 models always think a little and that thinking counts against the output cap, so each model thinks as little as it allows (`thinkingLevel` "low" on 3.8 Flash, "minimal" on the other Flash models) and the cap is 4096 tokens; replies stay short because the prompt asks for it. A reply the cap still cuts ends with "…", and `[chat] reply ended early` is logged with the model and finish reason.
- **Rate limits** (`api/_lib/rateLimit.ts`):
  - Per visitor IP: 6 a minute, 30 an hour, 60 a day. Across the whole site: 540 a day, reset at midnight Pacific along with Google's quota.
  - Over a limit, the server returns 429 with a Retry-After header, and the chat shows a friendly message.
  - Each limit can be changed with an env var: `CHAT_LIMIT_PER_MINUTE`, `CHAT_LIMIT_PER_HOUR`, `CHAT_LIMIT_PER_DAY`, `CHAT_LIMIT_SITE_PER_DAY`.
  - With `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` set (or `KV_REST_API_URL` and `KV_REST_API_TOKEN`, the names Vercel's Upstash integration adds), counts are shared by every Edge instance. Without them, each instance counts in its own memory.
- **Keep in sync:** when portfolio content changes, update `api/_lib/knowledge.ts`.
