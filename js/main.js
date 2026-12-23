// Us Two: screens, lobby, scores and state sync.
// The host phone owns the game state: it applies every action (its own and the guest's)
// and sends the full state to the guest after each change.
import { Net } from './net.js';
import { esc, other, act, APP_VERSION, roomCode, shareInvite } from './util.js';
import { openHelp } from './help.js';
import * as describe from './describe.js';
import * as knowme from './knowme.js';
import * as guessme from './guessme.js';
import * as wave from './wavelength.js';
import * as lineup from './lineup.js';
import * as dice from './dice.js';
import * as finish from './finish.js';

const MODES = { describe, knowme, guessme, wave, lineup, dice, finish };
const SESSION_KEY = 'ustwo-session';
const NAME_KEY = 'ustwo-name';
const DECKS_KEY = 'ustwo-decks';   // which words/questions are still unseen, kept across sessions
const app = document.getElementById('app');
document.title = 'Us Two';
const net = new Net();

let me = null;          // 'h' (host) | 'g' (guest)
let code = null;        // room code
let state = null;       // shared game state
let screen = 'home';    // pre-game screens: home | busy | waiting | gone
let busyText = '';
let goneText = '';
let homeMsg = '';
let link = 'ok';        // ok | lost | left
let lastCounting = null;
let inviteCode = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

const timeLeft = (g) => Math.max(0, (g && g.endsAt ? g.endsAt : 0) - Date.now());
const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const myName = () => localStorage.getItem(NAME_KEY) || 'Partner';

function newState(hostName) {
  return {
    players: { h: hostName, g: null },
    settings: { duration: 60, category: 'mix' },
    scores: { describe: { h: 0, g: 0 }, guessme: { h: 0, g: 0 }, knowme: { rounds: 0, best: null, last: null }, wave: { rounds: 0, best: null, last: null }, lineup: { rounds: 0, best: null, last: null } },
    game: null,
    decks: loadDecks(),
  };
}

// ---------- state sync
function loadDecks() {
  try { return JSON.parse(localStorage.getItem(DECKS_KEY)) || {}; } catch { return {}; }
}

function save() {
  if (me === 'h' && state) { try { localStorage.setItem(DECKS_KEY, JSON.stringify(state.decks || {})); } catch {} }
  const data = { role: me, code };
  if (me === 'h') data.state = state;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
}

function broadcast() {
  if (me !== 'h' || !state) return;
  const { decks, ...s } = state;
  if (s.game && s.game.endsAt) s.game = { ...s.game, remaining: s.game.endsAt - Date.now() };
  net.send({ t: 'state', s });
}

function commit() { save(); broadcast(); render(); }

function apply(a, who) {
  if (!state || !a || typeof a.type !== 'string') return;
  try {
    if (a.type === 'mode' && MODES[a.mode]) state.game = MODES[a.mode].start(state, who);
    else if (a.type === 'lobby') state.game = null;
    else if (state.game) {
      const r = MODES[state.game.mode].apply(state, a, who);
      if (r && r.skip) return;   // ignored action: nothing changed, don't redraw
      if (r && r.live) {
        // Frequent small update (e.g. a needle being dragged): skip the full re-render.
        if (who === 'h') net.send({ t: 'live', v: state.game.needle });
        else MODES[state.game.mode].patch(state);
        return;
      }
    }
  } catch (e) { console.error(e); }
  commit();
}

function quiet(a) {
  if (me === 'h') apply(a, 'h');
  else net.send({ t: 'act', a });
}

function dispatch(a) {
  if (navigator.vibrate) navigator.vibrate(12);
  quiet(a);
}

