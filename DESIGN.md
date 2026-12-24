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
Values are worked out in OKLCH. Night neutrals are a neutral graphite (no tint),
neither blue nor brown, so the red sits calm and long text reads easily;
day text keeps a sea-ink hue (232). The signal uses hue 31 (vermilion). The reds (signal, hover, labels) and the form colours
are the same in both themes, and text on red is paper in both.

| Token | Night (dark) | Day (light) | Use |
|---|---|---|---|
| `bg` | `#101010` | `#f5f4f0` | page |
| `surface` | `#181818` | `#fcfcf9` | raised panels |
| `surface-2` | `#212121` | `#e3e9ec` | inputs, tags, footer |
| `text` | `#e8e8e8` | `#0b1d26` | primary text, 15.5:1 / 15.7:1 |
| `muted` | `#ababab` | `#4c5a62` | secondary text, 8.2:1 / 6.5:1 |
| `line` | paper @ 13% | `#ccd4d8` | hairlines, dividers |
| `accent` | `#bf2e1b` | `#bf2e1b` | the signal: one word per headline, CTAs, active state, 3.3:1 / 5.3:1 (paper on it: 5.6:1) |
| `accent-hi` | `#902011` | `#902011` | hover and pressed accent |
| `accent-text` | `#bf2e1b` | `#bf2e1b` | small accent text and icons (labels, numbers, links); a separate token so night labels can be raised alone |
| `tile` | `#272727` | `#152933` | project tiles (dark in both themes) |
| `danger` / `success` | `#a82514` / `#176e4a` | `#a82514` / `#176e4a` | form states (same in both themes) |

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

## Icon tiles

- One icon tile everywhere: the navbar search and download buttons (`.Btn`), the hero's mail, GitHub and LinkedIn buttons, the Projects and Skills filter rows, the project cards (GitHub, live demo and the corner arrow), the Tech Stack card icons, the Contact channel tiles, and the chat form's restart and send buttons. Decorative icons inside a bigger target use `GlassIcon` (`ui/GlassIcon.tsx`).
- Glass over a red tile (`.svgContainer` over `.BG`). At rest the glass is solid in the theme's colour (`#e2e7ea` by day, `#1a1a1a` by night) and hides the tile; once the tile tips out (hover, the selected filter, a send button that is ready) the glass clears to 62% with a 12px blur, so the red shows softly through; the icon is red (`#902011` by day, `#cd3521` with a faint shadow by night).
- On hover the red tile tips out from under the glass (35 degrees; 22 on Contact tiles, so it peeks behind the label). Tech Stack icons and the project cards' corner arrow (`.Btn--follow`) tip when their card is hovered, and the arrow turns to point right; Contact icons when their own tile is, and the send button's tile stays tipped while there is something to send.

## Tooltips

One tooltip for the whole site (`ui/Tooltip.tsx`, styled by `.tip` in index.css) replaces the browser's title box. Any control with `data-tip="…"` gets it, and every such control keeps its own `aria-label`, so the tooltip is visual only. It is a small glass label in the theme's own surface: graphite rgba(33,33,33,.94) with #e8e8e8 text by night, paper rgba(252,252,249,.94) with ink #0b1d26 by day, both with a 12px blur. The text is JetBrains Mono capitals at 0.64rem with 0.11em tracking, like the site's labels. A red hairline sits on the side away from the arrow, and the arrow points at the control's centre. It shows above the control, or below when there is no room (the navbar). It appears after 320ms on hover, at once when moving from one tipped control to the next, and on keyboard focus. It never appears on touch or in a field being typed in, and a click, a key press or scrolling hides it. Do not add a tooltip that repeats text already on screen.

## Motion

- Framer Motion handles the hero stagger, the scroll-in stagger and filter
  reflow of the project and skill grids, and the role rotator. The shared
  variants are in `src/lib/motionVariants.ts`.
- CSS keyframes, triggered by IntersectionObserver in `src/lib/motion.ts`,
  handle word-by-word headline reveals, the section hairlines and the card
  spotlight.
