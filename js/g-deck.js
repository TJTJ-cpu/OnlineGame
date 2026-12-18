// Deck of Cards: a shared 52-card deck (no Jokers) for making up your own games.
// Tap to reveal the next card. Shuffle what's left, or reset all 52. Anyone draws, or take turns.
import { act, shuffle } from './util.js';
import { newDeck, cardFace, cardBack, miniCard } from './cards.js';
import { onlineIds, present, nm, gtop } from './party.js';

export const MIN = 1;

export function start(state) {
  return { mode: 'dk', deck: newDeck(), drawn: [], turns: false, order: onlineIds(state), turn: 0 };
}

function current(state, g) {
  for (let k = 0; k < g.order.length; k++) {
    const i = (g.turn + k) % g.order.length;
    if (present(state, [g.order[i]]).length) return i;
  }
  return g.turn % g.order.length;
}

export function join(state, id) {
  const g = state.game;
  if (!g.order.includes(id)) g.order.push(id);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'ddraw' && g.deck.length) {
    if (g.turns && g.order[current(state, g)] !== who) return { skip: true };
    if (g.drawn[0] && g.drawn[0].by === who && Date.now() - (g.drewAt || 0) < 400) return { skip: true };   // a double tap
    g.drawn.unshift({ c: g.deck.pop(), by: who });
    g.note = null;
    if (g.turns) g.turn = (current(state, g) + 1) % g.order.length;
    g.drewAt = Date.now();
  } else if (a.type === 'dshuffle') {
    shuffle(g.deck);
    g.note = `🔀 ${g.deck.length} cards shuffled`;
  } else if (a.type === 'dreset') {
    g.deck = newDeck();
    g.drawn = [];
    g.note = '↺ All 52 cards back in, shuffled';
  } else if (a.type === 'dmode') {
    g.turns = !!a.turns;
    g.turn = 0;
  } else if (a.type === 'dskip' && g.turns) {
    g.turn = (current(state, g) + 1) % g.order.length;
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;
  const last = g.drawn[0];
  const turnId = g.order[current(state, g)];
  const mayDraw = g.deck.length > 0 && (!g.turns || turnId === c.me);

  let face;
  if (!g.deck.length && !last) face = cardBack('Empty');
  else if (last) face = cardFace(last.c);
  else face = cardBack('Tap to draw');

  const status = g.turns
    ? (turnId === c.me ? '<div class="turn me">🔄 Your turn: tap the deck</div>'
      : `<div class="turn">🔄 ${nm(state, turnId)}’s turn</div>`)
    : '';

  return `<div class="screen">${gtop('Deck of Cards', `${g.deck.length}/52`)}
    <div class="seg two">
      <button class="${g.turns ? '' : 'on'}" data-a="${act('dmode', { turns: false })}">🙌 Anyone draws</button>
      <button class="${g.turns ? 'on' : ''}" data-a="${act('dmode', { turns: true })}">🔄 Take turns</button>
    </div>
    ${status}
    <button class="deck-tap" ${mayDraw ? `data-a="${act('ddraw')}"` : 'disabled'}>${face}</button>
    <p class="last">${last ? `Drawn by ${nm(state, last.by)} · ` : ''}Cards left <b>${g.deck.length}/52</b>${g.deck.length ? '' : ' · Deck empty, tap Reset'}</p>
    ${g.note ? `<p class="note">${g.note}</p>` : ''}
    <div class="choices">
      <button data-a="${act('dshuffle')}" ${g.deck.length > 1 ? '' : 'disabled'}>🔀 Shuffle</button>
      <button data-a="${act('dreset')}" data-confirm="Put all 52 cards back and shuffle?">↺ Reset</button>
    </div>
    ${g.turns && turnId !== c.me ? `<button class="link" data-a="${act('dskip')}">Skip ${nm(state, turnId)}’s turn</button>` : ''}
    ${g.drawn.length > 1 ? `<div><p class="kicker">Drawn (${g.drawn.length})</p><div class="history">${g.drawn.map((d) => miniCard(d.c)).join('')}</div></div>` : ''}
  </div>`;
}
