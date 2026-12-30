// Chiku in the theme change (lib/themeTransition.ts). While the sun and the moon
// change places it comes down through the sky on a parachute, says good night or
// good morning, and lets go; and as the page comes out from under the sky it
// falls into the assistant's box, which jumps, and looks out of it again.
//
// Its box is where the assistant is at that moment: the button in the corner, or
// the question bar where that one has stepped aside, or what one writes in while
// the panel is open. With none in sight it falls out of the picture.
//
// Each part is a layer that only moves, turns or fades. Its faces are drawn in
// ui/AiFace.tsx (AiFaceInks). Styles: index.css, "Theme change".

/** The boxes it can fall into, best first, each with the face that is then in it. */
const HOMES: [box: string, face: string][] = [
  ['.ai-compose', '.ai-head .ai-face'],
  ['.ai-dock__pill', '.ai-face'],
  ['.mnav .gb', '.ai-face'],
  ['.ask', '.ai-face'],
];

/** The first of them that can be seen: on screen, not faded away, and nothing over it. */
const findHome = () => {
  for (const [boxes, faces] of HOMES) {
    for (const box of document.querySelectorAll<HTMLElement>(boxes)) {
      const inside = box.querySelector<SVGElement>(faces);
      const face = inside ?? document.querySelector<SVGElement>(faces);
      const at = (inside ?? box).getBoundingClientRect();
      const x = at.left + at.width / 2;
      if (face && box.contains(document.elementFromPoint(x, at.top + at.height / 2))) return { box, face, x };
    }
  }
  return null;
};

// The parachute, 120 wide, over a face of 48 whose middle is at 108: five panels of cloth between six ribs, and a line from each.
const FACE = 48;
const RIBS = [5, 27, 49, 71, 93, 115];
const top = (rib: number) => 60 + (rib - 60) * 0.55;
const CHUTE = `<svg class="sky__chute" viewBox="0 0 120 92"><path class="is-line" d="${RIBS.map((rib) => `M${rib} 47L${60 + (rib - 60) * 0.2} 91`).join('')}"/>${RIBS.slice(1)
  .map((right, i) => `<path class="is-${i % 2 ? 'pale' : 'red'}" d="M${RIBS[i]} 48C${RIBS[i]} 20 ${top(RIBS[i])} 2 60 2C${top(right)} 2 ${right} 20 ${right} 48Q${(RIBS[i] + right) / 2} 40 ${RIBS[i]} 48Z"/>`).join('')}</svg>`;
const FACES = ['calm', 'happy', 'wow'];
const SPLASH = 9;
const GREETING = { day: 'Good morning!', night: 'Good night!' };

const SOFT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const play = (node: Element, frames: Keyframe[], duration: number, delay = 0, easing = 'linear') => node.animate(frames, { duration, delay, easing, fill: 'both' });
const over = (animation: Animation) => animation.finished.catch(() => undefined);
const at = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
const px = (n: number) => `${n.toFixed(1)}px`;

/**
 * Lets Chiku down into `sky`: from `from` to `there`, and at `speaks` it greets
 * the day or the night (ms from now). `leave` empties its box on the page, and
 * `fall` sends it in; that is done once Chiku looks out of it again.
 */
