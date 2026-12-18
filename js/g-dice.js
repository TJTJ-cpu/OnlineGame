// Liar's Dice (吹牛) for the group: the phones are your cups, you bid out loud. See dice-core.js.
import { act } from './util.js';
import { onlineIds, nm, tooSoon, gtop, spectator } from './party.js';
import * as ld from './dice-core.js';

export const MIN = 2;

export function start(state) {
  const g = { mode: 'ld' };
  ld.newRound(g, onlineIds(state));
  return g;
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'ldreveal') {
    if (!ld.reveal(g, who)) return { skip: true };
  } else if (a.type === 'ldroll' && g.phase === 'reveal') {
    if (tooSoon(g)) return { skip: true };
    ld.newRound(g, onlineIds(state));   // whoever is here now rolls, newcomers included
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const name = (id) => (id === c.me ? 'You' : nm(state, id));
  const head = gtop('Liar’s Dice 吹牛', `Round ${g.n}`);

  if (g.phase === 'reveal') {
    return `<div class="screen">${head}${ld.revealHtml(g, name)}
      <div class="grow"></div>
      <button class="primary" data-a="${act('ldroll')}">🎲 Roll again</button>
    </div>`;
  }

  const playing = g.ids.includes(c.me);
  return `<div class="screen">${head}
    <p class="hint center-text">${ld.HOW}</p>
    ${ld.table(g, name)}
    ${playing ? `<p class="label center-text">Your dice</p>${ld.myDice(g, c.me)}`
      : spectator('This round started before you joined. You’ll get dice on the next roll!')}
    <div class="grow"></div>
    ${ld.revealBtn()}
  </div>`;
}

export function mount(state, root) {
  if (state.game.phase === 'reveal') ld.mountReveal(root);
}
