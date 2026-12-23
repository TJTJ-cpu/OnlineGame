// Who'd They Pick?: one player (the picker) reads a question out loud and secretly picks someone in the
// group. Everyone else guesses who they picked. A right guess scores 1; if nobody gets it, the picker
// scores 2. Then the picker explains themselves out loud. The picker changes every question.
import { PICKS, PICKS_18 } from '../data/picks.js';
import { esc, act, shuffle } from './util.js';
import { drawQuestion, onlineIds, present, nm, names, tooSoon, gtop, waitLine, playerGrid, addScore, standings, spectator } from './party.js';

export const MIN = 3;

export function start(state) {
  const order = shuffle(onlineIds(state));
  const laps = order.length <= 4 ? 3 : order.length <= 6 ? 2 : 1;   // times each player is the picker
  const g = { mode: 'wp', i: 0, order, rounds: order.length * laps, total: {} };
  for (const id of order) g.total[id] = 0;
  next(state, g);
  return g;
}

const pickerAt = (g) => g.order[g.i % g.order.length];

function next(state, g) {
  // Skip the turn of anyone who has left the room.
  while (g.i < g.rounds && !present(state, [pickerAt(g)]).length) g.i++;
  if (g.i >= g.rounds) { g.phase = 'done'; g.at = Date.now(); return; }
  g.picker = pickerAt(g);
  g.q = drawQuestion(state, 'wp', PICKS, PICKS_18);
  g.ids = onlineIds(state);   // who plays this question (and can be picked)
  g.votes = {};               // the picker's own vote is the real answer
  g.phase = 'vote';
  g.at = Date.now();
}

const guessers = (g) => g.ids.filter((id) => id !== g.picker);
const canReveal = (g) => g.picker in g.votes && guessers(g).some((id) => id in g.votes);

function reveal(state, g) {
  g.pick = g.votes[g.picker];
  g.right = guessers(g).filter((id) => g.votes[id] === g.pick);
  const award = (id, p) => { g.total[id] = (g.total[id] || 0) + p; addScore(state, 'wp', id, p); };
  for (const id of g.right) award(id, 1);
  if (!g.right.length) award(g.picker, 2);
  g.phase = 'reveal';
  g.at = Date.now();
}

export function recheck(state) {
  const g = state.game;
  if (g.phase !== 'vote') return;
  if (!present(state, [g.picker]).length) { g.i++; next(state, g); return; }   // the picker left: next player's turn
  if (canReveal(g) && present(state, g.ids).every((id) => id in g.votes)) reveal(state, g);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'wpvote' && g.phase === 'vote' && g.ids.includes(who) && g.ids.includes(a.id)) {
    g.votes[who] = a.id;   // tapping another name changes your pick
    recheck(state);
  } else if (a.type === 'wpforce' && g.phase === 'vote' && canReveal(g)) {
    reveal(state, g);
  } else if (a.type === 'wpskip' && g.phase === 'vote' && who === g.picker && !(who in g.votes)) {
    next(state, g);        // same picker, new question
  } else if (a.type === 'wpnext' && g.phase === 'reveal') {
    if (tooSoon(g)) return { skip: true };
    g.i++;
    next(state, g);
  } else if (a.type === 'wpagain' && g.phase === 'done') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state);
  } else return { skip: true };
}

export function view(state, c) {
  const g = state.game;

  if (g.phase === 'done') {
    return `<div class="screen">${gtop('Who’d They Pick?')}
      <div class="center-block"><div class="kicker">Who reads minds best</div></div>
      ${standings(state, g.total, ' pts')}
      <div class="grow"></div>
      <button class="primary" data-a="${act('wpagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  const mine = c.me === g.picker;
  const picker = nm(state, g.picker);
  const head = gtop('Who’d They Pick?', `${g.i + 1}/${g.rounds}`);
  const question = (small) => `<div class="question${small ? ' small' : ''}">${esc(g.q)}</div>`;

  if (g.phase === 'reveal') {
    const wrong = guessers(g).filter((id) => id in g.votes && !g.right.includes(id));
    const self = g.pick === g.picker;
    const rows = guessers(g).filter((id) => id in g.votes).map((id) =>
      `<div class="sc-line"><span>${nm(state, id)} <small>guessed</small> ${nm(state, g.votes[id])}</span><b>${g.right.includes(id) ? '✅ +1' : '❌'}</b></div>`).join('');
    const drink = !g.right.length ? `😶 Nobody saw it coming! ${picker} gets +2 and the guessers drink 🍺`
      : !wrong.length ? `🍺 Too easy to read! ${picker} drinks!`
      : `🍺 ${names(state, wrong)} ${wrong.length > 1 ? 'drink' : 'drinks'}!`;
    return `<div class="screen">${head}
      ${question(true)}
      <div class="center-block"><div class="kicker">${picker} picked</div>
        <div class="verdict good">👉 ${self ? 'themselves' : nm(state, g.pick)}</div></div>
      <p class="hint center-text">🎤 ${mine ? 'Explain yourself!' : `${picker}, explain yourself!`}</p>
      <p class="drink">${drink}</p>
      <div class="scorecard">${rows}</div>
      <div class="grow"></div>
      <button class="primary" data-a="${act('wpnext')}">${g.i + 1 >= g.rounds ? 'See results' : 'Next question'}</button>
    </div>`;
  }

  const wait = waitLine(state, g.ids, Object.keys(g.votes), 'locked in', canReveal(g) ? 'wpforce' : null);
  if (!g.ids.includes(c.me)) {
    return `<div class="screen">${head}<div class="chip">${picker} is picking</div>${question()}${spectator()}${wait}</div>`;
  }
  return `<div class="screen">${head}
    <div class="chip${mine ? ' me' : ''}">${mine ? '👀 You’re the picker · read it out loud' : `${picker} is picking`}</div>
    ${question()}
    <p class="hint center-text">${mine ? 'Secretly tap your honest answer. Keep a straight face!' : `Who did ${picker} pick? Tap your guess.`}</p>
    ${playerGrid(state, g.ids, 'wpvote', g.votes[c.me])}
    ${mine && !(c.me in g.votes) ? `<button class="link" data-a="${act('wpskip')}">Different question</button>` : ''}
    ${wait}
  </div>`;
}
