// Line Up (group): everyone gets secret numbers on a scale, describes them out loud,
// then the whole room plays them lowest first. One team, 3 lives. See lineup-core.js.
import { act } from './util.js';
import { onlineIds, present, nm, colorOf, tooSoon, gtop, spectator } from './party.js';
import * as lu from './lineup-core.js';

export const MIN = 3;

// Fewer cards each in bigger groups, so a level never has more than about 12 cards.
const levelsFor = (n) => (n <= 4 ? [1, 2, 3] : n <= 6 ? [1, 2] : [1, 1]);

export function start(state) {
  const ids = onlineIds(state);
  const g = { mode: 'lu', levels: levelsFor(ids.length), level: 0, lives: lu.LIVES, cleared: 0 };
  lu.deal(state, g, ids);
  return g;
}

// Someone left: set their cards aside so the others aren't stuck waiting.
export function recheck(state) {
  const g = state.game;
  if (g.phase !== 'play') return;
  for (const id of g.ids) if (!present(state, [id]).length) lu.drop(g, id);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'luplay') {
    if (!lu.play(g, who, a.v)) return { skip: true };
  } else if (a.type === 'lunext' && g.phase === 'clear') {
    if (tooSoon(g)) return { skip: true };
    lu.next(g);
    lu.deal(state, g, onlineIds(state));
  } else if (a.type === 'luagain' && (g.phase === 'win' || g.phase === 'over')) {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state);
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const name = (id) => (id === c.me ? 'You' : nm(state, id));
  const color = (id) => colorOf(state, id);
  const head = `${gtop('Line Up')}${lu.head(g)}`;

  if (g.phase !== 'play') {
    const end = g.phase !== 'clear';
    return `<div class="screen">${head}
      ${lu.result(g, name, color)}
      <div class="grow"></div>
      ${end ? `<button class="primary" data-a="${act('luagain')}">Play again</button>
        <button class="link" data-a="${act('lobby')}">Back to lobby</button>`
        : `<button class="primary" data-a="${act('lunext')}">Next level ▶</button>`}
    </div>`;
  }

  return `<div class="screen">${head}
    ${lu.scaleLine(g)}
    ${g.pile.length ? '' : `<p class="hint center-text">${lu.HOW}</p>`}
    ${lu.slip(g, name)}
    ${lu.pile(g, name, color)}
    ${lu.holding(g, name)}
    <div class="grow"></div>
    ${g.ids.includes(c.me) ? lu.hand(g, c.me, 'luplay') : spectator('This level started before you joined. You’re in from the next one!')}
  </div>`;
}
