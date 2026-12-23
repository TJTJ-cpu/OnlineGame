// Kings Cup: take turns drawing from one shared deck; every card has a rule.
// The 4th King ends the game (that player drinks the King's Cup).
import { esc, act, drawCard } from './util.js';
import { KINGS_IDEAS, KINGS_LABEL } from '../data/kings.js';
import { RANKS, newDeck, rankOf, cardFace, cardBack } from './cards.js';
import { onlineIds, present, nm, names, tooSoon, gtop, playerGrid } from './party.js';

export const MIN = 2;
const MAX_RULES = 8;

export const RULES = {
  A: ['🌊 Waterfall', 'Everyone starts drinking at the same time. You can’t stop until the person before you stops. The drawer goes first.'],
  2: ['👉 You', 'Pick someone to drink.'],
  3: ['🙋 Me', 'You drink.'],
  4: ['👇 Floor', 'Everyone touches the floor. Last one drinks.'],
  5: ['🙋‍♂️ Guys', 'All the guys drink.'],
  6: ['🙋‍♀️ Girls', 'All the girls drink.'],
  7: ['☝️ Heaven', 'Everyone points up. Last one drinks.'],
  8: ['🤝 Mate', 'Pick a mate. They drink every time you drink, until the next 8.'],
  9: ['🎤 Rhyme', 'Say a word. Go around: each person says a word that rhymes. First to fail or repeat drinks.'],
  10: ['📂 Categories', 'Pick a category (e.g. car brands). Go around naming things in it. First to fail drinks.'],
  J: ['📜 Make a Rule', 'Make a rule everyone must follow for the rest of the game. Anyone who breaks it drinks.'],
  Q: ['❓ Question Master', 'You’re the Question Master until the next Queen. Anyone who answers a question you ask drinks.'],
  K: ['👑 King’s Cup', 'Pour some of your drink into the King’s Cup. Whoever draws the 4th King drinks the whole cup!'],
};

let rulesOpen = false;   // the 📖 rules sheet on this phone

export function start(state) {
  return {
    mode: 'kc', phase: 'play', order: onlineIds(state), turn: 0, deck: newDeck(),
    card: null, drawer: null, kings: 0, qm: null, mate: null, rules: [], pending: null, at: Date.now(),
  };
}

// Whose turn it is: the next player in the circle who is still here.
function current(state, g) {
  for (let k = 0; k < g.order.length; k++) {
    const i = (g.turn + k) % g.order.length;
    if (present(state, [g.order[i]]).length) return i;
  }
  return g.turn % g.order.length;
}

const advance = (state, g) => { g.turn = (current(state, g) + 1) % g.order.length; };

export function join(state, id) {
  const g = state.game;
  if (!g.order.includes(id)) g.order.push(id);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'kdraw' && g.phase === 'play' && !g.pending && g.order[current(state, g)] === who) {
    if (tooSoon(g)) return { skip: true };
    const c = g.deck.pop();
    g.card = c;
    g.drawer = who;
    g.at = Date.now();
    const r = rankOf(c);
    const ideas = KINGS_IDEAS[r];
    g.idea = ideas ? ideas[drawCard(state, 'kc-' + r, ideas.length)] : null;
    if (r === 'K') { g.kings++; if (g.kings >= 4) { g.phase = 'over'; return; } }
    else if (r === 'Q') g.qm = who;
    else if (r === '8') { g.mate = null; g.pending = 'mate'; }
    else if (r === 'J') g.pending = 'rule';
    advance(state, g);
  } else if (a.type === 'kmate' && g.pending === 'mate' && (who === g.drawer || !present(state, [g.drawer]).length)
             && a.id !== g.drawer && g.order.includes(a.id)) {
    g.mate = [g.drawer, a.id];
    g.pending = null;
  } else if (a.type === 'krule' && g.pending === 'rule' && (who === g.drawer || !present(state, [g.drawer]).length)) {
    const text = String(a.text || '').trim().slice(0, 80);
    if (text) { g.rules.push(text); if (g.rules.length > MAX_RULES) g.rules.shift(); }
    g.pending = null;
  } else if (a.type === 'kskip' && g.phase === 'play') {
    // Someone stepped away: drop what we're waiting for, or move past their turn.
    if (g.pending) g.pending = null; else advance(state, g);
  } else if (a.type === 'kagain' && g.phase === 'over') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state);
  } else return { skip: true };
}

function kingText(g) {
  if (g.kings >= 4) return '👑 The 4th King! Drink the whole King’s Cup! 🍻';
  return `Pour some of your drink into the King’s Cup. (${g.kings}/4 Kings)`;
}

