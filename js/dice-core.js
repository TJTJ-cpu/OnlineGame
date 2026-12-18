// Liar's Dice (吹牛 / 大话骰), shared by Us Two and Us All.
// Everyone rolls 5 dice that only they can see. Take turns bidding on ALL the dice on the table:
// "3 fives" = there are at least three 5s between everyone. Each bid must raise the count, or keep
// the count and raise the face. Instead of raising, the player whose turn it is can call 开 (open):
// everyone's dice are shown. Enough of them = the caller loses; too few = the bidder loses.
// Options: 1s wild (with 斋 / 飞), and losers either drink or lose a die (last one with dice wins).
import { esc, act, shuffle } from './util.js';

export const DICE = 5;
const rank = (f) => (f === 1 ? 7 : f);   // with wild 1s, a bid on 1s (always 斋) ranks above 6s
const roll = (n) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => a - b);

export function setup(g, ids) {
  Object.assign(g, { phase: 'setup', seats: shuffle([...ids]), wild: g.wild ?? true, lose: g.lose || 'drink', won: g.won || {}, at: Date.now() });
  g.dice = {};
  for (const id of g.seats) g.dice[id] = DICE;
  g.starter = g.seats[0];
}

// A new round: everyone still in rolls. ids = who's at the table (players with dice).
export function newRound(g, ids) {
  g.ids = g.seats.filter((id) => ids.includes(id) && g.dice[id] > 0);
  for (const id of ids) if (!g.ids.includes(id) && g.lose === 'drink') { g.seats.push(id); g.dice[id] = DICE; g.ids.push(id); }
  g.roll = {};
  for (const id of g.ids) g.roll[id] = roll(g.dice[id]);
  g.bid = null;
  g.log = [];
  g.result = null;
  g.turn = g.ids.includes(g.starter) ? g.starter : g.ids[0];
  g.phase = 'bid';
  g.at = Date.now();
}

export const total = (g) => g.ids.reduce((n, id) => n + g.roll[id].length, 0);

// Is (n, f, zhai) a legal bid right now?
export function legal(g, n, f, z) {
  if (!(f >= 1 && f <= 6) || !(n >= 1 && n <= total(g))) return false;
  if (!g.wild) z = false;
  else if (f === 1) z = true;
  const p = g.bid;
  if (!p) {
    if (g.lose !== 'drink') return true;
    // Opening bid in a bar game: more than one per player (斋: at least one per player).
    return n >= Math.min(total(g), z ? g.ids.length : g.ids.length + 1);
  }
  if (!g.wild) return n > p.n || (n === p.n && f > p.f);
  if (p.z === z) return n > p.n || (n === p.n && rank(f) > rank(p.f));
  if (z) return n >= p.n;   // 斋 is harder than the same count with wild 1s
  return n >= p.n * 2;      // 飞: back to wild 1s, at least double the count
}

// The smallest legal bid (where the picker starts).
export function lowest(g) {
  const faces = g.wild ? [[2, false], [3, false], [4, false], [5, false], [6, false], [2, true], [3, true], [4, true], [5, true], [6, true], [1, true]]
    : [[1, false], [2, false], [3, false], [4, false], [5, false], [6, false]];
  for (let n = 1; n <= total(g); n++) for (const [f, z] of faces) if (legal(g, n, f, z)) return { n, f, z };
  return null;
}

const counts = (g, face) => face === g.bid.f || (g.wild && !g.bid.z && face === 1);
export const tally = (g) => g.ids.reduce((n, id) => n + g.roll[id].filter((x) => counts(g, x)).length, 0);

// next(id) = the next player after id who can take a turn (on = still in the room).
export function nextAfter(g, id, on) {
  const i = g.ids.indexOf(id);
  for (let k = 1; k <= g.ids.length; k++) {
    const t = g.ids[(i + k) % g.ids.length];
    if (on(t)) return t;
  }
  return id;
}

export function bid(g, who, a, on) {
  const n = Math.round(Number(a.n)), f = Math.round(Number(a.f));
  const z = g.wild && (f === 1 || !!a.z);
  if (g.phase !== 'bid' || g.turn !== who || !legal(g, n, f, z)) return false;
  g.bid = { n, f, z, by: who };
  g.log.push(g.bid);
  g.turn = nextAfter(g, who, on);
  return true;
}

export function open(g, who) {
  if (g.phase !== 'bid' || g.turn !== who || !g.bid) return false;
  const c = tally(g);
  const holds = c >= g.bid.n;
  const loser = holds ? who : g.bid.by;
  const winner = holds ? g.bid.by : who;
  g.result = { caller: who, c, holds, loser, winner };
  g.won[winner] = (g.won[winner] || 0) + 1;
  if (g.lose === 'die') g.dice[loser]--;
  g.starter = loser;
  g.phase = 'reveal';
  g.at = Date.now();
  return true;
}