net.onMessage = (m) => {
  if (me === 'h') {
    if (!state) return;
    if (m.t === 'hello') { state.players.g = String(m.name || 'Partner').slice(0, 16); link = 'ok'; commit(); }
    else if (m.t === 'act') apply(m.a, 'g');
    else if (m.t === 'bye') { link = 'left'; render(); }
  } else {
    if (m.t === 'state') {
      const s = m.s;
      if (s.game && s.game.remaining != null) s.game.endsAt = Date.now() + s.game.remaining;
      state = s;
      render();
    } else if (m.t === 'live') {
      if (state && state.game && state.game.mode === 'wave') { state.game.needle = m.v; MODES.wave.patch(state); }
    } else if (m.t === 'bye') {
      net.closed = true;
      showGone(`${(state && state.players.h) || 'Your partner'} closed the room.`);
    }
  }
};

net.onStatus = (st) => {
  if (st === 'connected') {
    link = 'ok';
    if (me === 'g') net.send({ t: 'hello', name: myName() });
  } else if (st === 'lost' || st === 'reconnecting') {
    if (link !== 'left') link = 'lost';
  } else if (st === 'gone') {
    showGone(me === 'g' ? "Couldn't reconnect to the room." : 'Lost connection to the internet.');
    return;
  }
  render();
};

// ---------- screens
function render() {
  let html, ctxForMount = null;
  if (state && (me === 'g' || state.players.g)) {
    const ctx = { me, other: other(me), name: (id) => esc(state.players[id] || '…'), timeLeft, fmt, dispatch, quiet };
    const g = state.game;
    html = banner() + (g ? MODES[g.mode].view(state, ctx) : lobby(ctx));
    ctxForMount = ctx;
    lastCounting = g && g.phase === 'play' && g.dur ? timeLeft(g) > g.dur : null;
  } else {
    html = VIEWS[screen]();
  }
  app.innerHTML = html;
  if (ctxForMount && state.game && MODES[state.game.mode].mount) MODES[state.game.mode].mount(state, app, ctxForMount);
  tickTimers();
  wake(!!(state && state.game));
}

function banner() {
  if (link === 'ok') return '';
  const p = esc(state.players[other(me)] || 'Your partner');
  const txt = me === 'g' ? 'Connection lost. Reconnecting…'
    : link === 'left' ? `${p} left. They can rejoin with code ${esc(code)}.`
    : `Waiting for ${p} to reconnect…`;
  return `<div class="banner">${txt}</div>`;
}

function lobby(c) {
  const s = state.scores, n = c.name;
  const card = (mode, emoji, title, sub) =>
    `<button class="mode" data-a="${act('mode', { mode })}"><span class="emoji">${emoji}</span><span><b>${title}</b><small>${sub}</small></span></button>`;
  const km = s.knowme.rounds ? `Best ${s.knowme.best}/${knowme.ROUND} · Last ${s.knowme.last}/${knowme.ROUND}` : 'Not played yet';
  const wv = s.wave && s.wave.rounds ? `Best ${s.wave.best}/${wave.MAX} · Last ${s.wave.last}/${wave.MAX}` : 'Not played yet';
  const L = lineup.LEVELS.length;
  const lu = s.lineup && s.lineup.rounds ? `Best ${s.lineup.best}/${L} levels · Last ${s.lineup.last}/${L}` : 'Not played yet';
  return `<div class="screen">
    <header class="lobby-head"><h1 class="logo">Us Two</h1><p>${n('h')} <span class="heart">♥</span> ${n('g')}</p></header>
    <div class="modes">
      ${card('describe', '🗣', 'Describe it', 'Describe the word, your partner guesses it')}
      ${card('knowme', '💞', 'Know Me', 'Answer the same. How in sync are you?')}
      ${card('guessme', '🤔', 'Guess Me', 'Guess your partner’s answer out loud')}
      ${card('wave', '🌊', 'Wavelength', 'Give a clue, find the spot on the scale')}
      ${card('lineup', '🔢', 'Line Up', 'Describe your secret numbers, play them in order')}
      ${card('dice', '🎲', 'Liar’s Dice 吹牛', 'Roll, bid out loud, call 开 to reveal')}
      ${card('finish', '🎴', 'Finish the Deck', 'Red or black? Wrong = drink. Play until the cards run out')}
    </div>
    <section class="scoreboard"><h3>This session</h3>
      <div class="sc-row"><span>🗣 Describe it</span><span>${n('h')} ${s.describe.h} · ${n('g')} ${s.describe.g}</span></div>
      <div class="sc-row"><span>💞 Know Me</span><span>${km}</span></div>
      <div class="sc-row"><span>🤔 Guess Me</span><span>${n('h')} ${s.guessme.h} · ${n('g')} ${s.guessme.g}</span></div>
      <div class="sc-row"><span>🌊 Wavelength</span><span>${wv}</span></div>
      <div class="sc-row"><span>🔢 Line Up</span><span>${lu}</span></div>
    </section>
    <div class="grow"></div>
    <div class="foot"><span>Room ${esc(code)} · v${APP_VERSION}</span><button class="link" data-ui="leave">Leave</button></div>
  </div>`;
}

