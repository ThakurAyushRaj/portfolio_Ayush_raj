// Chiku in the theme change (lib/themeTransition.ts). While the sun and the moon
// change places it comes down through the sky, holding on to a parachute. In the
// evening it looks at the setting sun, yawns, its antenna lights up like a lamp,
// and it waves good night. In the morning it comes down asleep, wakes up as the
// sun rises, puts its lamp out and waves good morning. Then it lets go; and as
// the page comes out from under the sky it falls into the assistant's box, which
// jumps, and looks out of it again.
//
// Its box is where the assistant is at that moment: the button in the corner, or
// the question bar where that one has stepped aside, or what one writes in while
// the panel is open. With none in sight it falls out of the picture.
//
// Each part is a layer that only moves, turns or fades. Its head is drawn in
// ui/AiFace.tsx (AiFaceInks), and the rest of it here, to the same measure: the
// head is 24 wide and high. Styles: index.css, "Theme change".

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

// The parachute, 120 wide, over a head of 60 whose middle is at 104: five panels of cloth between six ribs, and three lines to the grip in each paw.
const RIBS = [5, 27, 49, 71, 93, 115];
const top = (rib: number) => 60 + (rib - 60) * 0.55;
const CLOTH = 'M5 48C5 20 29.75 2 60 2S115 20 115 48';
const CHUTE = `<svg class="sky__chute" viewBox="0 0 120 100"><defs><radialGradient id="chute-light" cx="0.32" cy="0.12" r="0.95"><stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="0.4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#4a0a1c" stop-opacity="0.5"/></radialGradient></defs><ellipse class="is-inside" cx="60" cy="46.5" rx="54" ry="6"/><path class="is-line" d="${RIBS.map((rib) => `M${rib} 47L${rib < 60 ? 31.5 : 88.5} 96`).join('')}"/><path class="is-grip" d="M28.5 96H34.5M85.5 96H91.5"/>${RIBS.slice(1)
  .map((right, i) => `<path class="is-${i % 2 ? 'pale' : 'red'}" d="M${RIBS[i]} 48C${RIBS[i]} 20 ${top(RIBS[i])} 2 60 2C${top(right)} 2 ${right} 20 ${right} 48Q${(RIBS[i] + right) / 2} 40 ${RIBS[i]} 48Z"/>`).join('')}<path fill="url(#chute-light)" d="${CLOTH}${[...RIBS].reverse().slice(1).map((rib) => `Q${rib + 11} 40 ${rib} 48`).join('')}Z"/></svg>`;

const RED = 'url(#ai-face-hood) #c8331f';
const PAD = '#ffc1ad';
const mirrored = (art: string) => `<g transform="matrix(-1 0 0 1 24 0)">${art}</g>`;
const LEG = `<path fill="none" stroke="#b32a18" stroke-width="3.6" stroke-linecap="round" d="M9 29.5L7.8 33"/><ellipse cx="7.2" cy="34.3" rx="2.7" ry="2.25" fill="${RED}"/><ellipse cx="7.1" cy="34.9" rx="1.25" ry="0.85" fill="${PAD}"/><g fill="${PAD}"><circle cx="5.5" cy="33.7" r="0.44"/><circle cx="7.1" cy="33.2" r="0.48"/><circle cx="8.7" cy="33.7" r="0.44"/></g>`;
const ARM = `<path fill="none" stroke="#c23220" stroke-width="3.3" stroke-linecap="round" d="M7.5 22.5C2.6 20.6 0 15.5 0.5 9.5"/><circle cx="0.6" cy="8.7" r="2.35" fill="${RED}"/><ellipse cx="0.7" cy="9.2" rx="1.05" ry="0.9" fill="${PAD}"/>`;
const TRUNK = `<path fill="${RED}" d="M12 18.5C16.9 18.5 18.2 23.5 18 27C17.8 30.8 15.4 32.2 12 32.2S6.2 30.8 6 27C5.8 23.5 7.1 18.5 12 18.5Z"/><ellipse cx="12" cy="22.6" rx="5.6" ry="2" fill="#4a0a08" opacity="0.4"/><ellipse cx="12" cy="27.6" rx="3.7" ry="3.7" fill="url(#ai-face-skin) #ffefe4"/>`;
const part = (name: string, art: string) => `<b class="is-${name}"><svg viewBox="0 0 24 24">${art}</svg></b>`;
const headPart = (name: string) => part(name, `<use href="#chiku-${name}"/>`);
const FACES = ['calm', 'yawn', 'asleep', 'wow', 'happy'] as const;
type Face = (typeof FACES)[number];
const CHIKU = `<div class="sky__body">${part('leg', LEG)}${part('leg', mirrored(LEG))}${part('trunk', TRUNK)}${part('arm', ARM)}${part('arm', mirrored(ARM))}<div class="sky__head"><i class="sky__lamp"></i>${headPart('antenna')}${headPart('hood')}<div class="sky__look">${FACES.map(headPart).join('')}</div></div></div>`;
const SPLASH = 9;
const GREETING = { day: 'Good morning!', night: 'Good night!' };

