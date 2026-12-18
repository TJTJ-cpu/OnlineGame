// Liar's Dice (吹牛) for the group: see dice-core.js for the rules.
import { act } from './util.js';
import { onlineIds, present, nm, tooSoon, gtop, spectator } from './party.js';
import * as ld from './dice-core.js';

export const MIN = 2;

export function start(state, who, keep = {}) {
  const g = { mode: 'ld', wild: keep.wild, lose: keep.lose };
  ld.setup(g, onlineIds(state));
  return g;
}

const isOn = (state) => (id) => present(state, [id]).length > 0;

// Whoever's turn it is left the room: skip to the next player who's still here.
export function recheck(state) {
  const g = state.game;
  if (g.phase === 'bid' && !isOn(state)(g.turn)) g.turn = ld.nextAfter(g, g.turn, isOn(state));
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'ldset') {
    if (!ld.set(g, a)) return { skip: true };
  } else if (a.type === 'ldstart' && g.phase === 'setup') {
    if (tooSoon(g)) return { skip: true };
    ld.setup(g, onlineIds(state));   // everyone here now gets a seat
    ld.newRound(g, onlineIds(state));
  } else if (a.type === 'ldbid') {
    if (!ld.bid(g, who, a, isOn(state))) return { skip: true };
  } else if (a.type === 'ldopen') {
    if (!ld.open(g, who)) return { skip: true };
  } else if (a.type === 'ldnext' && g.phase === 'reveal') {
    if (tooSoon(g)) return { skip: true };
    if (!ld.after(g)) { ld.newRound(g, onlineIds(state)); recheck(state); }
  } else if (a.type === 'ldagain' && g.phase === 'done') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state, who, g);
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const name = (id) => (id === c.me ? 'You' : nm(state, id));
  const head = gtop('Liar’s Dice 吹牛', g.lose === 'die' && g.dice && g.dice[c.me] != null && g.phase !== 'setup' ? `${g.dice[c.me]}🎲` : '');

  if (g.phase === 'setup') {
    return `<div class="screen">${head}${ld.setupHtml(g)}
      <div class="grow"></div>
      <button class="primary" data-a="${act('ldstart')}">🎲 Roll!</button>
    </div>`;
  }

  if (g.phase === 'done') {
    return `<div class="screen">${head}
      <div class="center-block grow-center"><div class="kicker">Last one with dice</div>
      <div class="huge">🏆</div><p class="big-msg">${g.champ === c.me ? 'You win!' : `${nm(state, g.champ)} wins!`}</p></div>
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

  const playing = g.ids.includes(c.me);
  const mine = g.turn === c.me;
  const out = g.lose === 'die' && g.dice[c.me] === 0;
  return `<div class="screen">${head}
    ${ld.bidHtml(g, name)}
    ${ld.logHtml(g, name)}
    ${ld.table(g, name, c.me)}
    ${playing ? `<p class="label center-text">Your dice</p>${ld.myDice(g, c.me)}` : ''}
    <div class="grow"></div>
    ${!playing ? spectator(out ? 'You’re out of dice. Watch the others bluff!' : 'This round started before you joined. You’re in from the next one!')
      : mine ? `<div class="turn me">Your turn: say your bid out loud, then tap it</div>${ld.picker(g)}`
      : `<div class="waiting">Waiting for ${nm(state, g.turn)} to bid or call 开…</div>`}
  </div>`;
}

export function mount(state, root, c) {
  const g = state.game;
  if (g.phase === 'bid' && g.turn === c.me) ld.mountPicker(g, root, c.dispatch);
}
