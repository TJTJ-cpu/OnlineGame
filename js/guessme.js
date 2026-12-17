// Guess Me: a question about one of you; the other guesses out loud; the one asked marks it correct or wrong.
import { GUESSME } from '../data/questions.js';
import { other, act, drawCard, fill, top } from './util.js';

export const ROUND = 10;

export function start(state, who) {
  const g = { mode: 'guessme', phase: 'ask', i: 0, subject: who, pts: { h: 0, g: 0 }, asked: { h: 0, g: 0 }, last: null };
  next(state, g);
  return g;
}

function next(state, g) {
  g.q = GUESSME[drawCard(state, 'gm', GUESSME.length)];
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'gmark' && g.phase === 'ask' && who === g.subject) {
    const guesser = other(g.subject);
    const ok = !!a.ok;
    g.asked[guesser]++;
    if (ok) { g.pts[guesser]++; state.scores.guessme[guesser]++; }
    g.last = { ok, guesser };
    if (++g.i >= ROUND) g.phase = 'done';
    else { g.subject = other(g.subject); next(state, g); }
  } else if (a.type === 'gskip' && g.phase === 'ask') {
    next(state, g);
  } else if (a.type === 'gagain' && g.phase === 'done') {
    state.game = start(state, other(g.subject));
  }
}

export function view(state, c) {
  const g = state.game;

  if (g.phase === 'done') {
    const line = (id) => `<div class="sc-line"><span>${c.name(id)} guessed</span><b>${g.pts[id]}/${g.asked[id]}</b></div>`;
    const winner = g.pts.h === g.pts.g ? "It's a tie, you know each other equally well 🤝"
      : `${c.name(g.pts.h > g.pts.g ? 'h' : 'g')} knows ${c.name(g.pts.h > g.pts.g ? 'g' : 'h')} better! 🏆`;
    return `<div class="screen">${top('Guess Me')}
      <div class="center-block grow-center"><div class="kicker">Round over</div><p class="big-msg">${winner}</p></div>
      <div class="scorecard">${line('h')}${line('g')}</div>
      <button class="primary" data-a="${act('gagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  const vars = { n: state.players[g.subject], p: state.players[other(g.subject)] };
  const isMe = c.me === g.subject;
  const last = g.last ? `${g.last.ok ? '✅' : '❌'} ${c.name(g.last.guesser)} ${g.last.ok ? 'got it' : 'missed'}` : '&nbsp;';
  const head = `${top('Guess Me', `${g.i + 1}/${ROUND}`)}<div class="last">${last}</div>`;

  if (isMe) {
    return `<div class="screen">${head}
      <div class="chip me">About you</div>
      <div class="question">${fill(g.q, vars)}</div>
      <p class="hint center-text">Think of your answer. ${c.name(c.other)} guesses out loud. Was it right?</p>
      <div class="choices">
        <button class="big wrong" data-a="${act('gmark', { ok: false })}">❌ Wrong</button>
        <button class="big ok" data-a="${act('gmark', { ok: true })}">✅ Correct</button>
      </div>
      <button class="link" data-a="${act('gskip')}">Skip this question</button>
    </div>`;
  }

  return `<div class="screen">${head}
    <div class="chip">About ${c.name(g.subject)}</div>
    <div class="question">${fill(g.q, vars)}</div>
    <p class="hint center-text">🗣 Guess out loud! ${c.name(g.subject)} will mark it.</p>
    <button class="link" data-a="${act('gskip')}">Skip this question</button>
  </div>`;
}
