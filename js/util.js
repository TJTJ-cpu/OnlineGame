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

// Draw a random index from a deck kept in the shared state, so nothing repeats until the deck runs out.
export function drawCard(state, key, size) {
  state.decks ||= {};
  let deck = state.decks[key];
  if (!deck || !deck.length) deck = state.decks[key] = shuffle([...Array(size).keys()]);
  return deck.pop();
}

// Fill {n}/{p} placeholders with names (escaped, highlighted).
export const fill = (text, vars) => esc(text).replace(/\{(\w)\}/g, (_, k) => `<b>${esc(vars[k])}</b>`);

export const top = (title, right = '') =>
  `<header class="top"><button class="back" data-a="${act('lobby')}">‹ Lobby</button><h2>${title}</h2><span class="top-r">${right}</span></header>`;
