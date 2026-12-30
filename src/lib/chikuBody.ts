// Chiku from head to feet, as a string of HTML: in the theme change
// (lib/chikuDrop.ts) and on the page (components/ChikuGuide.tsx). The head is
// drawn in ui/AiFace.tsx (AiFaceInks) and is 24 wide and high; the rest is drawn
// here to the same measure, down to its feet at FEET. Each part is a layer of its
// own that only moves, turns or fades ("Chiku's body" in index.css).

/** How far below the top of its head it stands, in heads. */
export const FEET = 36.5 / 24;

const RED = 'url(#ai-face-hood) #c8331f';
const PAD = '#ffc1ad';
const mirrored = (art: string) => `<g transform="matrix(-1 0 0 1 24 0)">${art}</g>`;
const LEG = `<path fill="none" stroke="#b32a18" stroke-width="3.6" stroke-linecap="round" d="M9 29.5L7.8 33"/><ellipse cx="7.2" cy="34.3" rx="2.7" ry="2.25" fill="${RED}"/><ellipse cx="7.1" cy="34.9" rx="1.25" ry="0.85" fill="${PAD}"/><g fill="${PAD}"><circle cx="5.5" cy="33.7" r="0.44"/><circle cx="7.1" cy="33.2" r="0.48"/><circle cx="8.7" cy="33.7" r="0.44"/></g>`;
const ARM = `<path fill="none" stroke="#c23220" stroke-width="3.3" stroke-linecap="round" d="M7.5 22.5C2.6 20.6 0 15.5 0.5 9.5"/><circle cx="0.6" cy="8.7" r="2.35" fill="${RED}"/><ellipse cx="0.7" cy="9.2" rx="1.05" ry="0.9" fill="${PAD}"/>`;
const TRUNK = `<path fill="${RED}" d="M12 18.5C16.9 18.5 18.2 23.5 18 27C17.8 30.8 15.4 32.2 12 32.2S6.2 30.8 6 27C5.8 23.5 7.1 18.5 12 18.5Z"/><ellipse cx="12" cy="22.6" rx="5.6" ry="2" fill="#4a0a08" opacity="0.4"/><ellipse cx="12" cy="27.6" rx="3.7" ry="3.7" fill="url(#ai-face-skin) #ffefe4"/>`;
const part = (name: string, art: string) => `<b class="is-${name}"><svg viewBox="0 0 24 24">${art}</svg></b>`;
const headPart = (name: string) => part(name, `<use href="#chiku-${name}"/>`);
export const FACES = ['calm', 'yawn', 'asleep', 'wow', 'happy'] as const;
export type Face = (typeof FACES)[number];
export const CHIKU = `<div class="chiku">${part('leg', LEG)}${part('leg', mirrored(LEG))}${part('trunk', TRUNK)}${part('arm', ARM)}${part('arm', mirrored(ARM))}<div class="chiku__head"><i class="chiku__lamp"></i>${headPart('antenna')}${headPart('hood')}<div class="chiku__look">${FACES.map(headPart).join('')}</div></div></div>`;
