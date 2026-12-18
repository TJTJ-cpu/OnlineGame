// Us All: party games for 3–10 people in the same room.
// One phone hosts and owns the game state; every other phone sends its taps to the host
// and gets the full state back after each change.
import { GroupNet } from './groupnet.js';
import { esc, act, APP_VERSION } from './util.js';
import { MAX_PLAYERS, player, onlineIds, colorOf } from './party.js';
import * as ml from './g-mostlikely.js';
import * as gw from './g-wave.js';
import * as imp from './g-imposter.js';
import * as nh from './g-never.js';
import * as kc from './g-kings.js';
import * as dk from './g-deck.js';

const GAMES = { ml, gw, imp, nh, kc, dk };
const MENU = [
  ['ml', '👉', 'Most Likely', 'Who in the group is most likely to…? Vote!'],
  ['gw', '🌊', 'Wavelength', 'One clue, everyone finds the spot'],
  ['imp', '🕵️', 'Imposter', 'One of you doesn’t know the secret word'],
  ['nh', '🙋', 'Never Have I Ever', 'Tap “I have” or “Never”, then reveal'],
  ['kc', '👑', 'Kings Cup', 'Draw a card, follow the rule'],
  ['dk', '🃏', 'Deck of Cards', 'A shared deck for your own games'],
];
const SESSION_KEY = 'usall-session';
const PID_KEY = 'usall-pid';
const NAME_KEY = 'ustwo-name';
const DECKS_KEY = 'usall-decks';

const app = document.getElementById('app');
const net = new GroupNet();
const conns = new Map();   // host only: player id -> connection

