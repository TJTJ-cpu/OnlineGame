// Drink or Pass for the group: go around the circle until all 52 cards are gone. See cardguess-core.js.
import { act } from './util.js';
import { onlineIds, present, nm, tooSoon, gtop } from './party.js';
import * as fd from './cardguess-core.js';

export const MIN = 2;

export function start(state, who) {
  const g = { mode: 'dp' };
  fd.setup(g, onlineIds(state), who);
  return g;
}

const isOn = (state) => (id) => present(state, [id]).length > 0;

export function join(state, id) {
  const g = state.game;
  if (!g.order.includes(id)) g.order.push(id);
}

export function recheck(state) { fd.fix(state.game, isOn(state)); }

export function apply(state, a, who) {
  const g = state.game;
  const on = isOn(state);
  if (a.type === 'fdguess') {
    if (!fd.guess(g, who, a.v, on)) return { skip: true };
  } else if (a.type === 'fdskip' && g.phase === 'guess' && a.id === fd.player(g, on)) {
    fd.pass(g, on);   // the next player gets the same question
  } else if (a.type === 'fdagain' && g.phase === 'done') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state, who);
  } else return { skip: true };
}

export const mount = fd.mount;

export function view(state, c) {
  const g = state.game;
  const on = isOn(state);
  const name = (id) => (id === c.me ? 'You' : nm(state, id));
  const who = fd.player(g, on);
  const skip = g.phase === 'guess' && who !== c.me
    ? `<button class="link" data-a="${act('fdskip', { id: who })}" data-confirm="Skip ${nm(state, who)}’s turn?">Skip their turn</button>` : '';
  return `<div class="screen">${gtop('Drink or Pass', `${g.deck.length} left`)}${fd.screen(g, name, c.me, on)}${skip}</div>`;
}