const nameInput = () =>
  `<label class="label" for="name">Your name</label>
   <input id="name" maxlength="16" value="${esc(localStorage.getItem(NAME_KEY) || '')}" placeholder="e.g. Alex" autocomplete="nickname">`;

const VIEWS = {
  home: () => {
    const head = `<h1 class="logo">Us Two</h1><p class="tag">Little games for your calls 💞</p>`;
    const msg = `<p class="msg" id="msg">${esc(homeMsg)}</p>`;
    if (inviteCode) {
      return `<div class="screen center">${head}<div class="stack">${nameInput()}
        <button class="primary" data-ui="join-invite">Join room ${esc(inviteCode)}</button>${msg}
        <button class="link" data-ui="forget-invite">Create my own room instead</button></div></div>`;
    }
    return `<div class="screen center">${head}<div class="stack">${nameInput()}
      <button class="primary" data-ui="create">Create a room</button>
      <div class="or">or join your partner's room</div>
      <div class="row"><input id="code" class="code-in" maxlength="4" placeholder="CODE" autocapitalize="characters" autocomplete="off" spellcheck="false">
      <button data-ui="join">Join</button></div>${msg}
      <button class="link" data-ui="chooser">‹ Back</button></div></div>`;
  },
  busy: () => `<div class="screen center"><div class="spinner"></div><p class="tag">${esc(busyText)}</p>
    <button class="link" data-ui="leave">Cancel</button></div>`,
  waiting: () => `<div class="screen center">
    ${roomCode(code)}
    <p class="tag pulse">Waiting for your partner to join…</p>
    <button class="link" data-ui="leave">Cancel</button></div>`,
  gone: () => `<div class="screen center"><div class="huge">😕</div><p>${esc(goneText)}</p>
    <button class="primary" data-ui="home">Back to start</button></div>`,
};

function homeError(text) {
  homeMsg = text;
  const el = document.getElementById('msg');
  if (screen === 'home' && el) el.textContent = text;
  else { screen = 'home'; render(); }
}

function showGone(text) {
  sessionStorage.removeItem(SESSION_KEY);
  state = null;
  goneText = text;
  screen = 'gone';
  render();
}

// ---------- actions on this phone only
function readName() {
  const v = ((document.getElementById('name') || {}).value || '').trim().slice(0, 16);
  if (!v) { homeError('Enter your name first.'); return null; }
  localStorage.setItem(NAME_KEY, v);
  return v;
}

async function startHost() {
  me = 'h';
  screen = 'busy'; busyText = 'Creating your room…'; render();
  try {
    code = await net.host();
    state = newState(myName());
    save();
    screen = 'waiting'; render();
  } catch (e) {
    console.error(e);
    me = null;
    homeError("Couldn't create a room. Check your internet and try again.");
  }
}

