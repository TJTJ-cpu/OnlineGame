// Describe it: describe the word (in any language) without saying it; partner guesses the English word out loud.
import { CATEGORIES, EXTRA } from '../data/words.js';
import { esc, other, act, drawCard, top } from './util.js';

const COUNTDOWN = 3000;
const TIMES = [[60, '1:00'], [90, '1:30'], [120, '2:00']];
// Word pools: each entry is [word, category label]. Mix = every category + general extras.
const POOLS = {};
for (const c of CATEGORIES) POOLS[c.id] = c.words.map((w) => [w, `${c.emoji} ${c.label}`]);
POOLS.mix = [...CATEGORIES.flatMap((c) => POOLS[c.id]), ...EXTRA.map((w) => [w, ''])];
const CHOICES = [...CATEGORIES.map((c) => [c.id, `${c.emoji} ${c.label}`]), ['mix', '🎲 Mix']];
const ICON = { got: '✅', skip: '⏭' };
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

export function start(state, who) {
  return { mode: 'describe', phase: 'setup', describer: who, results: [] };
}

function nextCard(state, g) {
  const pool = POOLS[g.category] || POOLS.mix;
  const [word, cat] = pool[drawCard(state, 'words-' + (POOLS[g.category] ? g.category : 'mix'), pool.length)];
  g.card = { word: cap(word), cat: g.category === 'mix' ? cat : '' };
}

export function apply(state, a, who) {
  const g = state.game, s = state.settings;
  const idle = g.phase !== 'play';
  switch (a.type) {
    case 'dset':
      if (!idle) return;
      if (TIMES.some(([v]) => v === a.duration)) s.duration = a.duration;
      if (POOLS[a.category]) s.category = a.category;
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
      g.category = POOLS[s.category] ? s.category : 'mix';
      g.dur = s.duration * 1000;
      g.endsAt = Date.now() + COUNTDOWN + g.dur;
      g.results = [];
      nextCard(state, g);
      break;
    case 'dgot': case 'dskip': {
      const now = Date.now();
      if (g.phase !== 'play' || now < g.endsAt - g.dur || now >= g.endsAt) return;
      if (who !== g.describer) return;   // only the describer marks got / skip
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
    <p class="hint">Describe the word in any language, without saying it. Your partner guesses the English word out loud.</p>
    <div class="label">Time per turn</div>
    <div class="seg">${TIMES.map(([v, l]) => opt('duration', v, l, s.duration)).join('')}</div>
    <div class="label">Category</div>
    <div class="seg cats">${CHOICES.map(([v, l]) => opt('category', v, l, s.category || 'mix')).join('')}</div>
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
        ${g.card.cat ? `<div class="cat">${esc(g.card.cat)}</div>` : ''}<div class="word">${esc(g.card.word)}</div>
      </div>
      <div class="grow"></div>
      <div class="btns2">
        <button class="big skip" data-a="${act('dskip')}">⏭ Skip</button>
        <button class="big ok" data-a="${act('dgot')}">✅ Got it</button>
      </div>
    </div>`;
  }

  const last = g.results.at(-1);
  // The guesser gets the word's category as a clue (never the word itself).
  const cat = g.category === 'mix' || !POOLS[g.category]
    ? (g.card && g.card.cat) || '🎲 Anything'
    : (CHOICES.find(([v]) => v === g.category) || [])[1];
  return `<div class="screen">${top('Describe it')}${hud}
    <div class="card clue"><div class="cat">Clue: the category is</div><div class="word">${esc(cat)}</div></div>
    <div class="guess-msg"><h2>🗣 Guess out loud!</h2><p>${c.name(g.describer)} is describing</p></div>
    <div class="last">${last ? `Last word: ${ICON[last.res]} ${esc(last.word)}` : '&nbsp;'}</div>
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
    <button class="link" data-a="${act('dsettings')}">Change time or category</button>
  </div>`;
}