const SOFT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const play = (node: Element, frames: Keyframe[], duration: number, delay = 0, easing = 'linear') => node.animate(frames, { duration, delay, easing, fill: 'both' });
/** One movement through all of these, each at its time. */
const act = (node: Element, beats: [time: number, frame: Keyframe][], easing = 'ease-in-out') => {
  const [start, end] = [beats[0][0], beats[beats.length - 1][0]];
  return play(node, beats.map(([time, frame]) => ({ easing, ...frame, offset: (time - start) / (end - start) })), end - start, start);
};
/** To and fro, until something else is done with it. */
const dangle = (node: Element, turn: number, duration: number) => node.animate([{ transform: `rotate(${-turn}deg)` }, { transform: `rotate(${turn}deg)` }], { duration, easing: 'ease-in-out', direction: 'alternate', iterations: Infinity });
const turned = (degrees: number) => ({ transform: `rotate(${degrees}deg)` });
const over = (animation: Animation) => animation.finished.catch(() => undefined);
const at = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
const px = (n: number) => `${n.toFixed(1)}px`;

/**
 * Lets Chiku down into `sky`: from `from` to `there`, and at `speaks` it greets
 * the day or the night (ms from now). Its `parts` are hidden, for the caller to
 * show one after the other. `leave` empties its box on the page, and `fall` sends
 * it in; that is done once Chiku looks out of it again.
 */
