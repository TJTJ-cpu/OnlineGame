// Most Likely: "Who is most likely to …?" Everyone votes for a player, then the votes are shown as bars.
import { MOST_LIKELY, MOST_LIKELY_18 } from '../data/party.js';
import { esc, act, drawCard } from './util.js';
import { onlineIds, present, names, tooSoon, gtop, waitLine, playerGrid, bars, tally, standings, spectator } from './party.js';

export const MIN = 3;
export const ROUND = 10;

const pool = (state) => (state.settings.adult ? MOST_LIKELY.concat(MOST_LIKELY_18) : MOST_LIKELY);

export function start(state) {
  const g = { mode: 'ml', i: 0, total: {} };
  next(state, g);
  return g;
}

function next(state, g) {
  const p = pool(state);
  g.q = p[drawCard(state, state.settings.adult ? 'ml18' : 'ml', p.length)];
  g.ids = onlineIds(state);   // who votes (and can be voted for) this round
  g.votes = {};
  g.phase = 'vote';
  g.at = Date.now();
}

function reveal(g) {
  const { count, top } = tally(g.votes);
  g.count = count;
  g.top = top;
  for (const [id, n] of Object.entries(count)) g.total[id] = (g.total[id] || 0) + n;
  g.phase = 'reveal';
  g.at = Date.now();
}

export function recheck(state) {
  const g = state.game;
  if (g.phase !== 'vote') return;
  const live = present(state, g.ids);
  if (Object.keys(g.votes).length && live.every((id) => id in g.votes)) reveal(g);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'mlvote' && g.phase === 'vote' && g.ids.includes(who) && g.ids.includes(a.id)) {
    g.votes[who] = a.id;   // tapping another name changes your vote
    recheck(state);
  } else if (a.type === 'mlforce' && g.phase === 'vote' && Object.keys(g.votes).length) {
    reveal(g);
  } else if (a.type === 'mlnext' && g.phase === 'reveal') {
    if (tooSoon(g)) return { skip: true };
    if (g.i + 1 >= ROUND) { g.phase = 'done'; g.at = Date.now(); }
    else { g.i++; next(state, g); }
  } else if (a.type === 'mlagain' && g.phase === 'done') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state);
  } else return { skip: true };
}

const question = (g, small = false) =>
  `<div class="question${small ? ' small' : ''}">Who is most likely to <b>${esc(g.q)}</b>?</div>`;

export function view(state, c) {
  const g = state.game;

  if (g.phase === 'done') {
    const best = Math.max(0, ...Object.values(g.total));
    const champs = Object.keys(g.total).filter((id) => g.total[id] === best);
    return `<div class="screen">${gtop('Most Likely')}
      <div class="center-block"><div class="kicker">The group has spoken</div>
      <p class="big-msg">👑 Most likely to do anything:<br>${names(state, champs)}</p></div>
      ${standings(state, g.total, ' votes')}
      <div class="grow"></div>
      <button class="primary" data-a="${act('mlagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  const head = gtop('Most Likely', `${g.i + 1}/${ROUND}`);

  if (g.phase === 'reveal') {
    const tie = g.top.length > 1;
    const drink = state.settings.drinks ? `<p class="drink">🍺 ${names(state, g.top)} ${tie ? 'drink' : 'drinks'}!</p>` : '';
    return `<div class="screen">${head}
      ${question(g, true)}
      <div class="verdict good">👉 ${names(state, g.top)}${tie ? ' <small>(tie)</small>' : ''}</div>
      ${drink}
      ${bars(state, g.count, g.top)}
      <div class="grow"></div>
      <button class="primary" data-a="${act('mlnext')}">${g.i + 1 >= ROUND ? 'See results' : 'Next question'}</button>
    </div>`;
  }

  const voting = g.ids.includes(c.me);
  return `<div class="screen">${head}
    ${question(g)}
    ${voting ? `<p class="hint center-text">Tap a name. You can vote for yourself, and change your vote until everyone's in.</p>
      ${playerGrid(state, g.ids, 'mlvote', g.votes[c.me])}` : spectator()}
    ${waitLine(state, g.ids, Object.keys(g.votes), 'voted', 'mlforce')}
  </div>`;
}