// After a reveal: who still has dice. Returns the winner if the game is over (lose-a-die mode).
export function after(g) {
  if (g.lose !== 'die') return null;
  const alive = g.seats.filter((id) => g.dice[id] > 0);
  if (alive.length <= 1) { g.phase = 'done'; g.champ = alive[0] || g.result.winner; g.at = Date.now(); return g.champ; }
  if (!g.dice[g.starter]) g.starter = g.seats[(g.seats.indexOf(g.starter) + 1) % g.seats.length];
  while (!g.dice[g.starter]) g.starter = g.seats[(g.seats.indexOf(g.starter) + 1) % g.seats.length];
  return null;
}

// Settings on the setup screen.
export function set(g, a) {
  if (g.phase !== 'setup') return false;
  if (typeof a.wild === 'boolean') g.wild = a.wild;
  if (a.lose === 'drink' || a.lose === 'die') g.lose = a.lose;
  return true;
}

// ---------- screen pieces

const PIPS = { 1: ['2/2'], 2: ['1/1', '3/3'], 3: ['1/1', '2/2', '3/3'], 4: ['1/1', '1/3', '3/1', '3/3'],
  5: ['1/1', '1/3', '2/2', '3/1', '3/3'], 6: ['1/1', '2/1', '3/1', '1/3', '2/3', '3/3'] };
export const die = (f, cls = '') =>
  `<span class="die f${f} ${cls}">${PIPS[f].map((p) => `<i style="grid-area:${p}"></i>`).join('')}</span>`;

const zhai = (z) => (z ? '<span class="zhai">斋</span>' : '');

export function rulesHtml(g) {
  return `<ul class="ld-rules">
    <li>Everyone rolls ${DICE} dice. Only you can see yours.</li>
    <li>Bid on <b>all</b> the dice on the table: <b>3 × ${die(5, 'sm')}</b> means “at least three 5s between all of us”.</li>
    <li>Each bid raises the count (any face), or keeps the count with a higher face.</li>
    <li>On your turn, call <b>开 Open!</b> instead if you think the last bid is a lie.</li>
    ${g.wild ? `<li>${die(1, 'sm')} are wild and count as any face, unless the bid is <b>斋</b> (1s count only as 1s). A bid on 1s is always 斋. Going back from 斋 to wild (飞) needs double the count.</li>` : ''}
    <li>${g.lose === 'die' ? 'The loser of each round loses a die. Last one with dice wins.' : 'The loser of each round drinks 🍺 and starts the next round.'}</li>
  </ul>`;
}

export function setupHtml(g) {
  const seg = (on, a, label) => `<button class="${on ? 'on' : ''}" data-a="${act('ldset', a)}">${label}</button>`;
  return `<p class="label">1s</p>
    <div class="seg two">${seg(g.wild, { wild: true }, `${die(1, 'sm')} Wild`)}${seg(!g.wild, { wild: false }, 'Just 1s')}</div>
    <p class="label">The loser…</p>
    <div class="seg two">${seg(g.lose === 'drink', { lose: 'drink' }, '🍺 Drinks')}${seg(g.lose === 'die', { lose: 'die' }, '🎲 Loses a die')}</div>
    ${rulesHtml(g)}`;
}

export const myDice = (g, me) => (g.roll && g.roll[me]
  ? `<div class="ld-mine">${g.roll[me].map((f) => die(f, g.wild && f === 1 && !(g.bid && g.bid.z) ? 'wild' : '')).join('')}</div>` : '');

export function bidHtml(g, name) {
  if (!g.bid) return `<div class="ld-bid empty">No bid yet</div>`;
  const b = g.bid;
  return `<div class="ld-bid"><b>${b.n}</b><span>×</span>${die(b.f)}${zhai(b.z)}<small>${name(b.by)}’s bid</small></div>`;
}

export function logHtml(g, name) {
  if (g.log.length < 2) return '';
  return `<div class="ld-log">${g.log.slice(0, -1).slice(-6).map((b) => `<span class="pill">${name(b.by)}: ${b.n} × ${die(b.f, 'sm')}${zhai(b.z)}</span>`).join('')}</div>`;
}

export function table(g, name, me) {
  const s = g.ids.map((id) => `<span class="pill${id === g.turn ? ' on' : ''}">${name(id)} · ${g.roll[id].length}🎲</span>`).join('');
  return `<div class="ld-log">${s}</div><p class="hint center-text">${total(g)} dice on the table${g.turn === me ? '' : ` · ${name(g.turn)}’s turn`}</p>`;
}

