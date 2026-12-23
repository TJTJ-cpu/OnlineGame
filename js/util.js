// Shown in the lobby; bump on every update so you can check every phone has the newest version.
export const APP_VERSION = '2.6';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const other = (id) => (id === 'h' ? 'g' : 'h');

// Value for a data-a attribute: a game action sent to the host.
export const act = (type, extra = {}) => esc(JSON.stringify({ type, ...extra }));

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Draw a random index from a deck kept in the state (and saved on the host phone between sessions),
// so nothing repeats until every card has been seen. The size is part of the key, so adding
// new content starts a fresh deck.
export function drawCard(state, key, size) {
  state.decks ||= {};
  const k = `${key}:${size}`;
  let deck = state.decks[k];
  if (!deck || !deck.length) deck = state.decks[k] = shuffle([...Array(size).keys()]);
  return deck.pop();
}

// Fill {n}/{p} placeholders with names (escaped, highlighted).
export const fill = (text, vars) => esc(text).replace(/\{(\w)\}/g, (_, k) => `<b>${esc(vars[k])}</b>`);

// Room code box with a small invite-link button under the code.
export const roomCode = (code) => `<div class="roomcode">Room Code: <b>${esc(code)}</b>
  <button class="invite" data-ui="share">🔗 Share invite link</button></div>`;

// Share a link that opens straight into the room (param: 'room' for Us Two, 'all' for Us All).
export async function shareInvite(param, code, title) {
  const url = `${location.origin}${location.pathname}?${param}=${code}`;
  try {
    if (navigator.share) { await navigator.share({ title, text: `Join my room: ${code}`, url }); return; }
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

// Opens the "How to play" sheet for the current game (see help.js).
export const helpBtn = '<button class="help" data-ui="help" aria-label="How to play">?</button>';

export const top = (title, right = '') =>
  `<header class="top"><button class="back" data-a="${act('lobby')}">‹ Lobby</button><h2>${title}</h2><span class="top-r">${right}${helpBtn}</span></header>`;
