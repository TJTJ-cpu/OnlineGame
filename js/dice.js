// Liar's Dice (吹牛) for two: see dice-core.js for the rules.
import { act, top } from './util.js';
import * as ld from './dice-core.js';

const on = () => true;

export function start(state, who, keep = {}) {
  state.scores.dice ||= { h: 0, g: 0 };
  const g = { mode: 'dice', wild: keep.wild, lose: keep.lose };
  ld.setup(g, [who, who === 'h' ? 'g' : 'h']);
  return g;
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'ldset') {
    if (!ld.set(g, a)) return { skip: true };
  } else if (a.type === 'ldstart' && g.phase === 'setup') {
    ld.newRound(g, ['h', 'g']);
  } else if (a.type === 'ldbid') {
    if (!ld.bid(g, who, a, on)) return { skip: true };
  } else if (a.type === 'ldopen') {
    if (!ld.open(g, who)) return { skip: true };
    state.scores.dice[g.result.winner]++;
  } else if (a.type === 'ldnext' && g.phase === 'reveal') {
    if (!ld.after(g)) ld.newRound(g, ['h', 'g']);
  } else if (a.type === 'ldagain' && g.phase === 'done') {
    state.game = start(state, g.champ, g);
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const name = (id) => (id === c.me ? 'You' : c.name(id));
  const right = g.lose === 'die' && g.phase !== 'setup' ? `${g.dice[c.me]}🎲 vs ${g.dice[c.other]}🎲` : '';
  const head = top('Liar’s Dice 吹牛', right);

  if (g.phase === 'setup') {
    return `<div class="screen">${head}${ld.setupHtml(g)}
      <div class="grow"></div>
      <button class="primary" data-a="${act('ldstart')}">🎲 Roll!</button>
    </div>`;
  }

  if (g.phase === 'done') {
    return `<div class="screen">${head}
      <div class="center-block grow-center"><div class="kicker">Last one with dice</div>
      <div class="huge">🏆</div><p class="big-msg">${g.champ === c.me ? 'You win!' : `${c.name(g.champ)} wins!`}</p></div>
      <button class="primary" data-a="${act('ldagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  if (g.phase === 'reveal') {
    return `<div class="screen">${head}${ld.revealHtml(g, name)}
      <div class="grow"></div>
      <button class="primary" data-a="${act('ldnext')}">${g.lose === 'die' && g.seats.filter((id) => g.dice[id] > 0).length <= 1 ? 'See winner' : 'Next round 🎲'}</button>
    </div>`;
  }

  const mine = g.turn === c.me;
  return `<div class="screen">${head}
    ${ld.bidHtml(g, name)}
    ${ld.logHtml(g, name)}
    ${ld.table(g, name, c.me)}
    <p class="label center-text">Your dice</p>
    ${ld.myDice(g, c.me)}
    <div class="grow"></div>
    ${mine ? `<div class="turn me">Your turn: say your bid out loud, then tap it</div>${ld.picker(g)}`
      : `<div class="waiting">Waiting for ${c.name(g.turn)} to bid or call 开…</div>`}
  </div>`;
}

export function mount(state, root, c) {
  const g = state.game;
  if (g.phase === 'bid' && g.turn === c.me) ld.mountPicker(g, root, c.dispatch);
}
