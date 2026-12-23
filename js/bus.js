// Ride the Bus for two: take turns guessing 4 cards in a row. See bus-core.js.
import { top } from './util.js';
import * as rb from './bus-core.js';

const on = () => true;

export function start(state, who) {
  const g = { mode: 'bus' };
  rb.setup(g, ['h', 'g'], who);
  return g;
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'rbguess') {
    if (!rb.guess(g, who, a.v, on)) return { skip: true };
  } else if (a.type === 'rbretry') {
    if (Date.now() - g.at < 900 || !rb.retry(g)) return { skip: true };
  } else if (a.type === 'rbpass' && g.phase === 'result') {
    if (Date.now() - g.at < 900) return { skip: true };
    rb.pass(g, on);
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const name = (id) => (id === c.me ? 'You' : c.name(id));
  return `<div class="screen">${top('Ride the Bus', `${g.deck.length} left`)}${rb.screen(g, name, c.me, on)}</div>`;
}
