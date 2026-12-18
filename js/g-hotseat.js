// Hot Seat: one player is in the hot seat. A question about them comes up; they secretly tap
// their real answer while everyone else taps what they think it is. Right guesses score a point.
// Everyone takes a turn in the seat (a few questions in a row), then the room sees who knows who.
import { KNOWME_YN, KNOWME_TT } from '../data/questions.js';
import { esc, act, drawCard, fill, shuffle } from './util.js';
import { onlineIds, present, nm, names, tooSoon, gtop, waitLine, addScore, standings, spectator } from './party.js';

export const MIN = 3;
// Questions that mention the partner ({p}) only make sense in Us Two.
const YN = KNOWME_YN.filter((q) => !q.includes('{p}'));

export function start(state) {
  const order = shuffle(onlineIds(state));
  const per = order.length <= 5 ? 3 : 2;   // questions per turn in the seat
  const g = { mode: 'hs', i: 0, order, per, rounds: order.length * per, total: {}, read: {} };
  for (const id of order) { g.total[id] = 0; g.read[id] = { right: 0, of: 0 }; }
  next(state, g);
  return g;
}

function next(state, g) {
  // Skip the turn of anyone who has left the room.
  while (g.i < g.rounds && !present(state, [g.order[Math.floor(g.i / g.per)]]).length) g.i += g.per - (g.i % g.per);
  if (g.i >= g.rounds) { g.phase = 'done'; g.at = Date.now(); return; }
  g.seat = g.order[Math.floor(g.i / g.per)];
  if (Math.random() < 0.5) g.q = { kind: 'yn', text: YN[drawCard(state, 'hs-yn', YN.length)] };
  else {
    const [a, b] = KNOWME_TT[drawCard(state, 'km-tt', KNOWME_TT.length)].split('|');
    g.q = { kind: 'tt', a, b };
  }
  g.ids = onlineIds(state).filter((id) => id !== g.seat);   // guessers this question
  g.truth = null;
  g.guesses = {};
  g.phase = 'ask';
  g.at = Date.now();
}

function reveal(state, g) {
  g.right = Object.keys(g.guesses).filter((id) => g.guesses[id] === g.truth);
  for (const id of g.right) { g.total[id] = (g.total[id] || 0) + 1; addScore(state, 'hs', id, 1); }
  const r = (g.read[g.seat] ||= { right: 0, of: 0 });
  r.right += g.right.length;
  r.of += Object.keys(g.guesses).length;
  g.phase = 'reveal';
  g.at = Date.now();
}

function advance(state, g) {
  g.i++;
  next(state, g);
}

export function recheck(state) {
  const g = state.game;
  if (g.phase !== 'ask') return;
  if (!present(state, [g.seat]).length) { g.i += g.per - (g.i % g.per) - 1; advance(state, g); return; }   // the seat left: next player's turn
  const live = present(state, g.ids);
  if (g.truth !== null && Object.keys(g.guesses).length && live.every((id) => id in g.guesses)) reveal(state, g);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'hsans' && g.phase === 'ask' && (a.v === 0 || a.v === 1)) {
    if (who === g.seat) { if (g.truth !== null) return { skip: true }; g.truth = a.v; }
    else if (g.ids.includes(who)) g.guesses[who] = a.v;   // a guess can be changed until the reveal
    else return { skip: true };
    recheck(state);
  } else if (a.type === 'hsforce' && g.phase === 'ask' && g.truth !== null && Object.keys(g.guesses).length) {
    reveal(state, g);
  } else if (a.type === 'hsnext' && g.phase === 'reveal') {
    if (tooSoon(g)) return { skip: true };
    advance(state, g);
  } else if (a.type === 'hsskip' && g.phase === 'ask' && who === g.seat && g.truth === null) {
    next(state, g);   // the hot seat can pass on a question (same turn, new question)
  } else if (a.type === 'hsagain' && g.phase === 'done') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state);
  } else return { skip: true };
}

const options = (q) => (q.kind === 'yn' ? [[1, '👍 Yes'], [0, '👎 No']] : [[0, esc(q.a)], [1, esc(q.b)]]);
const label = (q, v) => options(q).find(([x]) => x === v)[1];

