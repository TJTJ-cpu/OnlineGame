// Ride the Bus for the group: take turns around the circle guessing 4 cards in a row. See bus-core.js.
import { act } from './util.js';
import { onlineIds, present, nm, tooSoon, gtop } from './party.js';
import * as rb from './bus-core.js';

export const MIN = 2;

export function start(state, who) {
  const g = { mode: 'rb' };
  rb.setup(g, onlineIds(state), who);
  return g;
}

const isOn = (state) => (id) => present(state, [id]).length > 0;

export function join(state, id) {
  const g = state.game;
  if (!g.order.includes(id)) g.order.push(id);
}

// Whoever's turn it is left mid-guess: start the next player's turn fresh.
export function recheck(state) {
  const g = state.game;
  rb.fix(g, isOn(state));
}

export function apply(state, a, who) {
  const g = state.game;
  const on = isOn(state);
  if (a.type === 'rbguess') {
    if (!rb.guess(g, who, a.v, on)) return { skip: true };
  } else if (a.type === 'rbretry') {
    if (tooSoon(g) || !rb.retry(g)) return { skip: true };
  } else if (a.type === 'rbpass' && g.phase === 'result') {
    if (tooSoon(g)) return { skip: true };
    rb.pass(g, on);
  } else if (a.type === 'rbskip' && g.phase === 'guess') {
    rb.pass(g, on);
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const on = isOn(state);
  const name = (id) => (id === c.me ? 'You' : nm(state, id));
  const who = rb.player(g, on);
  const skip = g.phase === 'guess' && who !== c.me
    ? `<button class="link" data-a="${act('rbskip')}" data-confirm="Skip ${nm(state, who)}’s turn?">Skip their turn</button>` : '';
  return `<div class="screen">${gtop('Ride the Bus', `${g.deck.length} left`)}${rb.screen(g, name, c.me, on)}${skip}</div>`;
}
