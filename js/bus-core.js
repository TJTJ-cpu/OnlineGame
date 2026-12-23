// Ride the Bus, shared by Us Two and Us All. On your turn, guess 4 cards in a row:
//   1. red or black   2. higher or lower than card 1   3. inside or outside cards 1 and 2   4. the suit
// A wrong guess = drink (1-4 sips, by how far you got), then try again or pass to the next player.
// Get all 4 right and you hand out 4 sips. Ties (same number) count as wrong. Aces are high.
import { act } from './util.js';
import { newDeck, rankOf, suitOf, cardFace, cardBack } from './cards.js';

const VAL = { A: 14, K: 13, Q: 12, J: 11 };
const val = (c) => VAL[rankOf(c)] || Number(rankOf(c));
const isRed = (c) => suitOf(c) === '♥' || suitOf(c) === '♦';

export const STAGES = [
  { q: 'Red or black?', opts: [['red', '🟥 Red'], ['black', '⬛ Black']] },
  { q: 'Higher or lower?', opts: [['higher', '⬆️ Higher'], ['lower', '⬇️ Lower']] },
  { q: 'Inside or outside?', opts: [['inside', '🎯 Inside'], ['outside', '↔️ Outside']] },
  { q: 'Which suit?', opts: [['♥', '♥ Hearts'], ['♦', '♦ Diamonds'], ['♠', '♠ Spades'], ['♣', '♣ Clubs']] },
];
const SAID = { red: 'red', black: 'black', higher: 'higher', lower: 'lower', inside: 'inside', outside: 'outside', '♥': 'hearts ♥', '♦': 'diamonds ♦', '♠': 'spades ♠', '♣': 'clubs ♣' };

export function setup(g, ids, first) {
  g.order = [...ids];
  g.turn = Math.max(0, g.order.indexOf(first));
  g.deck = newDeck();
  g.sips = {};
  g.clears = {};
  fresh(g);
}

function fresh(g) {
  g.cards = [];
  g.last = null;
  g.phase = 'guess';
  g.at = Date.now();
}

// Whose turn it is: the next player in the circle who is still here.
export function current(g, on) {
  for (let k = 0; k < g.order.length; k++) {
    const i = (g.turn + k) % g.order.length;
    if (on(g.order[i])) return i;
  }
  return g.turn % g.order.length;
}
export const player = (g, on) => g.order[current(g, on)];

function draw(g) {
  if (!g.deck.length) g.deck = newDeck().filter((c) => !g.cards.includes(c));   // reshuffle, minus the cards on the table
  return g.deck.pop();
}

function right(g, guess, c) {
  const [a, b] = g.cards;
  switch (g.cards.length) {
    case 0: return guess === (isRed(c) ? 'red' : 'black');
    case 1: return guess === 'higher' ? val(c) > val(a) : val(c) < val(a);
    case 2: {
      const lo = Math.min(val(a), val(b)), hi = Math.max(val(a), val(b)), v = val(c);
      return guess === 'inside' ? v > lo && v < hi : v < lo || v > hi;
    }
    default: return guess === suitOf(c);
  }
}

export function guess(g, who, choice, on) {
  const stage = g.cards.length;
  if (g.phase !== 'guess' || player(g, on) !== who || stage > 3 || !STAGES[stage].opts.some(([v]) => v === choice)) return false;
  if (!stage) g.by = who;
  const c = draw(g);
  const ok = right(g, choice, c);
  g.cards.push(c);
  g.last = { ok, choice, stage };
  g.at = Date.now();
  if (!ok) { g.sips[who] = (g.sips[who] || 0) + stage + 1; g.phase = 'result'; }
  else if (stage === 3) { g.clears[who] = (g.clears[who] || 0) + 1; g.phase = 'result'; }
  return true;
}

// The player whose cards these are left mid-turn: the next player starts fresh.
export function fix(g, on) {
  if (g.phase === 'guess' && g.cards.length && player(g, on) !== g.by) { g.turn = current(g, on); fresh(g); return true; }
  return false;
}

export function retry(g) {
  if (g.phase !== 'result' || g.last.ok) return false;
  fresh(g);
  return true;
}

export function pass(g, on) {
  g.turn = (current(g, on) + 1) % g.order.length;
  fresh(g);
}

// ---------- screen