function rulesSheet() {
  const rows = RANKS.map((r) => [r, RULES[r]]).map(([r, [t, d]]) => `<div class="rule"><b>${r}</b><span><b>${t}</b><br>${d}</span></div>`).join('');
  return `<div class="sheet${rulesOpen ? ' open' : ''}" data-sheet><div class="sheet-in">
    <div class="sheet-head"><h3>📖 Kings Cup rules</h3><button data-close>✕</button></div>${rows}</div></div>`;
}

function roles(state, g) {
  const items = [];
  if (g.qm) items.push(`<div>❓ Question Master: <b>${nm(state, g.qm)}</b></div>`);
  if (g.mate) items.push(`<div>🤝 Mates: ${names(state, g.mate)}</div>`);
  for (const r of g.rules) items.push(`<div>📜 ${esc(r)}</div>`);
  return items.length ? `<div class="roles">${items.join('')}</div>` : '';
}

export function view(state, c) {
  const g = state.game;
  const head = `${gtop('Kings Cup', `${g.deck.length} left`)}
    <div class="kc-bar"><span>👑 Kings drawn <b>${g.kings}/4</b></span><button class="pill" data-rules>📖 Rules</button></div>`;

  const ruleNow = () => {
    if (!g.card) return '';
    const [title, desc] = RULES[rankOf(g.card)];
    return `<div class="rule-now"><div class="kicker">${nm(state, g.drawer)} drew</div><h2>${title}</h2>
      <p>${rankOf(g.card) === 'K' ? kingText(g) : desc}</p>
      ${g.idea ? `<p class="idea">💡 ${KINGS_LABEL[rankOf(g.card)]}: <b>${esc(g.idea)}</b></p>` : ''}</div>`;
  };
  const face = g.card ? cardFace(g.card) : cardBack('Tap to draw');

  if (g.phase === 'over') {
    return `<div class="screen">${head}${face}${ruleNow()}
      <div class="verdict good">🍻 ${nm(state, g.drawer)} drinks the King’s Cup!</div>
      <div class="grow"></div>
      <button class="primary" data-a="${act('kagain')}">New game</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
      ${rulesSheet()}</div>`;
  }

  // Above the card: whose turn it is. Below the rule: anything the drawer still has to do.
  let turn, task = '', skip = '';
  const drawerHere = present(state, [g.drawer]).length > 0;
  const canResolve = c.me === g.drawer || !drawerHere;
  const turnId = g.order[current(state, g)];
  const myTurn = !g.pending && turnId === c.me;
  if (g.pending) {
    const doing = g.pending === 'mate' ? 'picking a mate' : 'making a rule';
    turn = canResolve ? `<div class="turn me">${g.pending === 'mate' ? '🤝 Pick your mate below' : '📜 Make your rule below'}</div>`
      : `<div class="turn">⏳ ${nm(state, g.drawer)} is ${doing}…</div>`;
    if (canResolve && g.pending === 'mate') {
      task = playerGrid(state, present(state, g.order).filter((id) => id !== g.drawer), 'kmate');
    } else if (canResolve) {
      task = `<div class="row"><input id="rule" maxlength="80" placeholder="Type your rule (optional)"><button data-rule>Add</button></div>
        <button class="link" data-a="${act('krule', { text: '' })}">Just say it out loud</button>`;
    }
  } else if (myTurn) {
    turn = '<div class="turn me">🎴 Your turn: tap the card to draw</div>';
  } else {
    turn = `<div class="turn">🎴 ${nm(state, turnId)}’s turn</div>`;
    skip = `<button class="link" data-a="${act('kskip')}" data-confirm="Skip ${nm(state, turnId)}’s turn?">Skip their turn</button>`;
  }

  return `<div class="screen">${head}
    ${turn}
    <button class="deck-tap" ${myTurn ? `data-a="${act('kdraw')}"` : 'disabled'}>${face}</button>
    ${ruleNow()}
    ${task}
    ${roles(state, g)}
    <div class="grow"></div>
    ${skip}
    ${rulesSheet()}
  </div>`;
}

export function mount(state, root, c) {
  const sheet = root.querySelector('[data-sheet]');
  const open = (on) => { rulesOpen = on; sheet.classList.toggle('open', on); };
  root.querySelector('[data-rules]')?.addEventListener('click', () => open(true));
  root.querySelector('[data-close]')?.addEventListener('click', () => open(false));
  sheet?.addEventListener('click', (e) => { if (e.target === sheet) open(false); });
  const add = root.querySelector('[data-rule]');
  const input = root.querySelector('#rule');
  const send = () => c.dispatch({ type: 'krule', text: input.value });
  if (add) add.addEventListener('click', send);
  if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
}
