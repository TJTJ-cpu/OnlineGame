// Know Me (team): a question about one of you; both answer secretly; reveal; count how many you match.
import { KNOWME_YN, KNOWME_TT } from '../data/questions.js';
import { esc, other, act, drawCard, fill, top } from './util.js';

export const ROUND = 10;

export function start(state, who) {
  const g = { mode: 'knowme', phase: 'ask', i: 0, subject: who, sync: 0 };
  next(state, g);
  return g;
}

function next(state, g) {
  g.answers = { h: null, g: null };
  if (Math.random() < 0.5) {
    g.q = { kind: 'yn', text: KNOWME_YN[drawCard(state, 'km-yn', KNOWME_YN.length)] };
  } else {
    const [a, b] = KNOWME_TT[drawCard(state, 'km-tt', KNOWME_TT.length)].split('|');
    g.q = { kind: 'tt', a, b };
  }
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'kans' && g.phase === 'ask' && g.answers[who] === null && (a.v === 0 || a.v === 1)) {
    g.answers[who] = a.v;
    if (g.answers.h !== null && g.answers.g !== null) {
      g.phase = 'reveal';
      g.match = g.answers.h === g.answers.g;
      if (g.match) g.sync++;
    }
  } else if (a.type === 'knext' && g.phase === 'reveal') {
    if (g.i + 1 >= ROUND) {
      g.phase = 'done';
      const k = state.scores.knowme;
      k.rounds++;
      k.last = g.sync;
      k.best = Math.max(k.best ?? 0, g.sync);
    } else {
      g.i++;
      g.subject = other(g.subject);
      g.phase = 'ask';
      next(state, g);
    }
  } else if (a.type === 'kagain' && g.phase === 'done') {
    state.game = start(state, other(g.subject));
  }
}

const options = (q) => (q.kind === 'yn' ? [[1, '👍 Yes'], [0, '👎 No']] : [[0, esc(q.a)], [1, esc(q.b)]]);
const label = (q, v) => options(q).find(([x]) => x === v)[1];

function questionHtml(state, g) {
  const vars = { n: state.players[g.subject], p: state.players[other(g.subject)] };
  if (g.q.kind === 'yn') return fill(g.q.text, vars);
  return `${fill('Which would {n} pick?', vars)}<div class="tt">${esc(g.q.a)}<i>or</i>${esc(g.q.b)}</div>`;
}

export function view(state, c) {
  const g = state.game;
  const right = g.phase === 'done' ? '' : `${g.i + 1}/${ROUND}`;
  const bar = `<div class="syncbar"><i style="width:${(g.sync / ROUND) * 100}%"></i></div>`;

  if (g.phase === 'done') {
    const s = g.sync;
    const msg = s === ROUND ? 'Perfect sync. Are you the same person? 🤯'
      : s >= 8 ? 'Basically telepathic 💞'
      : s >= 6 ? 'Pretty in sync 💕'
      : s >= 4 ? 'Some homework to do 📚'
      : 'Who even are you?? 😂';
    return `<div class="screen">${top('Know Me')}
      <div class="center-block grow-center"><div class="kicker">You two are</div>
      <div class="huge">${s}/${ROUND}</div><div class="kicker">in sync</div><p class="big-msg">${msg}</p></div>
      ${bar}
      <button class="primary" data-a="${act('kagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  const isMe = c.me === g.subject;
  const chip = isMe
    ? '<div class="chip me">About you · answer honestly</div>'
    : `<div class="chip">About ${c.name(g.subject)} · what would they say?</div>`;

  if (g.phase === 'reveal') {
    const guesser = other(g.subject);
    return `<div class="screen">${top('Know Me', right)}${bar}${chip}
      <div class="question">${questionHtml(state, g)}</div>
      <div class="verdict ${g.match ? 'good' : 'bad'}">${g.match ? '✅ In sync!' : '❌ Not this time'}</div>
      <div class="answers">
        <div><small>${c.name(g.subject)} said</small><b>${label(g.q, g.answers[g.subject])}</b></div>
        <div><small>${c.name(guesser)} guessed</small><b>${label(g.q, g.answers[guesser])}</b></div>
      </div>
      <div class="grow"></div>
      <button class="primary" data-a="${act('knext')}">${g.i + 1 >= ROUND ? 'See result' : 'Next question'}</button>
    </div>`;
  }

  const mine = g.answers[c.me], theirs = g.answers[c.other];
  const bottom = mine === null
    ? `<div class="choices">${options(g.q).map(([v, l]) => `<button class="big choice" data-a="${act('kans', { v })}">${l}</button>`).join('')}</div>`
    : `<div class="waiting">🔒 Locked in. Waiting for ${c.name(c.other)}…</div>`;
  return `<div class="screen">${top('Know Me', right)}${bar}${chip}
    <div class="question">${questionHtml(state, g)}</div>
    <p class="note">${mine === null && theirs !== null ? `${c.name(c.other)} has answered` : '&nbsp;'}</p>
    ${bottom}
  </div>`;
}