// This phone's bid picker (kept locally until "Bid" is tapped).
let pick = { key: null };
export function picker(g) {
  const key = `${g.ids.join()}:${g.log.length}:${JSON.stringify(g.roll)}`;
  if (pick.key !== key) pick = { key, ...(lowest(g) || { n: total(g), f: 6, z: false }) };
  const { n, f, z } = pick;
  const zz = g.wild && (z || f === 1);
  const ok = legal(g, n, f, zz);
  const faces = [1, 2, 3, 4, 5, 6].map((x) => {
    const xz = g.wild && (zz || x === 1);
    return `<button class="ld-face${x === f ? ' sel' : ''}${legal(g, n, x, xz) ? '' : ' dim'}" data-lf="${x}">${die(x)}</button>`;
  }).join('');
  return `<div class="ld-pick">
    <div class="ld-count"><button data-ln="-1">−</button><b>${n}</b><button data-ln="1">+</button></div>
    <div class="ld-faces">${faces}</div>
    ${g.wild ? `<button class="ld-zhai${zz ? ' on' : ''}" data-lz>斋 ${zz ? 'on: 1s count only as 1s' : 'off: 1s are wild'}</button>` : ''}
    <div class="btns2">
      ${g.bid ? `<button class="big ld-open" data-a="${act('ldopen')}" data-confirm="Open? Everyone shows their dice.">开 Open!</button>` : '<span></span>'}
      <button class="primary" data-lbid ${ok ? '' : 'disabled'}>${ok ? `Bid ${n} × ${f}${zz ? ' 斋' : ''}` : 'Too low, raise it'}</button>
    </div>
  </div>`;
}

// Wire up the picker buttons (they only change this phone until "Bid" is tapped).
export function mountPicker(g, root, dispatch) {
  const box = root.querySelector('.ld-pick');
  if (!box) return;
  const redraw = () => { box.outerHTML = picker(g); mountPicker(g, root, dispatch); };
  box.querySelectorAll('[data-ln]').forEach((b) => b.addEventListener('click', () => {
    pick.n = Math.max(1, Math.min(total(g), pick.n + Number(b.dataset.ln)));
    redraw();
  }));
  box.querySelectorAll('[data-lf]').forEach((b) => b.addEventListener('click', () => {
    pick.f = Number(b.dataset.lf);
    redraw();
  }));
  const zb = box.querySelector('[data-lz]');
  if (zb) zb.addEventListener('click', () => { if (pick.f !== 1) { pick.z = !pick.z; redraw(); } });
  const bb = box.querySelector('[data-lbid]');
  if (bb) bb.addEventListener('click', () => dispatch({ type: 'ldbid', n: pick.n, f: pick.f, z: pick.z }));
}

export function revealHtml(g, name) {
  const r = g.result, b = g.bid;
  const rows = g.ids.map((id) => `<div class="ld-row"><span>${name(id)}</span><div>${g.roll[id].map((f) => die(f, 'sm ' + (counts(g, f) ? 'hl' : 'dim'))).join('')}</div></div>`).join('');
  const wildNote = g.wild && !b.z && b.f !== 1 ? ` (with ${die(1, 'sm')} wild)` : '';
  const you = name(r.loser) === 'You';
  const out = g.lose === 'die'
    ? `🎲 ${name(r.loser)} ${you ? 'lose' : 'loses'} a die${g.dice[r.loser] ? ` (${g.dice[r.loser]} left)` : ` and ${you ? 'are' : 'is'} out!`}`
    : `🍺 ${name(r.loser)} ${you ? 'drink' : 'drinks'}!`;
  // How many of each face are on the table; the faces that count toward the bid are highlighted.
  const all = g.ids.flatMap((id) => g.roll[id]);
  const faces = [1, 2, 3, 4, 5, 6].map((f) => {
    const n = all.filter((x) => x === f).length;
    return `<div class="ld-tl${counts(g, f) ? ' hl' : ''}">${die(f, 'sm')}<b>× ${n}</b></div>`;
  }).join('');
  return `<div class="ld-bid"><b>${b.n}</b><span>×</span>${die(b.f)}${zhai(b.z)}<small>${name(b.by)}’s bid · ${name(r.caller)} called 开</small></div>
    <div class="verdict ${r.holds ? 'good' : 'bad'}">There ${r.c === 1 ? 'was' : 'were'} ${r.c}${wildNote}
      <small><br>${r.holds ? 'The bid was true!' : 'It was a lie!'}</small></div>
    <p class="drink">${out}</p>
    <div class="ld-reveal">
      <div class="ld-rows">${rows}</div>
      <div class="ld-tally">${faces}<div class="ld-tl sum"><span>Counts</span><b>${r.c}</b></div></div>
    </div>`;
}
