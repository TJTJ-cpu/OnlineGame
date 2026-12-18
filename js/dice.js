// Liar's Dice (吹牛) for two: the phones are your cups, you bid out loud. See dice-core.js.
import { act, top } from './util.js';
import * as ld from './dice-core.js';

export function start() {
  const g = { mode: 'dice' };
  ld.newRound(g, ['h', 'g']);
  return g;
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'ldreveal') {
    if (!ld.reveal(g, who)) return { skip: true };
  } else if (a.type === 'ldroll' && g.phase === 'reveal') {
    ld.newRound(g, ['h', 'g']);
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const name = (id) => (id === c.me ? 'You' : c.name(id));
  const head = top('Liar’s Dice 吹牛', `Round ${g.n}`);

  if (g.phase === 'reveal') {
    return `<div class="screen">${head}${ld.revealHtml(g, name)}
      <div class="grow"></div>
      <button class="primary" data-a="${act('ldroll')}">🎲 Roll again</button>
    </div>`;
  }

  return `<div class="screen">${head}
    <p class="hint center-text">${ld.HOW}</p>
    ${ld.table(g, name)}
    <p class="label center-text">Your dice</p>
    ${ld.myDice(g, c.me)}
    <div class="grow"></div>
    ${ld.revealBtn()}
  </div>`;
}

export function mount(state, root) {
  if (state.game.phase === 'reveal') ld.mountReveal(root);
}
