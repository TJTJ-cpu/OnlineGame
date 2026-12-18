// Line Up (team): both of you get secret numbers on a scale, describe them out loud,
// then play them lowest first. 4 levels (1, 2, 3, then 4 cards each), 3 lives. See lineup-core.js.
import { act, top } from './util.js';
import * as lu from './lineup-core.js';

export const LEVELS = [1, 2, 3, 4];
const COLOR = { h: '#ff5c8a', g: '#4cc9f0' };
const color = (id) => COLOR[id] || '#fff';

export function start(state) {
  state.scores.lineup ||= { rounds: 0, best: null, last: null };
  const g = { mode: 'lineup', levels: LEVELS, level: 0, lives: lu.LIVES, cleared: 0 };
  lu.deal(state, g, ['h', 'g']);
  return g;
}

function record(state, g) {
  const s = (state.scores.lineup ||= { rounds: 0, best: null, last: null });
  s.rounds++;
  s.last = g.cleared;
  s.best = Math.max(s.best ?? 0, g.cleared);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'luplay') {
    if (!lu.play(g, who, a.v)) return { skip: true };
    if (g.phase === 'win' || g.phase === 'over') record(state, g);
  } else if (a.type === 'lunext') {
    if (!lu.next(g)) return { skip: true };
    lu.deal(state, g, ['h', 'g']);
  } else if (a.type === 'luagain' && (g.phase === 'win' || g.phase === 'over')) {
    state.game = start(state);
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const name = (id) => (id === c.me ? 'You' : c.name(id));
  const head = `${top('Line Up')}${lu.head(g)}`;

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
    ${lu.hand(g, c.me, 'luplay')}
  </div>`;
}
