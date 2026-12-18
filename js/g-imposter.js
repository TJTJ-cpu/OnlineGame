// Imposter: everyone gets the same secret word except one player, who only sees the category.
// Go around saying one-word clues out loud, then vote. A caught imposter gets one guess at the word.
import { CATEGORIES } from '../data/words.js';
import { esc, act, drawCard, shuffle } from './util.js';
import { onlineIds, present, nm, names, tooSoon, gtop, waitLine, playerGrid, bars, tally, addScore, spectator } from './party.js';

export const MIN = 3;
const cap = (w) => w.replace(/(^|\s)\S/g, (m) => m.toUpperCase());
// Concrete words only (feelings are too vague to give clues about).
const POOL = CATEGORIES.filter((c) => c.id !== 'feelings')
  .flatMap((c) => c.words.map((w) => [cap(w), `${c.emoji} ${c.label}`]));

let peek = { key: null, on: false };   // is this phone's secret card turned over (per round)

export function start(state) {
  const ids = shuffle(onlineIds(state));
  const [word, cat] = POOL[drawCard(state, 'imp', POOL.length)];
  return {
    mode: 'imp', phase: 'look', ids, word, cat, round: Date.now(),
    imposter: ids[Math.floor(Math.random() * ids.length)],
    first: ids[Math.floor(Math.random() * ids.length)],
    seen: {}, votes: {}, at: Date.now(),
  };
}

function count(state, g) {
  const { count, top } = tally(g.votes);
  g.count = count;
  g.top = top;
  // Caught only if the imposter alone got the most votes; a tie lets them escape.
  if (top.length === 1 && top[0] === g.imposter) { g.phase = 'guess'; g.at = Date.now(); }
  else finish(state, g, 'escaped');
}

function finish(state, g, outcome) {
  g.outcome = outcome;
  g.phase = 'result';
  g.at = Date.now();
  if (outcome === 'caught') for (const id of g.ids) { if (id !== g.imposter) addScore(state, 'imp', id, 1); }
  else addScore(state, 'imp', g.imposter, outcome === 'escaped' ? 2 : 1);
}

export function recheck(state) {
  const g = state.game;
  const live = present(state, g.ids);
  if (g.phase === 'look' && live.every((id) => g.seen[id])) { g.phase = 'talk'; g.at = Date.now(); }
  else if (g.phase === 'vote' && Object.keys(g.votes).length && live.every((id) => id in g.votes)) count(state, g);
}

export function apply(state, a, who) {
  const g = state.game;
  const inGame = g.ids.includes(who);
  if (a.type === 'imseen' && g.phase === 'look' && inGame) {
    g.seen[who] = true;
    recheck(state);
  } else if (a.type === 'imtalk' && g.phase === 'look') {
    g.phase = 'talk'; g.at = Date.now();
  } else if (a.type === 'imtovote' && g.phase === 'talk') {
    if (tooSoon(g)) return { skip: true };
    g.phase = 'vote'; g.at = Date.now();
  } else if (a.type === 'imvote' && g.phase === 'vote' && inGame && g.ids.includes(a.id) && a.id !== who) {
    g.votes[who] = a.id;
    recheck(state);
  } else if (a.type === 'imforce' && g.phase === 'vote' && Object.keys(g.votes).length) {
    count(state, g);
  } else if (a.type === 'imguess' && g.phase === 'guess' && who !== g.imposter) {
    if (tooSoon(g)) return { skip: true };
    finish(state, g, a.ok ? 'guessed' : 'caught');
  } else if (a.type === 'imagain' && g.phase === 'result') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state);
  } else return { skip: true };
}

function secret(g, me) {
  if (peek.key !== g.round) peek = { key: g.round, on: false };
  const inner = me === g.imposter
    ? `<div class="kicker">You are</div><div class="word">🕵️ The Imposter</div><div class="cat">Category: ${esc(g.cat)}</div><p class="sub">Blend in. Figure out the word from the clues.</p>`
    : `<div class="cat">${esc(g.cat)}</div><div class="word">${esc(g.word)}</div><p class="sub">One of you doesn't know this word.</p>`;
  return `<button class="secret${peek.on ? ' show' : ''}" data-peek>
    <span class="s-front">👆 Tap to see your secret<small>Don't let anyone see your screen</small></span>
    <span class="s-back">${inner}<small>Tap to hide</small></span>
  </button>`;
}

