// Shared helpers for the Us All (group) games.
import { esc, act, drawCard, helpBtn } from './util.js';

export const MAX_PLAYERS = 10;
export const SPICY_SHARE = 0.2;   // about 1 question in 5 comes from the 18+ list

// Next question: mostly from the clean list, sometimes a spicy one. Each list has its own
// no-repeat deck, so nothing comes back until its list has been used up.
export const drawQuestion = (state, key, clean, spicy) => (Math.random() < SPICY_SHARE
  ? spicy[drawCard(state, key + '18', spicy.length)]
  : clean[drawCard(state, key, clean.length)]);
// One color per seat, used for needles and name dots.
export const COLORS = ['#ffd23f', '#ff5c8a', '#4cc9f0', '#8fd14f', '#c77dff', '#ff9f1c', '#f15bb5', '#00f5d4', '#fee440', '#ff6b6b'];

export const player = (state, id) => state.players.find((p) => p.id === id);
export const nm = (state, id) => esc((player(state, id) || {}).name || 'Someone');
export const colorOf = (state, id) => COLORS[Math.max(0, state.players.findIndex((p) => p.id === id)) % COLORS.length];
export const onlineIds = (state) => state.players.filter((p) => p.on).map((p) => p.id);
// The ids from a list that are still in the room and connected.
export const present = (state, ids) => ids.filter((id) => { const p = player(state, id); return p && p.on; });

// "Noy", "Noy and Bee", "Noy, Bee and Tom"
export function names(state, ids) {
  const n = ids.map((id) => `<b>${nm(state, id)}</b>`);
  return n.length < 2 ? (n[0] || '') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
}

// Ignore a second tap on "Next" right after the screen changed (double taps from several phones).
export const tooSoon = (g) => Date.now() - (g.at || 0) < 900;

export function addScore(state, game, id, pts) {
  const s = (state.scores[game] ||= {});
  s[id] = (s[id] || 0) + pts;
}

// Header with a back button that asks first, since it ends the game for everyone.
export const gtop = (title, right = '') =>
  `<header class="top"><button class="back" data-a="${act('lobby')}" data-confirm="End this game for everyone?">‹ Lobby</button><h2>${title}</h2><span class="top-r">${right}${helpBtn}</span></header>`;

// "3/5 answered · Waiting for Noy and Bee" plus a way to stop waiting for someone who wandered off.
export function waitLine(state, ids, doneIds, word, forceType) {
  const live = present(state, ids);
  const missing = live.filter((id) => !doneIds.includes(id));
  const done = live.length - missing.length;
  const force = forceType && done > 0 && missing.length
    ? `<button class="link" data-a="${act(forceType)}" data-confirm="Don't wait for the others?">Reveal now</button>` : '';
  return `<p class="note">${done}/${live.length} ${word}${missing.length ? ` · Waiting for ${names(state, missing)}` : ''}</p>${force}`;
}

// Grid of player buttons (for votes and picks).
export function playerGrid(state, ids, type, selected = null, extra = {}) {
  return `<div class="pgrid">${ids.map((id) =>
    `<button class="${id === selected ? 'sel' : ''}" data-a="${act(type, { ...extra, id })}"><i class="dot" style="background:${colorOf(state, id)}"></i>${nm(state, id)}</button>`).join('')}</div>`;
}

// Horizontal bar chart of vote counts, biggest first.
export function bars(state, count, topIds = []) {
  const rows = Object.entries(count).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return `<div class="bars">${rows.map(([id, n]) =>
    `<div class="bar${topIds.includes(id) ? ' top' : ''}"><i style="width:${(n / max) * 100}%"></i><span>${nm(state, id)}</span><b>${n}</b></div>`).join('')}</div>`;
}

// Count votes { voter: target } -> { target: n } and the ids with the most votes.
export function tally(votes) {
  const count = {};
  for (const t of Object.values(votes)) count[t] = (count[t] || 0) + 1;
  const max = Math.max(0, ...Object.values(count));
  return { count, top: max ? Object.keys(count).filter((id) => count[id] === max) : [] };
}

// Ranked list of players by points.
export function standings(state, points, unit = '') {
  const rows = Object.entries(points).filter(([id]) => player(state, id)).sort((a, b) => b[1] - a[1]);
  if (!rows.length) return '';
  const best = rows[0][1];
  return `<div class="scorecard">${rows.map(([id, p]) =>
    `<div class="sc-line"><span>${p === best && best > 0 ? '👑 ' : ''}${nm(state, id)}</span><b>${p}${unit}</b></div>`).join('')}</div>`;
}

export const spectator = (text = 'This round started before you joined. You’re in from the next one!') =>
  `<div class="waiting">👀 ${text}</div>`;
