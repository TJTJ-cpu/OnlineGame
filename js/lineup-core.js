// Line Up (shared by Us Two and Us All): everyone gets secret numbers 1-100 on a scale
// (e.g. 🥶 Cold = 1 ... Hot 🔥 = 100). Say something out loud for each of your numbers
// ("my number is a cup of tea"), never the number itself. Then play the cards one at a time,
// lowest first. A card played while someone still holds a lower one costs a life, and those
// lower cards are thrown out. Clear every level before the lives run out. Everyone is on one team.
import { SCALES } from '../data/scales.js';
import { esc, act, drawCard, shuffle } from './util.js';

export const LIVES = 3;

// Start a level: a new scale and fresh hands. ids = who plays this level, k = cards each.
export function deal(state, g, ids) {
  const k = g.levels[g.level];
  const [l, r] = SCALES[drawCard(state, 'scales', SCALES.length)].split('|');
  g.scale = { l, r };
  const nums = shuffle([...Array(100).keys()].map((n) => n + 1));
  g.ids = [...ids];
  g.hands = {};
  for (const id of ids) g.hands[id] = nums.splice(0, k).sort((a, b) => a - b);
  g.pile = [];      // { v, id, miss } in the order they hit the table
  g.slip = null;    // the last mistake, shown until the next card
  g.phase = 'play';
  g.at = Date.now();
}

const left = (g) => Object.values(g.hands).reduce((n, h) => n + h.length, 0);

function endLevel(g) {
  if (g.lives <= 0) { g.phase = 'over'; g.at = Date.now(); return; }
  if (left(g)) return;
  g.cleared = g.level + 1;
  g.phase = g.level + 1 >= g.levels.length ? 'win' : 'clear';
  g.at = Date.now();
}

// Play who's lowest card. Returns false if the tap doesn't count (wrong card, double tap).
export function play(g, who, v) {
  const hand = g.hands[who];
  if (g.phase !== 'play' || !hand || !hand.length || hand[0] !== v) return false;
  hand.shift();
  const lower = [];
  for (const [id, h] of Object.entries(g.hands)) {
    while (h.length && h[0] < v) lower.push({ v: h.shift(), id, miss: true });
  }
  lower.sort((a, b) => a.v - b.v);
  g.pile.push(...lower, { v, id: who });
  if (lower.length) { g.lives--; g.slip = { v, id: who, lower }; }
  else g.slip = null;
  endLevel(g);
  return true;
}

// Someone left mid-level: their cards are set aside (no life lost) so the rest can finish.
export function drop(g, id) {
  if (g.phase !== 'play' || !g.hands[id] || !g.hands[id].length) return false;
  g.hands[id] = [];
  endLevel(g);
  return true;
}

export function next(g) {
  if (g.phase !== 'clear') return false;
  g.level++;
  return true;
}

// ---------- shared pieces of the screens (name(id) and color(id) come from each side)

export function head(g) {
  const hearts = '❤️'.repeat(Math.max(0, g.lives)) + '🖤'.repeat(Math.max(0, LIVES - g.lives));
  return `<div class="lu-bar"><span>Level <b>${g.level + 1}/${g.levels.length}</b></span><span>${hearts}</span></div>`;
}

export const scaleLine = (g) =>
  `<div class="lu-scale"><div><small>1</small>${esc(g.scale.l)}</div><i></i><div><small>100</small>${esc(g.scale.r)}</div></div>`;

const card = (c, name, color) =>
  `<div class="lu-card${c.miss ? ' miss' : ''}" style="--c:${color(c.id)}"><b>${c.v}</b><small>${name(c.id)}</small></div>`;

export function pile(g, name, color) {
  if (!g.pile.length) return `<div class="lu-pile empty">Lowest card goes first</div>`;
  return `<div class="lu-pile">${g.pile.map((c) => card(c, name, color)).join('')}</div>`;
}

// What happened on the last play, if it went wrong.
export function slip(g, name) {
  if (!g.slip) return '';
  const who = [...new Set(g.slip.lower.map((c) => c.id))].map(name).join(' & ');
  const nums = g.slip.lower.map((c) => c.v).join(', ');
  return `<p class="drink">💥 ${name(g.slip.id)} played ${g.slip.v}, but ${who} still had ${nums}. −1 ❤️</p>`;
}

// Cards still held by each player (counts only).
export function holding(g, name) {
  const rows = g.ids.filter((id) => g.hands[id] && g.hands[id].length)
    .map((id) => `<span class="pill">${name(id)} · ${g.hands[id].length} 🂠</span>`).join('');
  return rows ? `<div class="lu-hold">${rows}</div>` : '';
}

// This phone's own hand and the play button.
export function hand(g, me, type) {
  const h = g.hands[me] || [];
  if (!h.length) return `<div class="waiting">✅ You've played all your cards. Help the others!</div>`;
  return `<div class="lu-hand">${h.map((v, i) => `<div class="lu-card mine${i ? '' : ' next'}"><b>${v}</b></div>`).join('')}</div>
    <button class="primary" data-a="${act(type, { v: h[0] })}">▶ Play my ${h[0]}</button>`;
}

export const HOW = 'Say something out loud that fits each of your numbers on this scale. No numbers! When you think yours is the lowest left, play it.';

export function result(g, name, color) {
  const rest = [];
  for (const [id, h] of Object.entries(g.hands)) for (const v of h) rest.push({ v, id, miss: true });
  rest.sort((a, b) => a.v - b.v);
  const msg = g.phase === 'win' ? `🏆 You cleared all ${g.levels.length} levels!`
    : g.phase === 'clear' ? `✅ Level ${g.level + 1} cleared!`
    : `💔 Out of lives on level ${g.level + 1}`;
  return `<div class="verdict ${g.phase === 'over' ? 'bad' : 'good'}">${msg}</div>
    ${g.phase === 'clear' ? `<p class="hint center-text">Next up: ${g.levels[g.level + 1]} card${g.levels[g.level + 1] > 1 ? 's' : ''} each, new scale.</p>` : ''}
    ${slip(g, name)}
    ${scaleLine(g)}
    ${pile(g, name, color)}
    ${rest.length ? `<p class="hint center-text">Still in hands:</p><div class="lu-pile">${rest.map((c) => card(c, name, color)).join('')}</div>` : ''}`;
}