export function view(state, c) {
  const g = state.game;
  const head = gtop('Imposter');
  const inGame = g.ids.includes(c.me);

  if (g.phase === 'result') {
    const imp = `<b>${nm(state, g.imposter)}</b>`;
    const title = g.outcome === 'caught' ? `🎉 Caught! ${imp} was the imposter.`
      : g.outcome === 'guessed' ? `🕵️ ${imp} was caught, but guessed the word!`
      : `🕵️ The imposter got away! It was ${imp}.`;
    const crewWins = g.outcome === 'caught';
    const drink = state.settings.drinks
      ? `<p class="drink">🍺 ${crewWins ? `${imp} drinks!` : 'Everyone else drinks!'}</p>` : '';
    return `<div class="screen">${head}
      <div class="verdict ${crewWins ? 'good' : 'bad'}">${crewWins ? 'The group wins' : 'The imposter wins'}</div>
      <p class="big-msg center-text">${title}</p>
      <div class="answers"><div><small>The word</small><b>${esc(g.word)}</b></div><div><small>Category</small><b>${esc(g.cat)}</b></div></div>
      ${drink}
      ${g.count && Object.keys(g.count).length ? `<p class="kicker center-text">Votes</p>${bars(state, g.count, [g.imposter])}` : ''}
      <div class="grow"></div>
      <button class="primary" data-a="${act('imagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  if (!inGame) return `<div class="screen">${head}${spectator()}</div>`;

  if (g.phase === 'look') {
    const ready = g.seen[c.me];
    return `<div class="screen">${head}
      <p class="hint center-text">Everyone gets the same word, except the imposter.</p>
      ${secret(g, c.me)}
      <div class="grow"></div>
      ${waitLine(state, g.ids, Object.keys(g.seen), 'ready')}
      ${ready ? '' : `<button class="primary" data-a="${act('imseen')}">Got it ✓</button>`}
      ${ready ? `<button class="link" data-a="${act('imtalk')}" data-confirm="Start without waiting for everyone?">Start anyway</button>` : ''}
    </div>`;
  }

  if (g.phase === 'talk') {
    return `<div class="screen">${head}
      <div class="center-block"><div class="kicker">Clue time</div>
      <p class="big-msg">${names(state, [g.first])} starts.</p></div>
      <p class="hint center-text">Go around the circle. Each person says <b>one word</b> about the secret word. Too obvious and the imposter learns it; too vague and you look suspicious. Do one or two rounds, then vote.</p>
      ${secret(g, c.me)}
      <div class="grow"></div>
      <button class="primary" data-a="${act('imtovote')}">🗳 Time to vote</button>
    </div>`;
  }

  if (g.phase === 'vote') {
    return `<div class="screen">${head}
      <div class="question small">Who is the imposter?</div>
      ${playerGrid(state, g.ids.filter((id) => id !== c.me), 'imvote', g.votes[c.me])}
      <p class="hint center-text">You can change your vote until everyone's in.</p>
      ${waitLine(state, g.ids, Object.keys(g.votes), 'voted', 'imforce')}
      <div class="grow"></div>
      ${secret(g, c.me)}
    </div>`;
  }

  // guess: the imposter was voted out and gets one try at the word.
  const imp = names(state, [g.imposter]);
  return `<div class="screen">${head}
    <div class="verdict good">Caught! 🎯</div>
    <p class="big-msg center-text">${imp} was the imposter.</p>
    ${bars(state, g.count, [g.imposter])}
    ${c.me === g.imposter
      ? `<div class="waiting">Last chance! Guess the word <b>out loud</b>.<br>Category: ${esc(g.cat)}</div>`
      : `<p class="hint center-text">${imp} gets one guess at the word out loud. The word was <b>${esc(g.word)}</b>. Did they get it?</p>
         <div class="choices"><button class="ok big" data-a="${act('imguess', { ok: true })}">✓ Got it</button><button class="wrong big" data-a="${act('imguess', { ok: false })}">✗ Wrong</button></div>`}
    <div class="grow"></div>
  </div>`;
}

export function mount(state, root) {
  const s = root.querySelector('[data-peek]');
  if (s) s.addEventListener('click', () => { peek.on = !peek.on; s.classList.toggle('show', peek.on); });
}
