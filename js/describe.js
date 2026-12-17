// Describe it: describe the word without saying it or the banned words; partner guesses out loud.
import { WORDS } from '../data/words.js';
import { esc, other, act, drawCard, top } from './util.js';

const COUNTDOWN = 3000;
const TIMES = [[60, '1:00'], [90, '1:30'], [120, '2:00']];
const LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
const ICON = { got: '✅', skip: '⏭', buzz: '🚨' };

export function start(state, who) {
  return { mode: 'describe', phase: 'setup', describer: who, results: [] };
}

function nextCard(state, g) {
  const list = WORDS[g.difficulty];
  const [word, banned] = list[drawCard(state, 'words-' + g.difficulty, list.length)].split('|');
  g.card = { word, banned: banned.split(',') };
}

export function apply(state, a, who) {
  const g = state.game, s = state.settings;
  const idle = g.phase !== 'play';
  switch (a.type) {
    case 'dset':
      if (!idle) return;
      if (TIMES.some(([v]) => v === a.duration)) s.duration = a.duration;
      if (WORDS[a.difficulty]) s.difficulty = a.difficulty;
      break;
    case 'dswap':
      if (g.phase === 'setup') g.describer = other(g.describer);
      break;
    case 'dsettings':
      if (g.phase === 'turnEnd') { g.phase = 'setup'; g.describer = other(g.describer); }
      break;
    case 'dstart':
      if (!idle) return;
      if (g.phase === 'turnEnd') g.describer = other(g.describer);
      g.phase = 'play';
      g.difficulty = s.difficulty;
      g.dur = s.duration * 1000;
      g.endsAt = Date.now() + COUNTDOWN + g.dur;
      g.results = [];
      nextCard(state, g);
      break;
    case 'dgot': case 'dskip': case 'dbuzz': {
      const now = Date.now();
      if (g.phase !== 'play' || now < g.endsAt - g.dur || now >= g.endsAt) return;
      // Only the describer marks got/skip; only the guesser can buzz.
      if ((a.type === 'dbuzz') === (who === g.describer)) return;
      const res = a.type.slice(1);
      g.results.push({ word: g.card.word, res });
      if (res === 'got') state.scores.describe[g.describer]++;
      nextCard(state, g);
      break;
    }
  }
}

export function tick(state) {
  const g = state.game;
  if (g.phase === 'play' && Date.now() >= g.endsAt) {
    g.phase = 'turnEnd';
    g.card = null;
    g.endsAt = null;
    return true;
  }
  return false;
}

export function view(state, c) {
  const g = state.game;
  if (g.phase === 'setup') return setupView(state, c);
  if (g.phase === 'turnEnd') return endView(state, c);
  return playView(state, c);
}

function setupView(state, c) {
  const g = state.game, s = state.settings;
  const opt = (key, val, label, cur) =>
    `<button class="${cur === val ? 'on' : ''}" data-a="${act('dset', { [key]: val })}">${label}</button>`;
  return `<div class="screen">${top('Describe it')}
    <p class="hint">Get your partner to say the word, but don't say the word itself or any of the banned words. They guess out loud.</p>
    <div class="label">Time per turn</div>
    <div class="seg">${TIMES.map(([v, l]) => opt('duration', v, l, s.duration)).join('')}</div>
    <div class="label">Words</div>
    <div class="seg">${LEVELS.map(([v, l]) => opt('difficulty', v, l, s.difficulty)).join('')}</div>
    <div class="who"><span><b>${c.name(g.describer)}</b> describes first</span><button class="link" data-a="${act('dswap')}">Swap</button></div>
    <div class="grow"></div>
    <button class="primary" data-a="${act('dstart')}">Start</button>
  </div>`;
}

function playView(state, c) {
  const g = state.game;
  const iDescribe = c.me === g.describer;
  const got = g.results.filter((r) => r.res === 'got').length;
  const counting = c.timeLeft(g) > g.dur;
  const hud = `<div class="hud"><span class="timer" data-timer="clock"></span><span>✅ ${got}</span></div>`;

  if (counting) {
    return `<div class="screen">${top('Describe it')}${hud}
      <div class="countdown"><div data-timer="count"></div>
      <p>${iDescribe ? 'Get ready to describe!' : `Get ready to guess! ${c.name(g.describer)} is describing.`}</p></div>
    </div>`;
  }

  if (iDescribe) {
    return `<div class="screen">${top('Describe it')}${hud}
      <div class="card">
        <div class="word">${esc(g.card.word)}</div>
        <div class="label">Don't say</div>
        <div class="banned">${g.card.banned.map((b) => `<span>${esc(b)}</span>`).join('')}</div>
      </div>
      <div class="grow"></div>
      <div class="btns2">
        <button class="big skip" data-a="${act('dskip')}">⏭ Skip</button>
        <button class="big ok" data-a="${act('dgot')}">✅ Got it</button>
      </div>
    </div>`;
  }

  const last = g.results.at(-1);
  return `<div class="screen">${top('Describe it')}${hud}
    <div class="guess-msg"><div class="emoji">🗣</div><h2>Guess out loud!</h2><p>${c.name(g.describer)} is describing</p></div>
    <div class="last">${last ? `Last word: ${ICON[last.res]} ${esc(last.word)}` : '&nbsp;'}</div>
    <button class="big buzz" data-a="${act('dbuzz')}">🚨 They said a banned word!</button>
  </div>`;
}

function endView(state, c) {
  const g = state.game, d = g.describer, sc = state.scores.describe;
  const got = g.results.filter((r) => r.res === 'got').length;
  const list = g.results.map((r) => `<li class="${r.res}"><span>${ICON[r.res]}</span>${esc(r.word)}</li>`).join('')
    || '<li>No words this time</li>';
  return `<div class="screen">${top('Describe it')}
    <div class="center-block"><div class="kicker">Time's up!</div><div class="huge">${got}</div>
    <p>${c.name(d)} got ${got} word${got === 1 ? '' : 's'} across</p></div>
    <ul class="results">${list}</ul>
    <div class="totals">Session total: ${c.name('h')} ${sc.h} · ${c.name('g')} ${sc.g}</div>
    <div class="grow"></div>
    <button class="primary" data-a="${act('dstart')}">Next: ${c.name(other(d))} describes ▶</button>
    <button class="link" data-a="${act('dsettings')}">Change time or words</button>
  </div>`;
}