let role = null;   // 'h' host | 'g' guest
let me = null;     // my player id ('h' on the host phone)
let code = null;
let state = null;
let screen = 'home';
let busyText = '', goneText = '', homeMsg = '';
let link = 'ok';
let inviteCode = (new URLSearchParams(location.search).get('all') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

document.title = 'Us All';
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0e1a1f');

const myName = () => localStorage.getItem(NAME_KEY) || 'Player';
function myPid() {
  let p = sessionStorage.getItem(PID_KEY);
  if (!p) { p = 'p' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem(PID_KEY, p); }
  return p;
}

function newState(name) {
  return {
    players: [{ id: 'h', name, on: true }],
    settings: { adult: false, drinks: true },
    scores: {},
    game: null,
    decks: loadDecks(),
  };
}

// ---------- state sync
function loadDecks() {
  try { return JSON.parse(localStorage.getItem(DECKS_KEY)) || {}; } catch { return {}; }
}

function save() {
  if (role === 'h' && state) { try { localStorage.setItem(DECKS_KEY, JSON.stringify(state.decks || {})); } catch {} }
  const data = { role, code };
  if (role === 'h') data.state = state;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
}

function broadcast() {
  if (role !== 'h' || !state) return;
  const { decks, ...s } = state;
  net.send({ t: 'state', s });
}

function commit() { save(); broadcast(); render(); }

const game = () => state && state.game && GAMES[state.game.mode];
// Players came or went: a game waiting on everyone may now be able to move on.
function recheck() { const G = game(); if (G && G.recheck) { try { G.recheck(state); } catch (e) { console.error(e); } } }

function apply(a, who) {
  if (!state || !a || typeof a.type !== 'string') return;
  try {
    if (a.type === 'mode') {
      const G = GAMES[a.mode];
      if (!G || onlineIds(state).length < G.MIN) return;
      state.game = G.start(state, who);
    } else if (a.type === 'lobby') {
      state.game = null;
    } else if (a.type === 'set' && (a.key === 'adult' || a.key === 'drinks')) {
      state.settings[a.key] = !state.settings[a.key];
    } else if (a.type === 'kick' && who === 'h' && a.id !== 'h') {
      const c = conns.get(a.id);
      if (c) { net.sendTo(c, { t: 'kicked' }); setTimeout(() => { try { c.close(); } catch {} }, 300); }
      removePlayer(a.id);
      return;
    } else if (state.game) {
      const r = game().apply(state, a, who);
      if (r && r.skip) return;
    } else return;
  } catch (e) { console.error(e); }
  commit();
}

function removePlayer(id) {
  conns.delete(id);
  state.players = state.players.filter((p) => p.id !== id);
  recheck();
  commit();
}

function dispatch(a) {
  if (navigator.vibrate) navigator.vibrate(12);
  if (role === 'h') apply(a, 'h');
  else net.send({ t: 'act', a });
}

net.onMessage = (m, conn) => {
  if (role === 'h') {
    if (!state) return;
    if (m.t === 'hello') {
      const pid = String(m.pid || '').slice(0, 20);
      if (!pid || pid === 'h') return;
      const name = String(m.name || '').trim().slice(0, 16) || 'Player';
      let p = player(state, pid);
      if (!p) {
        if (state.players.length >= MAX_PLAYERS) {
          net.sendTo(conn, { t: 'full' });
          setTimeout(() => { try { conn.close(); } catch {} }, 500);
          return;
        }
        p = { id: pid, name, on: true };
        state.players.push(p);
        const G = game();
        if (G && G.join) G.join(state, pid);
      }
      const old = conns.get(pid);
      conn.pid = pid;
      conns.set(pid, conn);
      if (old && old !== conn) { try { old.close(); } catch {} }
      p.name = name;
      p.on = true;
      recheck();
      commit();
    } else if (m.t === 'act' && conn.pid) {
      apply(m.a, conn.pid);
    } else if (m.t === 'bye' && conn.pid) {
      removePlayer(conn.pid);
    }
  } else {
    if (m.t === 'state') { state = m.s; render(); }
    else if (m.t === 'full') { net.closed = true; showGone(`Room ${esc(code)} is full (${MAX_PLAYERS} players max).`); }
    else if (m.t === 'kicked') { net.closed = true; showGone('You were removed from the room.'); }
    else if (m.t === 'bye') { net.closed = true; showGone(`${esc(hostName())} closed the room.`); }
  }
};

const hostName = () => (state && player(state, 'h') ? player(state, 'h').name : 'The host');

net.onPeerLost = (conn) => {
  const pid = conn.pid;
  if (!pid || conns.get(pid) !== conn || !state) return;
  conns.delete(pid);
  const p = player(state, pid);
  if (p) { p.on = false; recheck(); commit(); }
};

net.onStatus = (st) => {
  if (st === 'connected') {
    link = 'ok';
    if (role === 'g') net.send({ t: 'hello', name: myName(), pid: me });
  } else if (st === 'lost' || st === 'reconnecting') {
    link = 'lost';
  } else if (st === 'gone') {
    showGone(role === 'g' ? "Couldn't reconnect to the room." : 'Lost connection to the internet.');
    return;
  }
  render();
};

// ---------- screens
function render() {
  // Keep whatever is being typed in a text box when the screen redraws.
  const f = document.activeElement;
  const keep = f && f.id && f.tagName === 'INPUT' && app.contains(f) ? { id: f.id, v: f.value, s: f.selectionStart, e: f.selectionEnd } : null;
  let ctx = null;
  if (state) {
    ctx = { me, role, dispatch };
    app.innerHTML = banner() + (state.game ? game().view(state, ctx) : lobby());
  } else {
    app.innerHTML = VIEWS[screen]();
  }
  if (ctx && game() && game().mount) game().mount(state, app, ctx);
  if (keep) {
    const el = document.getElementById(keep.id);
    if (el) { el.value = keep.v; el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch {} }
  }
  wake(!!(state && state.game));
}

function banner() {
  if (role !== 'g' || link === 'ok') return '';
  return '<div class="banner">Connection lost. Reconnecting…</div>';
}

function lobby() {
  const n = onlineIds(state).length;
  const s = state.settings;
  const chips = state.players.map((p) => `<span class="pchip${p.on ? '' : ' off'}${p.id === me ? ' you' : ''}">
      <i class="dot" style="background:${colorOf(state, p.id)}"></i>${esc(p.name)}${p.id === 'h' ? ' ⭐' : ''}${p.on ? '' : ' <small>(away)</small>'}
      ${role === 'h' && p.id !== 'h' && !p.on ? `<button class="x" data-a="${act('kick', { id: p.id })}" data-confirm="Remove ${esc(p.name)} from the room?">✕</button>` : ''}
    </span>`).join('');
  const sw = (key, label, onText, offText) =>
    `<button class="switch${s[key] ? ' on' : ''}" data-a="${act('set', { key })}"><b>${label}</b><small>${s[key] ? onText : offText}</small></button>`;
  const card = ([id, emoji, title, sub]) => {
    const need = GAMES[id].MIN;
    const ok = n >= need;
    return `<button class="mode" ${ok ? `data-a="${act('mode', { mode: id })}"` : 'disabled'}><span class="emoji">${emoji}</span>
      <span><b>${title}</b><small>${ok ? sub : `Needs ${need}+ players`}</small></span></button>`;
  };
  return `<div class="screen">
    <header class="lobby-head"><h1 class="logo">Us All</h1><p>Room <b class="code-inline">${esc(code)}</b> · ${state.players.length}/${MAX_PLAYERS} players</p></header>
    <div class="chips">${chips}</div>
    ${n < 3 ? `<button class="primary" data-ui="share">📤 Invite friends</button><p class="hint center-text">Friends join with code <b>${esc(code)}</b> or the invite link.</p>` : ''}
    <div class="switches">
      ${sw('drinks', '🍺 Drinking mode', 'On: games say who drinks', 'Off: points only')}
      ${sw('adult', '🔞 18+ questions', 'On: spicy ones mixed in', 'Off: clean questions')}
    </div>
    <div class="modes">${MENU.map(card).join('')}</div>
    ${scoreboard()}
    <div class="grow"></div>
    <div class="foot"><span>v${APP_VERSION}</span>${n >= 3 ? '<button class="link" data-ui="share">Invite link</button>' : ''}<button class="link" data-ui="leave" data-confirm="${role === 'h' ? 'Close the room for everyone?' : 'Leave the room?'}">Leave</button></div>
  </div>`;
}

function scoreboard() {
  const gws = state.scores.gw || {}, ims = state.scores.imp || {};
  const ids = state.players.map((p) => p.id).filter((id) => gws[id] != null || ims[id] != null);
  if (!ids.length) return '';
  ids.sort((a, b) => ((gws[b] || 0) + (ims[b] || 0)) - ((gws[a] || 0) + (ims[a] || 0)));
  const rows = ids.map((id) => `<div class="sc-row"><span>${esc(player(state, id).name)}</span><span>🌊 ${gws[id] || 0} · 🕵️ ${ims[id] || 0}</span></div>`).join('');
  return `<section class="scoreboard"><h3>This session</h3>${rows}</section>`;
}

const nameInput = () =>
  `<label class="label" for="name">Your name</label>
   <input id="name" maxlength="16" value="${esc(localStorage.getItem(NAME_KEY) || '')}" placeholder="e.g. Alex" autocomplete="nickname">`;

const VIEWS = {
  home: () => {
    const head = `<h1 class="logo">Us All</h1><p class="tag">Party games for 3–10 friends 🎉</p>`;
    const msg = `<p class="msg" id="msg">${esc(homeMsg)}</p>`;
    if (inviteCode) {
      return `<div class="screen center">${head}<div class="stack">${nameInput()}
        <button class="primary" data-ui="join-invite">Join room ${esc(inviteCode)}</button>${msg}
        <button class="link" data-ui="forget-invite">Create my own room instead</button></div></div>`;
    }
    return `<div class="screen center">${head}<div class="stack">${nameInput()}
      <button class="primary" data-ui="create">Create a room</button>
      <div class="or">or join a friend's room</div>
      <div class="row"><input id="code" class="code-in" maxlength="4" placeholder="CODE" autocapitalize="characters" autocomplete="off" spellcheck="false">
      <button data-ui="join">Join</button></div>${msg}
      <button class="link" data-ui="chooser">‹ Back</button></div></div>`;
  },
  busy: () => `<div class="screen center"><div class="spinner"></div><p class="tag">${esc(busyText)}</p>
    <button class="link" data-ui="leave">Cancel</button></div>`,
  gone: () => `<div class="screen center"><div class="huge">😕</div><p>${goneText}</p>
    <button class="primary" data-ui="home">Back to start</button></div>`,
};

function homeError(text) {
  homeMsg = text;
  const el = document.getElementById('msg');
  if (screen === 'home' && !state && el) el.textContent = text;
  else { screen = 'home'; render(); }
}

function showGone(html) {
  sessionStorage.removeItem(SESSION_KEY);
  state = null;
  goneText = html;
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
  role = 'h'; me = 'h';
  screen = 'busy'; busyText = 'Creating your room…'; render();
  try {
    code = await net.host();
    state = newState(myName());
    commit();
  } catch (e) {
    console.error(e);
    role = me = null;
    homeError("Couldn't create a room. Check your internet and try again.");
  }
}

async function startGuest(c) {
  role = 'g'; me = myPid(); code = c;
  screen = 'busy'; busyText = `Joining room ${c}…`; render();
  try {
    await net.join(c);
    save();
    if (!state) { busyText = 'Connected! Loading…'; render(); }
  } catch (e) {
    console.error(e);
    role = me = code = null;
    homeError(e && e.type === 'peer-unavailable' ? `Room ${c} not found. Check the code.` : "Couldn't connect. Try again.");
  }
}

async function share() {
  const url = `${location.origin}${location.pathname}?all=${code}`;
  try {
    if (navigator.share) { await navigator.share({ title: 'Us All', text: `Join our game! Room ${code}`, url }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Invite link copied!'); }
  catch { prompt('Copy this link and send it:', url); }
}

function toast(text) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  document.body.append(t);
  setTimeout(() => t.remove(), 2000);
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
    case 'share': share(); break;
    case 'chooser': location.href = location.pathname; break;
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

// ---------- resume after a reload
async function resume() {
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch {}
  if (!saved || !saved.code) { render(); return; }
  role = saved.role; code = saved.code;
  if (role === 'h' && saved.state) {
    me = 'h';
    state = saved.state;
    for (const p of state.players) p.on = p.id === 'h';   // everyone else shows as away until they reconnect
    const keep = state;
    state = null;
    screen = 'busy'; busyText = `Reopening room ${code}…`;
    render();
    try {
      await net.host(code, 10);
      state = keep;
      commit();
    } catch { showGone(`Couldn't reopen room ${esc(code)}.`); }
  } else if (role === 'g') {
    me = myPid();
    screen = 'busy'; busyText = `Rejoining room ${code}…`;
    render();
    try { await net.join(code, 30000, true); save(); }
    catch { sessionStorage.removeItem(SESSION_KEY); role = me = code = null; homeError("Couldn't rejoin the room."); }
  } else {
    render();
  }
}

resume();
