// Never Have I Ever: everyone secretly taps "I have" or "Never", then the answers are revealed.
import { NEVER, NEVER_18 } from '../data/party.js';
import { esc, act, drawCard } from './util.js';
import { onlineIds, present, names, tooSoon, gtop, waitLine, standings, spectator } from './party.js';

export const MIN = 2;
export const ROUND = 15;

const pool = (state) => (state.settings.adult ? NEVER.concat(NEVER_18) : NEVER);

export function start(state) {
  const g = { mode: 'nh', i: 0, total: {} };
  next(state, g);
  return g;
}

function next(state, g) {
  const p = pool(state);
  g.q = p[drawCard(state, state.settings.adult ? 'nh18' : 'nh', p.length)];
  g.ids = onlineIds(state);
  g.ans = {};
  g.phase = 'ask';
  g.at = Date.now();
}

function reveal(g) {
  for (const id of Object.keys(g.ans)) g.total[id] = (g.total[id] || 0) + g.ans[id];
  g.phase = 'reveal';
  g.at = Date.now();
}

export function recheck(state) {
  const g = state.game;
  if (g.phase === 'ask' && Object.keys(g.ans).length && present(state, g.ids).every((id) => id in g.ans)) reveal(g);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'nhans' && g.phase === 'ask' && g.ids.includes(who) && (a.v === 0 || a.v === 1)) {
    g.ans[who] = a.v;
    recheck(state);
  } else if (a.type === 'nhforce' && g.phase === 'ask' && Object.keys(g.ans).length) {
    reveal(g);
  } else if (a.type === 'nhnext' && g.phase === 'reveal') {
    if (tooSoon(g)) return { skip: true };
    if (g.i + 1 >= ROUND) { g.phase = 'done'; g.at = Date.now(); }
    else { g.i++; next(state, g); }
  } else if (a.type === 'nhagain' && g.phase === 'done') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state);
  } else return { skip: true };
}

const statement = (g) => `<div class="question">Never have I ever <b>${esc(g.q)}</b>.</div>`;

export function view(state, c) {
  const g = state.game;

  if (g.phase === 'done') {
    const best = Math.max(0, ...Object.values(g.total));
    const champs = Object.keys(g.total).filter((id) => g.total[id] === best);
    return `<div class="screen">${gtop('Never Have I Ever')}
      <div class="center-block"><div class="kicker">${ROUND} statements</div>
      <p class="big-msg">${best ? `😈 Most guilty: ${names(state, champs)}` : '😇 A room full of angels'}</p></div>
      ${standings(state, g.total, ` / ${ROUND}`)}
      <div class="grow"></div>
      <button class="primary" data-a="${act('nhagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  const head = gtop('Never Have I Ever', `${g.i + 1}/${ROUND}`);

  if (g.phase === 'reveal') {
    const have = Object.keys(g.ans).filter((id) => g.ans[id] === 1);
    const never = Object.keys(g.ans).filter((id) => g.ans[id] === 0);
    const list = (ids) => (ids.length ? ids.map((id) => `<li>${names(state, [id])}</li>`).join('') : '<li class="none">Nobody</li>');
    return `<div class="screen">${head}
      ${statement(g)}
      <p class="drink">${have.length ? `🍺 ${names(state, have)} ${have.length > 1 ? 'drink' : 'drinks'}!` : '😇 Nobody has! Nobody drinks.'}</p>
      <div class="cols"><div><h4>🍺 I have</h4><ul>${list(have)}</ul></div><div><h4>😇 Never</h4><ul>${list(never)}</ul></div></div>
      <div class="grow"></div>
      <button class="primary" data-a="${act('nhnext')}">${g.i + 1 >= ROUND ? 'See results' : 'Next'}</button>
    </div>`;
  }

  const mine = g.ans[c.me];
  return `<div class="screen">${head}
    ${statement(g)}
    ${g.ids.includes(c.me) ? `<div class="choices">
        <button class="choice${mine === 1 ? ' sel' : ''}" data-a="${act('nhans', { v: 1 })}">🍺<br>I have</button>
        <button class="choice${mine === 0 ? ' sel' : ''}" data-a="${act('nhans', { v: 0 })}">😇<br>Never</button>
      </div><p class="hint center-text">Nobody sees your answer until everyone's in.</p>` : spectator()}
    ${waitLine(state, g.ids, Object.keys(g.ans), 'answered', 'nhforce')}
  </div>`;
}
