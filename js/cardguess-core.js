// Drink or Pass, shared by Us Two and Us All. Everyone plays through one 52-card deck together.
// The table shows the latest 4 cards, newest on the left. The questions go around the circle, one per
// player, each with a new card from the deck:
//   red or black  >  higher or lower than the newest card  >  inside or outside the newest two  > (repeat)
// Right = pass to the next player, who gets the next question. Wrong = drink and go again: same
// question, next card. Every card drawn goes on the table, right or wrong. The game ends when the
// deck is empty. Ties (same number) count as wrong. Aces are high.
import { act } from './util.js';
import { newDeck, rankOf, suitOf, cardFace } from './cards.js';

const VAL = { A: 14, K: 13, Q: 12, J: 11 };
const val = (c) => VAL[rankOf(c)] || Number(rankOf(c));
const isRed = (c) => suitOf(c) === '♥' || suitOf(c) === '♦';
const label = (c) => rankOf(c) + suitOf(c);

export const DECK = 52;
const SHOWN = 4;
export const STAGES = [
  { q: 'Red or black?', opts: [['red', '🟥 Red'], ['black', '⬛ Black']] },
  { q: 'Higher or lower?', opts: [['higher', '⬆️ Higher'], ['lower', '⬇️ Lower']] },
  { q: 'Inside or outside?', opts: [['inside', '🎯 Inside'], ['outside', '↔️ Outside']] },
];

export function setup(g, ids, first) {
  g.order = [...ids];
  g.turn = Math.max(0, g.order.indexOf(first));
  g.deck = newDeck();
  g.sips = {};
  g.last = null;    // the last card drawn: { who, c, choice, ok }
  g.table = [];     // the latest cards, newest first: { c, ok } (one extra, so it can slide off)
  g.stage = 0;      // which question is next
  g.rounds = 0;     // how many times all three questions have been answered
  g.phase = 'guess';
  newTurn(g);
}