export const dropChiku = (sky: HTMLElement, time: 'day' | 'night', { from, there, speaks }: { from: number; there: number; speaks: number }) => {
  const W = sky.clientWidth;
  const H = sky.clientHeight;
  const size = Math.max(84, Math.min(120, Math.min(W, H) * 0.17));
  const unit = size / FACE;

  const drop = document.createElement('div');
  drop.className = `sky__drop is-${time}`;
  drop.style.setProperty('--face', px(size));
  drop.innerHTML = `<div class="sky__chiku"><div class="sky__swing">${CHUTE}<div><div><div class="sky__head">${FACES.map((face) => `<b><svg viewBox="0 0 24 24"><use href="#chiku-${face}"/></svg></b>`).join('')}</div></div></div></div></div><p class="sky__says">${GREETING[time]}</p>`;
  sky.append(drop);
  const [chiku, swing, chute, across, down, head, says] = ['chiku', 'swing', 'chute', 'swing > div', 'swing > div > div', 'head', 'says'].map((name) => drop.querySelector(`.sky__${name}`) as HTMLElement);
  const [calm, happy, wow] = [...head.children];

  // It hangs over its box, as far as the parachute has room there.
  let home = findHome();
  const edge = 60 * unit + 8;
  const x = Math.min(Math.max(home?.x ?? W * 0.8, edge), W - edge);
  const y = Math.min(H * (W < 640 ? 0.32 : 0.42), (home?.box.getBoundingClientRect().top ?? H) - size * 1.2);
  chiku.style.left = px(x);
  chiku.style.top = px(y);
  // What it says hangs below it, whole on the screen.
  const half = says.offsetWidth / 2 + 10;
  const under = Math.min(Math.max(x, half), W - half);
  says.style.left = px(under);
  says.style.top = px(y + size * 0.64);
  says.style.setProperty('--tail', px(x - under));

  play(chiku, [{ transform: at(W * -0.14, -y - size) }, { transform: 'none' }], there - from, from, 'cubic-bezier(0.25, 0.6, 0.35, 1)');
  play(swing, [16, -13, 9, -5, 2, 0].map((turn) => ({ transform: `rotate(${turn}deg)` })), there - from + 420, from, 'ease-in-out');
  const turnTo = (face: Element, was: Element, when: number) => {
    play(was, [{ opacity: 1 }, { opacity: 0 }], 1, when);
    play(face, [{ opacity: 0 }, { opacity: 1 }], 1, when);
  };
  turnTo(happy, calm, speaks);
  play(says, [{ opacity: 0, transform: 'scale(0.3) rotate(-8deg)' }, { opacity: 1, transform: 'none' }], 320, speaks, 'cubic-bezier(0.34, 1.6, 0.6, 1)');

  const leave = () => { if (home) home.face.style.opacity = '0'; };
  const back = () => { if (home) home.face.style.opacity = ''; };

  const splash = (left: number, high: number) => {
    const spray = document.createElement('div');
    spray.className = 'sky__splash';
    spray.style.left = px(left);
    spray.style.top = px(high);
    spray.innerHTML = '<i></i>'.repeat(SPLASH);
    sky.append(spray);
    [...spray.children].forEach((bit, i) => {
      const side = (i / (SPLASH - 1)) * 2 - 1;
      const rise = (1.15 - Math.abs(side) * 0.6) * size * (i % 2 ? 0.62 : 0.9);
      play(bit, [
        { opacity: 1, transform: `${at(side * 10, 0)} rotate(45deg) scale(0.4)`, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        { opacity: 1, transform: `${at(side * size * 0.75, -rise)} rotate(${45 + side * 160}deg) scale(1)`, offset: 0.45, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' },
        { opacity: 0, transform: `${at(side * size * 1.1, -rise * 0.15)} rotate(${45 + side * 300}deg) scale(0.3)` },
      ], 560);
    });
  };

  const fall = async () => {
    // The page may have moved, or the panel been opened, since it came.
    const now = findHome();
    back();
    home = now;
    leave();
    const box = home?.box.getBoundingClientRect();
    // It goes in behind the box's upper edge, and gets small enough for it on the way.
    const rim = box ? box.top + 2 : H;
    drop.style.height = px(rim);
    const small = box ? Math.min(1, Math.max(0.5, (box.height * 1.15) / size)) : 1;
    const [toX, toY] = [(home?.x ?? x) - x, rim - y + size * small * 0.62];
    // A hop as it lets go.
    const hop = size * -0.3;
    const [upMs, downMs] = [150, Math.max(300, Math.min(560, 23 * Math.sqrt(Math.max(0, toY - hop))))];

    turnTo(wow, happy, 0);
    play(says, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.6)' }], 150, 0, 'ease-in');
    // Up and away, and out of the way of the sun or the moon on its way to the switch.
    play(chute, [{ opacity: 1, transform: 'none' }, { opacity: 0.9, offset: 0.3 }, { opacity: 0, transform: `${at(size * -1.3, size * -1.5)} rotate(-22deg) scale(0.8)` }], 430, 0, 'cubic-bezier(0.3, 0.2, 0.6, 1)');
    play(across, [{ transform: 'none' }, { transform: at(toX, 0) }], upMs + downMs, 0, 'ease-in-out');
    play(head, [{ transform: 'none' }, { transform: `rotate(40deg) scale(${(1 + (small - 1) * 0.2).toFixed(3)})`, offset: upMs / (upMs + downMs) }, { transform: `rotate(360deg) scale(${small.toFixed(3)})` }], upMs + downMs);
    await over(play(down, [{ transform: 'none', easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' }, { transform: at(0, hop), offset: upMs / (upMs + downMs), easing: 'cubic-bezier(0.55, 0.05, 0.95, 0.6)' }, { transform: at(0, toY) }], upMs + downMs));

    drop.remove();
    back();
    if (!home?.box.isConnected) return;
    // In it is: the box gives way and jumps, and Chiku looks out.
    home.box.animate([
      { translate: '0 0', scale: '1 1' },
      { translate: '0 6px', scale: '1.035 0.86', offset: 0.18 },
      { translate: '0 -7px', scale: '0.98 1.07', offset: 0.46 },
      { translate: '0 2px', scale: '1.012 0.965', offset: 0.72 },
      { translate: '0 0', scale: '1 1' },
    ], { duration: 520, easing: 'ease-in-out' });
    splash(home.x, rim);
    await over(home.face.animate([
      { opacity: 0, translate: '0 70%', scale: '0.4' },
      { opacity: 1, translate: '0 -22%', scale: '1.28', offset: 0.42 },
      { opacity: 1, translate: '0 6%', scale: '1.08 0.9', offset: 0.7 },
      { opacity: 1, scale: '1' },
    ], { duration: 540, easing: SOFT }));
  };

  return { leave, fall };
};