export const dropChiku = (sky: HTMLElement, time: 'day' | 'night', { from, there, speaks }: { from: number; there: number; speaks: number }) => {
  const W = sky.clientWidth;
  const H = sky.clientHeight;
  const size = Math.max(88, Math.min(190, W * 0.26, H * 0.22));

  const drop = document.createElement('div');
  drop.className = `sky__drop is-${time}`;
  drop.style.setProperty('--face', px(size));
  drop.innerHTML = `<div class="sky__chiku"><div class="sky__swing">${CHUTE}<div><div>${CHIKU}</div></div></div></div><p class="sky__says">${GREETING[time]}</p>`;
  sky.append(drop);
  const find = (name: string) => drop.querySelector(`.sky__${name}`) as HTMLElement;
  const [chiku, swing, chute, across, down, body, head, lamp, look, says] = ['chiku', 'swing', 'chute', 'swing > div', 'swing > div > div', 'body', 'head', 'lamp', 'look', 'says'].map(find);
  const [legs, arms, [antenna]] = ['leg', 'arm', 'antenna'].map((name) => [...body.querySelectorAll(`.is-${name}`)]);

  const parts = [chute, ...body.children, says] as HTMLElement[];
  parts.forEach((node) => { node.style.visibility = 'hidden'; });

  // It hangs over its box, as far as the parachute has room there.
  let home = findHome();
  const edge = size + 8;
  const x = Math.min(Math.max(home?.x ?? W * 0.8, edge), W - edge);
  const y = Math.min(H * (W < 640 ? 0.32 : 0.42), (home?.box.getBoundingClientRect().top ?? H) - size * 1.2 - 40);
  chiku.style.left = px(x);
  chiku.style.top = px(y);
  // What it says hangs below it, whole on the screen.
  const half = says.offsetWidth / 2 + 10;
  const under = Math.min(Math.max(x, half), W - half);
  says.style.left = px(under);
  says.style.top = px(y + size * 1.14);
  says.style.setProperty('--tail', px(x - under));

  play(chiku, [{ transform: at(W * -0.05, -y - size * 1.2) }, { transform: 'none' }], there - from, from, 'cubic-bezier(0.25, 0.6, 0.35, 1)');
  play(swing, [16, -13, 9, -5, 2, 0].map(turned), there - from + 420, from, 'ease-in-out');
  /** Its faces one after the other, each from its time on. */
  const wear = (faces: [Face, number][]) => {
    const end = faces[faces.length - 1][1] + 1;
    FACES.forEach((name, i) => {
      const n = faces.findIndex(([face]) => face === name);
      const [on, off] = n < 0 ? [end, end] : [faces[n][1], faces[n + 1]?.[1] ?? Infinity];
      const times = [...new Set([0, on, off, end])].filter((t) => t <= end).sort((a, b) => a - b);
      act(look.children[i], times.map((t) => [t, { opacity: n >= 0 && t >= on && t < off ? 1 : 0 }]), 'step-end');
    });
  };
  // Its eyes are on the sun, and then on you.
  const aside = { transform: at(size * -0.045, size * 0.02) };
  const lit = { opacity: 1 }, dark = { opacity: 0 };
  if (time === 'night') {
    wear([['calm', 0], ['yawn', speaks - 520], ['happy', speaks]]);
    act(head, [[from, turned(-5)], [speaks - 560, turned(-5)], [speaks - 330, { transform: `${at(0, size * -0.03)} rotate(7deg)` }], [speaks - 60, turned(5)], [speaks + 160, turned(-4)], [speaks + 420, turned(3)], [speaks + 700, turned(0)]]);
    act(look, [[from, aside], [speaks - 600, aside], [speaks - 420, { transform: 'none' }]]);
    act(lamp, [[from, dark], [speaks - 420, dark], [speaks - 330, lit], [speaks - 270, { opacity: 0.25 }], [speaks - 120, lit]]);
  } else {
    wear([['asleep', 0], ['wow', speaks - 420], ['happy', speaks]]);
    act(head, [[from, { transform: `${at(size * 0.02, size * 0.04)} rotate(11deg)` }], [speaks - 900, { transform: `${at(size * 0.02, size * 0.05)} rotate(14deg)` }], [speaks - 440, { transform: `${at(size * 0.02, size * 0.04)} rotate(11deg)` }], [speaks - 320, { transform: `${at(0, size * -0.05)} rotate(-4deg)` }], [speaks - 60, turned(-4)], [speaks + 160, turned(4)], [speaks + 420, turned(-3)], [speaks + 700, turned(0)]]);
    act(look, [[speaks - 420, aside], [speaks - 160, aside], [speaks, { transform: 'none' }]]);
    act(lamp, [[from, lit], [speaks - 340, lit], [speaks - 160, dark]]);
    // Its sleep.
    [0, 1, 2].forEach((i) => {
      const z = document.createElement('i');
      z.className = 'sky__zz';
      z.textContent = 'z';
      down.append(z);
      play(z, [{ opacity: 0, transform: 'scale(0.4)' }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: `${at(size * 0.5, size * -0.62)} rotate(16deg) scale(1.25)` }], 700, from + 60 + i * 210);
    });
  }
  // It waves with the paw that is towards the middle.
  act(arms[0], [[speaks - 80, turned(0)], ...[-54, -24, -56, -26, -54].map((turn, i): [number, Keyframe] => [speaks + 60 + i * 125, turned(turn)]), [speaks + 720, turned(-34)]]);
  legs.forEach((leg, i) => dangle(leg, i ? -8 : 8, 520));
  dangle(antenna, 7, 430);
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
    const small = box ? Math.min(1, Math.max(0.4, (box.height * 0.95) / size)) : 1;
    const [toX, toY] = [(home?.x ?? x) - x, rim - y + size * small * 0.7];
    // A hop as it lets go.
    const hop = size * -0.3;
    const [upMs, downMs] = [150, Math.max(300, Math.min(560, 23 * Math.sqrt(Math.max(0, toY - hop))))];

    wear([['wow', 0]]);
    // With its arms in the air, and running on it.
    arms.forEach((arm, i) => dangle(arm, i ? -22 : 22, 90));
    legs.forEach((leg, i) => dangle(leg, i ? -30 : 30, 100));
    if (time === 'night') play(lamp, [lit, dark], 200);
    play(says, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.6)' }], 150, 0, 'ease-in');
    // Up and away, and out of the way of the sun or the moon on its way to the switch.
    play(chute, [{ opacity: 1, transform: 'none' }, { opacity: 0.9, offset: 0.3 }, { opacity: 0, transform: `${at(size * -1.3, size * -1.5)} rotate(-22deg) scale(0.8)` }], 430, 0, 'cubic-bezier(0.3, 0.2, 0.6, 1)');
    play(across, [{ transform: 'none' }, { transform: at(toX, 0) }], upMs + downMs, 0, 'ease-in-out');
    play(body, [{ transform: 'none' }, { transform: `rotate(40deg) scale(${(1 + (small - 1) * 0.2).toFixed(3)})`, offset: upMs / (upMs + downMs) }, { transform: `rotate(360deg) scale(${small.toFixed(3)})` }], upMs + downMs);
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

  return { parts, leave, fall };
};