- One easing curve is used everywhere: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Theme switch (`src/lib/themeTransition.ts`): a wave in the new theme's exact `--fam-bg` (`#101010` / `#f5f4f0`) spreads from the toggle with an accent edge, sun/moon, sparks and three accent ripples; on the way to dark a half moon glows at the press and four-point stars scatter from it; on the way to light a sun with turning rays pours warm light and clouds drift out (520 ms), the theme flips with colour transitions frozen (`html.theme-switching`, `<html>` included: its inherited `color` tweening would restyle the whole page every frame), then a second wave uncovers it (680 ms). Transitions come back on two frames after the flip, still under the curtain, so the second wave runs with nothing restyling behind it.
  - The theme is CSS only. App's page parts are memoized (`Backdrop`, `PageContent`), so a switch re-renders the navbar alone; never read the theme while rendering a section, or framer-motion's layout components measure the page mid-switch.
- The toggle (`ui/ThemeToggle.tsx`, "Theme switch (sky)" in index.css) is a small sky drawn with the same shapes as the waves: by day a red sun with rays in a warm dawn sky (#fdf4ef to #f5d6ca) with two drifting clouds; by night the sun springs across, stretching on the way, and a shadow passes over it to leave a red crescent in a graphite sky where four-point stars come out one by one and twinkle (one of them red). On hover it leans toward the other side (and the sun's rays turn); pressed, it gives a little. The checkbox follows the theme at once, but the sky waits until the waves' big sun or moon at the press has faded (`PRESS_CLEAR_EVENT`, or `SWITCH_DONE_EVENT` at the latest), so its change plays in view. The whole switch is in em off `--toggle-size` (6px in the navbar, 5px in the mobile menu). Reduced motion: no twinkle, drift or spring; it just changes.
- `MotionConfig reducedMotion="user"` and the `prefers-reduced-motion` rules
  switch all of this off for visitors who ask for less motion.

## Scrolling and frame budget

These rules keep scrolling, and everything that moves with it, smooth on any laptop, phone and refresh rate.

- **Scrolling.** Lenis (`src/lib/smoothScroll.ts`) eases every wheel and trackpad scroll, the keyboard and scripted scrolls. The page and everything tied to it (the dial, the beam, the sculpture, the marquee) then move in the same frame.
  - Never hand trackpads back to native scrolling. The page would move on the compositor while those follow from the main thread a frame later, and they would shake against it. A Windows touchpad's uneven deltas would also reach the screen unsmoothed.
  - Touch-only devices and reduced motion get no Lenis at all: phones keep native momentum scrolling.
  - Every scroll lands. Once it has slowed to one device pixel a frame it keeps that speed and stops (`glide()`). A plain lerp never arrives: its last dozen pixels came one at a time over half a second, which read as a slow, shaky end.
- **One frame loop.** Everything per-frame runs on framer-motion's loop (`frame` / `cancelFrame`), not its own `requestAnimationFrame`.
  - Lenis works out the position in `frame.read`, first thing in the frame. The page itself is moved in `frame.postRender`, last: `scrollTo` makes the browser bring style and layout up to date, so it must run once, after every write.
  - Style writes go in `frame.render`. While the page scrolls, read no boxes at all: one read before the page moves makes the browser do style and layout twice in that frame.
- **Frame time.** Anything eased or moved by elapsed time takes it from `frameTime()` (`src/lib/frameTime.ts`): the frame's own start time, the one `requestAnimationFrame` passes. This covers Lenis, the dial needle, the marquee and the sculpture.
  - Never use framer-motion's `timestamp` / `delta` or `performance.now()` for this. They land 0 to 6 ms after the frame starts, so each step comes out a different size, which reads as jitter on a steady screen.
  - A speed measured from the scroll position (the marquee's skew and boost) is smoothed over about 70 ms. On phones the page's per-frame steps are uneven, and a raw speed would make it shake.
- **Scroll and size.** Read them from `src/lib/viewport.ts` (`viewport.scrollY / width / height`, `onViewportScroll`, `onViewportResize`), never from `window.scrollY`, `innerHeight` or `getBoundingClientRect` inside a per-frame loop. Lenis feeds the cache while it runs.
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
- **Off-screen sections.** `src/lib/offscreenSections.ts` gives each skipped section a placeholder the height of its content box. Padding and border are added on top by the browser; counted twice, they make the page change length mid-scroll.
- **Blur.** A `backdrop-filter` or `filter: blur()` is redone in every frame, as the canvases behind the page move. Laptop graphics have little to spare at the end of the page.
  - Never put one behind a solid or nearly solid surface. The icon tiles turn theirs on only while the glass is clear.
  - A large one goes on an empty `::before` sheet, not on the element with the content (the footer).
  - A moving blurred shape is a radial gradient with the blur's own fade (the Contact cover).
- **Hover waits for the scroll.** While the page moves, every card passes under a pointer that is not moving. Anything costly to light up (the card's light, ring, lift and tilt, the contact tiles, the footer wordmark) starts only once the page is at rest, through `useLitAtRest` (`src/lib/litAtRest.ts`), and is styled with `[data-lit]` instead of `:hover`.
  - Never block pointer events during a scroll to get this: clicks and links must work while the page still glides.
  - Work that a section starts on arrival and that renders again (the chat's first lines) waits with `whenAtRest` (`src/lib/viewport.ts`).
- **Entrances near the end** (Contact, the footer) move with transform strings, so they play on the GPU while the scroll goes on. framer-motion does not drop those under reduced motion: give it the `calm()` variants (`src/lib/motionVariants.ts`).
- **Masks.** A `mask` on a box with something moving inside, or the size of a card, is drawn in passes of its own in every frame. The chat thread has its fade only while it is long enough to scroll (`[data-scrolls]`), and the chat card's edge is painted as a background under a clear border.
- **The scroll dial** is four stacked drawings. While its needle moves, the bezel and the head only turn, each on a layer of its own (`.is-turning`), and the 60 ticks are left alone.
- **Per-frame style.** A custom property set on a container restyles everything inside it. Set it on the elements that use it (the card light), or use a transform on the whole (the marquee's lean).
  - A part that keeps turning inside an SVG lays out the page around it in every frame. Give it an `<svg>` of its own (the clock's second hand).

## Cards

All section cards use `SpotlightCard` (`src/components/ui/SpotlightCard.tsx`), adapted from the 21st.dev
[Spotlight Card](https://21st.dev/@jahed/components/spotlight-card). Layouts in Experience, Skills and
Education follow the 21st.dev [bento grid 01](https://21st.dev/@avanishverma4/components/bento-grid-01) idea of mixed spans.

- Surface `--fam-surface`, 1px `--fam-line` border, 14px radius, soft shadow.
- On hover, a vermilion light follows the pointer across the face (`.spot-card__light`) and lights the edge nearest to it (`.spot-card__ring`). The card lifts 4px (CSS `translate`) and tilts at most 1.5 to 4 degrees (framer-motion springs), once the page is at rest. Tilt and lift are off under reduced motion.
- Supporting pieces: `.spot-numeral` (outlined serif index that warms on hover), `.spot-chip` (mono tag), `.spot-arrow` (turns 45 degrees and fills with accent on hover).
- Live visuals stay decorative (`aria-hidden`) and pause under reduced motion. They are: the Experience focus cards (modules, request flow, waveform), the Skills level meters (Advanced = 3, Proficient = 2), and the Education year track.
- Project cards open their details from three places: More Info, the title and the corner arrow (`.pc-arrow`, a real button that steps right on hover, dips when pressed and tips its tile for a keyboard too).
- The project dialog (`ProjectDetailModal` in `Projects.tsx`), from 640px, grows out of the card whose control was clicked and shrinks back into it, after Motion Primitives' "Morphing Dialog" on 21st: it starts at the card's centre and width (one scale, so nothing stretches; the corner radius is matched) and settles on a quick spring with almost no bounce (`visualDuration` 0.42 s); its sections rise one after another as it lands. Closing takes about 0.3 s: the contents fade first, then the clean panel glides back to the card (measured again, in case anything moved) and fades into it. Only opacity and transforms animate; the backdrop's blur is fixed in CSS and fades with it. It is never taller than the screen (at most 52rem): the header and footer stay put and only the body scrolls.
- Under 640px it is a bottom sheet (92dvh, rounded top, grab handle) that slides up and back down; dragging its header down far or fast closes it, a short pull springs back, and the body still scrolls by touch. Its actions share one row when they fit (390px and up) and wrap otherwise.
- It is a real dialog: focus starts on the close button, Tab stays inside, Esc closes, and focus returns to the control that opened it.

## Close button

`ui/CloseButton.tsx`, used by the project dialog and the assistant panel (after 21st "Animated Icon Buttons" from skiper-ui). It sits on `ui/LockButton.tsx` ("Lock button" in index.css), the icon tile it shares with the assistant's other header actions so they always match. At rest a quiet tile (`--fam-surface-2`, strong hairline) with a clear X in the text colour; its two strokes draw themselves in when it appears. Hovered or keyboard-focused, the logo's viewfinder brackets spring in around it (the visible focus indicator), it tints red, and the X draws through once in its own direction; pressed, it fills red with a white X and dips. The dialog's carries an Esc key inside it, shown only with a keyboard and a fine pointer. Hover effects apply only where hovering exists; reduced motion keeps the colours and drops the movement.

## Navbar search

The search trigger opens the command palette (also Ctrl K / ⌘K). It is the download button's glass tile with the red tile behind it, so the two read as a pair. Under 1280px it is the same square with a magnifier; from 1280px it is a field-like trigger: magnifier, "Search" in IBM Plex Sans and the shortcut in a key chip. Its width never changes on hover, so the navbar stays still: the magnifier tilts, the label darkens, the key chip warms, and the red tile tilts 3 degrees (35 on the square). One keyboard stop, labelled "Search the portfolio", with `aria-keyshortcuts`. Hidden under 640px, where the mobile menu has its own search.

## Scroll connector

- `ui/ScrollConnector.tsx` wraps Experience, Projects and Skills (after Aceternity's "Timeline" / "Tracing Beam" on 21st). A faint track runs down the left gutter; scrolling fills it with an accent gradient ending in a glowing, pinging tip at 55% of the viewport.
- Each section has a ring marker level with its heading number (numbered on wide gutters, a dot on narrow ones). It lights and pulses once when the beam reaches it; the current one is filled. Wide gutters write the section name down beside it. Reached heading numbers glow (`.sec-head__index.is-powered`). A diamond ends the track.

## Brand

- The AR monogram (`ARMark` in `ui/BrandMark.tsx`; as a file `public/ar-mark.svg`, the favicon and the splash glint's mask) is the wordmark's initials in Newsreader: an upright A in `--fam-text` and an italic R in an accent gradient tucked into it, with an accent full stop. The letters write themselves as outlines and then fill; the stop pops in last. Hovering the brand writes them again.
- In the navbar and footer it sits in `BrandTile` (after 21st "Stroke Interlock Logo"): an SVG hairline frame draws itself in, then four accent corner brackets close in on the mark like a viewfinder and open outward on hover. It sits beside "Ayush *Raj*" and a mono line that rotates "SDE · aNquest Media" / "Full-stack · MERN" / "Open to SDE roles" with a green dot. The footer and the Contact avatars use the same mark.
- On hover the name's letters roll up to fresh copies (`RollText`, after 21st "Hover Brand Logo") and the tile tilts in 3D.
- Only the navbar mark carries `data-brand-logo`: the splash logo flies to it.

## Contact

Set as a messenger (`src/components/Contact.tsx`):
- **Profile card:** an animated cover (two drifting accent colour fields under a dot grid, little chat bubbles floating up; runs only on screen), the AR logo in an avatar with a turning conic ring and an online dot, name and role, three quick facts in one strip split by hairlines, with the tiles' line, surface and radius (live IST time from `ui/LocalTime.tsx` beside `ClockGlyph`, a small clock face set to IST with a red second hand sweeping; replies < 24 hours; Greater Noida). Each fact has a mono label with a muted icon over a larger value with a muted unit; under the pointer it tints red, its icon turns red and the logo's viewfinder brackets close on its corners. The profile column is a size container: under 360px of content (phones, and the side-by-side card at 1024px) the facts stack as rows, label left and value right. Then channel tiles (Email and Phone with copy and a "Copied" bubble; GitHub, LinkedIn and Resume with arrows). Tiles spring in from the left, nudge right on hover and wiggle their icon.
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
- **Chat card:** a still accent edge fades from the top-left corner, and the logo's viewfinder brackets sit on its four corners, opening a little on hover. The thread scrolls first under the wheel, then hands over to the page.

## Footer

- The bottom line is a sign-off, not a copyright line: "Thanks for visiting! I hope you enjoyed the tour, and I'd love to hear from you.", after a short accent rule that breathes (`.ft-thanks`). No emoji.

## Education

- The degree card's years are a track (`YearTrack` in `Education.tsx`, after 21st "Product Timeline" / "Milestone Timeline"): the line runs exactly between the first and last year's markers, fills with the accent once in view with a glowing head, and each marker fills as the fill passes it. "Year 1–4" sit over the stretches between years; the first year reads "Started", the last "Graduated" with a check.

## Portrait (splash and hero)

- On the splash the dust gathers into Ayush's portrait inside the brass ring (after ReactHive's "Grain Dissolve" on 21st), then glides into place beside the hero, where the portrait is the hero's figure too (it turns into the other sections' figures as you scroll). The figure is head to waist, as in the photo. In the hero the whole figure is drawn about a fifth larger and its grains grow a little; grains are small and bright, with midtones falling away so it never reads dense; and a theme change or a click only ripples it (no spin, which would show a flat portrait's edge). It also ripples once as the first figure forms after a load (once the splash glide ends) and as each new section's figure settles, and at no other time: class changes on `<html>` that are not the theme (Lenis's, the curtain's) never ripple it; the theme change also swaps it between the glowing and the ink set. The grains come from his photo, dithered (`ui/portraitPoints.ts`, made with `tools/portrait-points.py`): on the dark theme they sit where the light is and glow by its strength; on the light theme they are ink where the shadows are. In both themes the dust carries the site's red: each grain is grey (by night, #7a7a7a, glowing) or ink (by day) with up to 45% red in it, and sparkles, the grains by the pointer and a click's ripple turn fully red (#c4210d by night, a deeper red with little green or blue so piled-up glow stays red, not orange; #bf2e1b by day). While the portrait is up the grains are smaller, even and crisp (`uFocus` in BrassSculpture's shader), and it faces front with only a slight sway. The AR monogram sits as a badge on the ring's foot so the face stays clear.
- The splash (`SplashScreen.tsx`, "Splash screen" in index.css) reads as an instrument coming online, built with Framer Motion: one progress motion value (real loads: fonts, the page, the WebGL scene; at least 1.8 s, at most 5 s) drives the ring's arc and lit ticks, the gauge and a 24-segment strip. Corner brackets with red vertex dots frame mono readouts: `AR / Portfolio` and the location top-left, the IST clock top-right with odometer digits, and bottom-right the three loads, each with its own bar and an OK that rolls in (hidden on phones, where the gauge's pill says the same). A power-on line crosses the screen at the portrait's height first. Left of the ring (from 1024px), a big counter 000 to 100 in Newsreader, outlined like the card numerals, rolls like an odometer (each digit a strip in a 0.8em window) and fills with red from the bottom. Readouts and the status decode out of random glyphs, as the scroll gauge's label does, and the frame drifts a few pixels against the pointer on a spring. The name's letters rise out of their own slots, the role draws out between two rules, a band of light runs across each load's row as it completes. The dot field is live: its dots light red in a wave that runs out from the portrait at power-on and again at the lock, and in a spotlight around a fine pointer (after 21st "Spotlight Grid" and Hyperiux's "Dotted Grid"). The status types behind a blinking block caret. At 100% the ring locks for 480 ms: two pulses run out from it, red light flares behind the portrait, the badge gives a beat and the corner brackets close in and turn red, like a viewfinder finding focus. On exit the ink lifts in seven shutters, centre first, each with a red edge, while the portrait, monogram, name and gauge go to their places; reduced motion just fades, with no wave, spotlight or caret blink. The ink is the theme's own `--fam-bg`, so the page underneath matches.

## Small screens

- Checked from 320px up. Under 640px the scroll dial shrinks and fades out about 1.4 s after scrolling stops, so it never covers a card while you read. Under 360px the navbar brand tightens so the theme switch and menu fit. Skill names wrap on phones instead of pushing the level off the card, and the Contact facts stack as rows when the profile card is narrow. The footer's "Back to top" button never wraps onto two lines, and the Education cards reveal as soon as a sliver is on screen, so a tall card on a phone never sits empty.

## Portfolio assistant

- **Launcher:**
  - A floating pill in the bottom-right corner, with a quiet shadow and a faint accent halo: an accent sparkle disc with a soft ping, "Ask about Ayush" with an "AI assistant" mono line and green dot, and four little signal bars.
  - On hover a sheen passes over it and the disc tilts. On phones it shrinks to the disc alone.
  - It stays hidden until the splash ends, and sits above the scroll dial.
  - Like the scroll dial, it steps aside from anything marked `data-dial-avoid` (the hero's buttons and the footer's last row). While it would cover one, it fades out and ignores taps, and it comes back once you scroll past. Keyboard focus still shows it.
  - Once per visit, about 4 s after the site appears, a small speech bubble above it offers help; it hides after 7 s or when dismissed.
- **Morph:** the launcher and the panel are one surface.
  - On click the panel starts at the pill's exact size, corner and radius, and grows out of that corner (spring, 0.5 s). The content is pinned to that corner, so it is revealed rather than squashed, and it fades in from a light blur.
  - Closing shrinks the panel back into the pill.
  - This follows Motion Primitives' Morphing Popover on 21st, built with measured sizes because a shared layoutId didn't morph these fixed elements.
  - With reduced motion, the panel just fades.
- **Panel:**
  - Desktop: a 410 × 660 card. Phones: full screen, and the page stops scrolling underneath.
  - It shares the Contact chat card's frame: a still accent edge fading from the top-left, the logo's viewfinder brackets on the four corners, and an accent wash behind the header.
  - The thread's scrollbar is slim, with no arrow buttons.
  - Header: the AR mark tile and a Newsreader title, with a mono status line ("Online · from this portfolio"). While an answer is coming, the status becomes a shimmering "Thinking…" with a pulsing dot, and the avatar glows. Its actions are one tight group of lock tiles (`LockButton`, the same tile, brackets, red tint and press as the close button), kept clear of the corner bracket: Message Ayush (the envelope lifts on hover), New chat (a plus that turns on hover; shown once there is a conversation) and the shared close button.
  - Empty state: the AR mark with two expanding rings, "Hi, I'm Ayush's *assistant.*", and five suggestion rows, each with an icon tile and an arrow that lifts on hover.
  - Thread, after 21st's message-thread pattern:
    - Visitor questions are accent-gradient bubbles.
    - Answers have no bubble: plain text beside a small AR tile, with diamond accent bullets.
    - A blinking accent caret trails the text while it streams.
    - A Copy action sits under each answer.
    - After an answer, an "Ask next" row offers up to three suggestions not yet asked.
  - Composer: one row, with the send button at the end of the field. The button is neutral until there is text, then accent. A character count appears near the limit. The field gets an accent focus ring.
- **Message Ayush:** visitors can leave their name, email and message right in the chat.
  - It is sent through EmailJS with the same template as the Contact section (`sendContactEmail`, subject "Message via the portfolio assistant").
  - Ways in, all visible:
    - an accent "Leave Ayush a message" card on the welcome screen, above the suggestions
    - a mail button in the header
    - a "Leave a message" pill in the "Ask next" row
    - a "Need a personal reply? Message Ayush" link in the footer
    - a "Message Ayush" card under any answer that mentions it (the model is told to point to the button by that name)
  - The form opens inside the thread, and the composer hides while it is open:
    - name, email and message, checked before sending
    - "Include this chat, so he sees what you asked" (on by default when there is a chat), which attaches the transcript
    - Cancel and "Send to Ayush"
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