async function startGuest(c) {
  me = 'g'; code = c;
  screen = 'busy'; busyText = `Joining room ${c}…`; render();
  try {
    await net.join(c);
    save();
    if (!state) { busyText = 'Connected! Loading…'; render(); }
  } catch (e) {
    console.error(e);
    me = null; code = null;
    homeError(e && e.type === 'peer-unavailable' ? `Room ${c} not found. Check the code.` : "Couldn't connect. Try again.");
  }
}

async function leave() {
  sessionStorage.removeItem(SESSION_KEY);
  await net.leave();
  location.href = location.pathname;
}

async function ui(action) {
  switch (action) {
    case 'create': if (readName()) await startHost(); break;
    case 'join': {
      if (!readName()) return;
      const c = ((document.getElementById('code') || {}).value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length !== 4) return homeError('Enter the 4-letter room code.');
      await startGuest(c);
      break;
    }
    case 'join-invite': if (readName()) await startGuest(inviteCode); break;
    case 'forget-invite': inviteCode = ''; history.replaceState(null, '', location.pathname); render(); break;
    case 'chooser': location.href = location.pathname; break;
    case 'help': if (state && state.game) openHelp(state.game.mode); break;
    case 'share': shareInvite('room', code, 'Us Two'); break;
    case 'leave': case 'home': leave(); break;
  }
}

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a],[data-ui]');
  if (!el || el.disabled) return;
  if (el.dataset.confirm && !confirm(el.dataset.confirm)) return;
  if (el.dataset.ui) ui(el.dataset.ui);
  else { try { dispatch(JSON.parse(el.dataset.a)); } catch (err) { console.error(err); } }
});
app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'code') ui('join');
  else if (e.target.id === 'name' && inviteCode) ui('join-invite');
});

// ---------- timers
function tickTimers() {
  const g = state && state.game;
  if (!g || !g.endsAt || !g.dur) return;
  const tl = timeLeft(g);
  app.querySelectorAll('[data-timer]').forEach((el) => {
    if (el.dataset.timer === 'count') el.textContent = Math.max(1, Math.ceil((tl - g.dur) / 1000));
    else { const r = Math.min(tl, g.dur); el.textContent = fmt(r); el.classList.toggle('low', r <= 10000); }
  });
}

setInterval(() => {
  if (me === 'h' && state && state.game) {
    const m = MODES[state.game.mode];
    if (m.tick && m.tick(state)) { commit(); return; }
  }
  const g = state && state.game;
  if (g && g.phase === 'play' && g.dur) {
    const counting = timeLeft(g) > g.dur;
    if (counting !== lastCounting) render(); else tickTimers();   // full re-render only when the countdown ends
  }
}, 200);

// ---------- keep the screen awake during a game
let wakeLock = null, wakePending = false;
async function wake(on) {
  if (!('wakeLock' in navigator)) return;
  if (on && !wakeLock && !wakePending && document.visibilityState === 'visible') {
    wakePending = true;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch {}
    wakePending = false;
  } else if (!on && wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') wake(!!(state && state.game));
});

// ---------- resume after a reload (e.g. the phone killed the tab while on the call)
async function resume() {
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch {}
  if (!saved || !saved.code) { render(); return; }
  me = saved.role; code = saved.code;
  if (me === 'h' && saved.state) {
    state = saved.state;
    if (state.game && !MODES[state.game.mode]) state.game = null;   // a game an update removed
    link = 'lost';
    screen = 'busy'; busyText = `Reopening room ${code}…`;
    render();
    try {
      await net.host(code, 10);
      if (!state.players.g) screen = 'waiting';
      render();
    } catch { showGone(`Couldn't reopen room ${code}.`); }
  } else if (me === 'g') {
    screen = 'busy'; busyText = `Rejoining room ${code}…`;
    render();
    try { await net.join(code, 30000, true); save(); }
    catch { sessionStorage.removeItem(SESSION_KEY); me = null; code = null; homeError("Couldn't rejoin the room."); }
  } else {
    render();
  }
}

resume();
