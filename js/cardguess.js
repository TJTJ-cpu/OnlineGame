// Drink or Pass for two: take turns until all 52 cards are gone. See cardguess-core.js.
import { top } from './util.js';
import * as fd from './cardguess-core.js';

const on = () => true;

export function start(state, who) {
  const g = { mode: 'pass' };
  fd.setup(g, ['h', 'g'], who);
  return g;
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'fdguess') {
    if (!fd.guess(g, who, a.v, on)) return { skip: true };
  } else if (a.type === 'fdagain' && g.phase === 'done') {
    if (Date.now() - g.at < 900) return { skip: true };
    state.game = start(state, who);
  } else return { skip: true };
}

export const mount = fd.mount;

export function view(state, c) {
  const g = state.game;
  const name = (id) => (id === c.me ? 'You' : c.name(id));
  return `<div class="screen">${top('Drink or Pass', `${g.deck.length} left`)}${fd.screen(g, name, c.me, on)}</div>`;
}