function question(state, g, small = false) {
  const n = (state.players.find((p) => p.id === g.seat) || {}).name || 'Someone';
  const html = g.q.kind === 'yn' ? fill(g.q.text, { n })
    : `${fill('Which would {n} pick?', { n })}<div class="tt">${esc(g.q.a)}<i>or</i>${esc(g.q.b)}</div>`;
  return `<div class="question${small ? ' small' : ''}">${html}</div>`;
}

const pct = (r) => (r && r.of ? r.right / r.of : null);

export function view(state, c) {
  const g = state.game;

  if (g.phase === 'done') {
    const rated = g.order.filter((id) => pct(g.read[id]) !== null);
    let awards = '';
    if (rated.length >= 2) {
      const sorted = [...rated].sort((a, b) => pct(g.read[b]) - pct(g.read[a]));
      const show = (id) => `${nm(state, id)} <small>(${Math.round(pct(g.read[id]) * 100)}% guessed right)</small>`;
      awards = `<div class="scorecard">
        <div class="sc-line"><span>📖 Open book</span><span>${show(sorted[0])}</span></div>
        <div class="sc-line"><span>🎭 Mystery</span><span>${show(sorted[sorted.length - 1])}</span></div></div>`;
    }
    return `<div class="screen">${gtop('Hot Seat')}
      <div class="center-block"><div class="kicker">Who knows the room best</div></div>
      ${standings(state, g.total, ' pts')}
      ${awards}
      <div class="grow"></div>
      <button class="primary" data-a="${act('hsagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  const head = `${gtop('Hot Seat', `${g.i + 1}/${g.rounds}`)}
    <div class="wl-score">🔥 ${nm(state, g.seat)} · question ${(g.i % g.per) + 1}/${g.per}</div>`;

  if (g.phase === 'reveal') {
    const wrong = Object.keys(g.guesses).filter((id) => g.guesses[id] !== g.truth);
    const all = !wrong.length, none = !g.right.length;
    return `<div class="screen">${head}
      ${question(state, g, true)}
      <div class="verdict good">${label(g.q, g.truth)}</div>
      <p class="hint center-text">${all ? 'Everyone got it! 🎯' : none ? 'Nobody saw that coming 😮' : `${g.right.length}/${Object.keys(g.guesses).length} got it right`}</p>
      <div class="cols">
        <div><h4>✅ Got it</h4>${g.right.length ? `<ul>${g.right.map((id) => `<li>${nm(state, id)}</li>`).join('')}</ul>` : '<p class="none">Nobody</p>'}</div>
        <div><h4>❌ Missed</h4>${wrong.length ? `<ul>${wrong.map((id) => `<li>${nm(state, id)}</li>`).join('')}</ul>` : '<p class="none">Nobody</p>'}</div>
      </div>
      ${wrong.length ? `<p class="drink">🍺 ${names(state, wrong)} ${wrong.length > 1 ? 'drink' : 'drinks'}!</p>` : ''}
      <div class="grow"></div>
      <button class="primary" data-a="${act('hsnext')}">${g.i + 1 >= g.rounds ? 'See results' : (g.i + 1) % g.per === 0 ? 'Next in the hot seat ▶' : 'Next question'}</button>
    </div>`;
  }

  const done = Object.keys(g.guesses).concat(g.truth !== null ? [g.seat] : []);
  const wait = waitLine(state, [g.seat, ...g.ids], done, 'answered', g.truth !== null ? 'hsforce' : null);
  const buttons = (sel) => `<div class="choices">${options(g.q).map(([v, l]) =>
    `<button class="big choice${sel === v ? ' sel' : ''}" data-a="${act('hsans', { v })}">${l}</button>`).join('')}</div>`;

  if (c.me === g.seat) {
    return `<div class="screen">${head}
      <div class="chip me">🔥 You're in the hot seat · answer honestly</div>
      ${question(state, g)}
      ${g.truth === null ? `${buttons(null)}<button class="link" data-a="${act('hsskip')}">Pass on this one</button>`
        : `<div class="waiting">🔒 Locked in: <b>${label(g.q, g.truth)}</b></div>`}
      ${wait}
    </div>`;
  }

  if (!g.ids.includes(c.me)) {
    return `<div class="screen">${head}${question(state, g)}${spectator()}${wait}</div>`;
  }

  return `<div class="screen">${head}
    <div class="chip">What would ${nm(state, g.seat)} say?</div>
    ${question(state, g)}
    ${buttons(g.guesses[c.me])}
    <p class="hint center-text">You can change your guess until everyone's in.</p>
    ${wait}
  </div>`;
}