function newTurn(g) {
  g.drinks = 0;     // this player's sips this turn
  g.by = null;      // set once they have guessed wrong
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

export function pass(g, on) {
  g.turn = (current(g, on) + 1) % g.order.length;
  newTurn(g);
}

// The next question. With 3, 6 or 9 players everyone would get the same question every time, so every
// second round skips red or black.
function nextStage(g, on) {
  if (++g.stage < STAGES.length) return;
  g.rounds++;
  g.stage = g.order.filter(on).length % 3 === 0 && g.rounds % 2 === 1 ? 1 : 0;
}

// The newest cards, which the current question compares with (none, one or two of them).
const refs = (g) => g.table.slice(0, g.stage).map((t) => t.c);

function right(g, guess, c) {
  const [a, b] = refs(g), v = val(c);
  if (g.stage === 0) return guess === (isRed(c) ? 'red' : 'black');
  if (g.stage === 1) return guess === 'higher' ? v > val(a) : v < val(a);
  const lo = Math.min(val(a), val(b)), hi = Math.max(val(a), val(b));
  return guess === 'inside' ? v > lo && v < hi : v < lo || v > hi;
}

export function guess(g, who, choice, on) {
  const s = STAGES[g.stage];
  if (g.phase !== 'guess' || player(g, on) !== who || !s || !s.opts.some(([v]) => v === choice)) return false;
  if (Date.now() - (g.at || 0) < 500) return false;   // a double tap would answer the next question too
  const c = g.deck.pop();
  const ok = right(g, choice, c);
  g.at = Date.now();
  g.last = { who, c, choice, ok };
  g.table = [{ c, ok }, ...g.table].slice(0, SHOWN + 1);
  if (ok) {
    nextStage(g, on);
    pass(g, on);
  } else {
    g.by = who;
    g.drinks++;
    g.sips[who] = (g.sips[who] || 0) + 1;
  }
  if (!g.deck.length) g.phase = 'done';
  return true;
}

// The player whose turn it was left after a wrong guess: the next player takes over the question.
export function fix(g, on) {
  if (g.phase !== 'guess' || !g.by || player(g, on) === g.by) return false;
  g.turn = current(g, on);
  newTurn(g);
  return true;
}

// ---------- screen

// The latest cards, newest on the left. Cards the current question doesn't use are dimmed.
const row = (g) => `<div class="fd-row">${Array.from({ length: SHOWN }, (_, i) => {
  const t = g.table[i];
  if (!t) return '<div class="fd-slot empty"></div>';
  const dim = g.phase === 'guess' && g.stage > 0 && i >= g.stage;
  return `<div class="fd-slot${i ? '' : t.ok ? ' new ok' : ' new bad'}${dim ? ' dim' : ''}">${cardFace(t.c)}</div>`;
}).join('')}${g.table[SHOWN] ? `<div class="fd-slot gone">${cardFace(g.table[SHOWN].c)}</div>` : ''}</div>`;

// Slide the cards along when a new one has just been drawn (not on every redraw).
let shown = null;   // cards drawn when this phone last drew the row
export function mount(state, root) {
  const n = DECK - state.game.deck.length;
  if (shown !== null && n === shown + 1) root.querySelector('.fd-row')?.classList.add('slide');
  shown = n;
}

// What the current guess means, using the cards on the table.
export function hint(g) {
  const [a, b] = refs(g);
  if (g.stage === 0) return 'Red is ♥ or ♦. Black is ♠ or ♣.';
  if (g.stage === 1) {
    if (val(a) === 14) return `Compared with <b>${label(a)}</b>. Nothing is higher than an Ace, so say lower!`;
    if (val(a) === 2) return `Compared with <b>${label(a)}</b>. Nothing is lower than a 2, so say higher!`;
    return `Compared with <b>${label(a)}</b>. Another ${rankOf(a)} is wrong. Aces are highest.`;
  }
  const [lo, hi] = val(a) <= val(b) ? [a, b] : [b, a];
  const L = rankOf(lo), H = rankOf(hi);
  if (val(hi) - val(lo) < 2) return `Nothing fits between <b>${L}</b> and <b>${H}</b>, so say outside!`;
  const out = [val(lo) > 2 ? `below ${L}` : '', val(hi) < 14 ? `above ${H}` : ''].filter(Boolean).join(' or ');
  return `<b>Inside</b> = between ${L} and ${H}. ${out ? `<b>Outside</b> = ${out}.` : 'Nothing is outside, so say inside!'} Another ${L} or ${H} is wrong.`;
}

// name(id) gives the display name ('You' for this phone), me = this phone's id.
function lastLine(g, name, me) {
  const l = g.last;
  if (!l) return '<p class="note">&nbsp;</p>';
  const said = `${name(l.who)} said ${l.choice}, it was <b>${label(l.c)}</b>.`;
  if (!l.ok) return `<p class="drink">❌ ${said} ${l.who === me ? 'Drink' : 'They drink'} and go again! 🍺</p>`;
  return `<p class="note">✅ ${said} Pass!</p>`;
}

const sipsLine = (g, name) => {
  const ids = g.order.filter((id) => g.sips[id]);
  return ids.length ? `<div class="ld-log">${ids.map((id) => `<span class="pill">${name(id)} 🍺${g.sips[id]}</span>`).join('')}</div>` : '';
};

export function screen(g, name, me, on) {
  const bar = `<div class="syncbar"><i style="width:${((DECK - g.deck.length) / DECK) * 100}%"></i></div>`;

  if (g.phase === 'done') {
    const rows = [...g.order].sort((a, b) => (g.sips[b] || 0) - (g.sips[a] || 0));
    const most = g.sips[rows[0]] || 0;
    return `${bar}
      ${row(g)}
      <div class="center-block"><div class="huge">🎉</div><p class="big-msg">You finished the deck!</p></div>
      ${lastLine(g, name, me)}
      <div class="scorecard">${rows.map((id) =>
        `<div class="sc-line"><span>${most && (g.sips[id] || 0) === most ? '🥴 ' : ''}${name(id)}</span><b>${g.sips[id] || 0} 🍺</b></div>`).join('')}</div>
      <div class="grow"></div>
      <button class="primary" data-a="${act('fdagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>`;
  }

  const who = player(g, on);
  const mine = who === me;
  const s = STAGES[g.stage];
  const drinks = g.drinks ? ` · 🍺${g.drinks} this turn` : '';
  return `${bar}
    <div class="turn${mine ? ' me' : ''}">🍻 ${mine ? 'Your turn' : `${name(who)}’s turn`}${drinks}</div>
    ${row(g)}
    ${lastLine(g, name, me)}
    <div class="question small">${g.drinks ? 'Again: ' : ''}${s.q}</div>
    <p class="hint center-text">${hint(g)}</p>
    <div class="grow"></div>
    ${mine ? `<div class="choices">${s.opts.map(([v, l]) => `<button class="big choice" data-a="${act('fdguess', { v })}">${l}</button>`).join('')}</div>`
      : `<div class="waiting">Waiting for ${name(who)} to guess…</div>`}
    ${sipsLine(g, name)}`;
}