const row = (g) => `<div class="rb-row">${[0, 1, 2, 3].map((i) =>
  `<div class="rb-slot${g.cards[i] && i === g.cards.length - 1 && g.last ? (g.last.ok ? ' ok' : ' bad') : ''}">${g.cards[i] ? cardFace(g.cards[i]) : cardBack(i + 1)}</div>`).join('')}</div>`;

// What the current guess means, using the cards on the table.
export function hint(g) {
  const [a, b] = g.cards;
  const label = (c) => rankOf(c) + suitOf(c);
  switch (g.cards.length) {
    case 0: return 'Red is ♥ or ♦. Black is ♠ or ♣.';
    case 1: return `Compared with <b>${label(a)}</b>. The same number is wrong. Aces are highest.`;
    case 2: {
      const [lo, hi] = val(a) <= val(b) ? [a, b] : [b, a];
      const L = rankOf(lo), H = rankOf(hi);
      if (val(hi) - val(lo) < 2) return `Nothing fits between <b>${L}</b> and <b>${H}</b>, so outside is the only way to win.`;
      const out = [val(lo) > 2 ? `below ${L}` : '', val(hi) < 14 ? `above ${H}` : ''].filter(Boolean).join(' or ');
      return `<b>Inside</b> = between ${L} and ${H}. ${out ? `<b>Outside</b> = ${out}.` : 'Nothing is outside, so say inside!'} Another ${L} or ${H} is wrong.`;
    }
    default: return `Suits you already have: <b>${g.cards.map(suitOf).join(' ')}</b>`;
  }
}

function lastLine(g) {
  if (!g.last) return '<p class="note">&nbsp;</p>';
  const c = g.cards[g.cards.length - 1];
  const tie = !g.last.ok && g.last.stage > 0 && g.last.stage < 3 && g.cards.slice(0, -1).some((x) => val(x) === val(c));
  return `<p class="note">${g.last.ok ? '✅' : '❌'} Said ${SAID[g.last.choice]}, it was <b>${rankOf(c)}${suitOf(c)}</b>${tie ? ' (a tie counts as wrong)' : ''}</p>`;
}

function tallyLine(g, name) {
  const ids = g.order.filter((id) => g.sips[id] || g.clears[id]);
  if (!ids.length) return '';
  return `<div class="ld-log">${ids.map((id) => `<span class="pill">${name(id)} 🍺${g.sips[id] || 0}${g.clears[id] ? ` 🏆${g.clears[id]}` : ''}</span>`).join('')}</div>`;
}

// name(id) gives the display name ('You' for this phone), me = this phone's id, on(id) = still in the room.
export function screen(g, name, me, on) {
  const who = g.phase === 'result' ? g.by : player(g, on);
  const mine = who === me;
  const stage = g.cards.length;

  if (g.phase === 'result') {
    const n = g.last.stage + 1;
    const verdict = g.last.ok
      ? `<div class="verdict good">🏆 ${name(who)} cleared all 4!</div><p class="drink">${name(who)} ${mine ? 'hand' : 'hands'} out 4 sips 🍻</p>`
      : `<div class="verdict bad">❌ Wrong on card ${n}</div><p class="drink">🍺 ${name(who)} ${mine ? 'drink' : 'drinks'} ${n} sip${n > 1 ? 's' : ''}!</p>`;
    return `${row(g)}${lastLine(g)}${verdict}
      <div class="grow"></div>
      ${tallyLine(g, name)}
      ${g.last.ok ? '' : `<button data-a="${act('rbretry')}">🔁 ${name(who)} ${mine ? 'try' : 'tries'} again</button>`}
      <button class="primary" data-a="${act('rbpass')}">Next player ▶</button>`;
  }

  const s = STAGES[stage];
  const turn = mine ? '<div class="turn me">🚌 Your turn: make your guess</div>' : `<div class="turn">🚌 ${name(who)}’s turn</div>`;
  const opts = mine
    ? `<div class="choices${s.opts.length > 2 ? ' four' : ''}">${s.opts.map(([v, l]) => `<button class="big choice" data-a="${act('rbguess', { v })}">${l}</button>`).join('')}</div>`
    : `<div class="waiting">Waiting for ${name(who)} to guess…</div>`;
  return `${turn}${row(g)}${lastLine(g)}
    <div class="question small">Card ${stage + 1}: ${s.q}</div>
    <p class="hint center-text">${hint(g)}</p>
    <div class="grow"></div>
    ${tallyLine(g, name)}
    ${opts}`;
}
