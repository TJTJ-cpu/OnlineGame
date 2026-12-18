// Wavelength (group): one clue-giver sees the hidden target and says a clue out loud.
// Everyone else drags their own needle and locks in. Guessers score by distance (4/3/2/0);
// the clue-giver gets half the guessers' average.
import { SCALES } from '../data/scales.js';
import { esc, act, drawCard, shuffle } from './util.js';
import { onlineIds, present, nm, names, colorOf, tooSoon, gtop, waitLine, addScore, standings, spectator } from './party.js';

export const MIN = 3;
const BANDS = [[4, 4], [10, 3], [17, 2]];
const clamp = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
const pointsFor = (d) => (BANDS.find(([w]) => d <= w) || [0, 0])[1];

// This phone's needle while dragging (kept outside the shared state, so other players'
// updates don't reset it).
let local = { key: null, v: 50 };

// One scale per lap: everyone gives one clue on the same scale (each with their own target),
// then the next lap brings a new scale. Small groups play 2 scales, bigger groups 1.
export function start(state) {
  const order = shuffle(onlineIds(state));
  const laps = order.length <= 4 ? 2 : 1;
  const g = { mode: 'gw', i: 0, order, laps, rounds: order.length * laps, lap: -1, total: {} };
  for (const id of order) g.total[id] = 0;
  next(state, g);
  return g;
}

function next(state, g) {
  const per = g.order.length;
  // Skip the turn of anyone who has left the room.
  while (g.i < g.rounds - 1 && !present(state, [g.order[g.i % per]]).length) g.i++;
  const lap = Math.floor(g.i / per);
  if (lap !== g.lap) {
    g.lap = lap;
    const [l, r] = SCALES[drawCard(state, 'scales', SCALES.length)].split('|');
    g.scale = { l, r };
    // Spread the lap's targets over the whole scale (one per slice, random order),
    // so each person's clue lands somewhere different.
    const w = 92 / per;
    g.targets = shuffle([...Array(per).keys()].map((k) => 4 + Math.floor(k * w + Math.random() * w)));   // 4..95
  }
  g.giver = g.order[g.i % per];
  g.target = g.targets[g.i % per];
  g.ids = onlineIds(state).filter((id) => id !== g.giver);   // guessers this round
  g.locks = {};
  g.pts = null;
  g.phase = 'clue';
  g.at = Date.now();
}

function reveal(state, g) {
  g.pts = {};
  const ids = Object.keys(g.locks);
  for (const id of ids) g.pts[id] = pointsFor(Math.abs(g.locks[id] - g.target));
  const avg = ids.length ? ids.reduce((s, id) => s + g.pts[id], 0) / ids.length : 0;
  g.giverPts = Math.round(avg / 2);
  const award = (id, p) => { g.total[id] = (g.total[id] || 0) + p; addScore(state, 'gw', id, p); };
  for (const id of ids) award(id, g.pts[id]);
  award(g.giver, g.giverPts);
  g.phase = 'reveal';
  g.at = Date.now();
}

export function recheck(state) {
  const g = state.game;
  if (g.phase !== 'clue') return;
  const live = present(state, g.ids);
  if (Object.keys(g.locks).length && live.every((id) => id in g.locks)) reveal(state, g);
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'gwlock' && g.phase === 'clue' && g.ids.includes(who) && !(who in g.locks)) {
    g.locks[who] = clamp(a.v);
    recheck(state);
  } else if (a.type === 'gwforce' && g.phase === 'clue' && Object.keys(g.locks).length) {
    reveal(state, g);
  } else if (a.type === 'gwnext' && g.phase === 'reveal') {
    if (tooSoon(g)) return { skip: true };
    if (g.i + 1 >= g.rounds) { g.phase = 'done'; g.at = Date.now(); }
    else { g.i++; next(state, g); }
  } else if (a.type === 'gwagain' && g.phase === 'done') {
    if (tooSoon(g)) return { skip: true };
    state.game = start(state);
  } else return { skip: true };
}

function zones(target) {
  return [...BANDS].reverse().map(([w, p]) => {
    const l = Math.max(0, target - w), r = Math.min(100, target + w);
    return `<div class="wl-zone z${p}" style="left:${l}%;width:${r - l}%">${p === 4 ? '4' : ''}</div>`;
  }).join('');
}

const needle = (state, id, v) =>
  `<div class="wl-needle" style="left:${v}%;--c:${colorOf(state, id)}"><i>${esc(((state.players.find((p) => p.id === id) || {}).name || '?')[0].toUpperCase())}</i></div>`;

function scale(g, inner, drag = false) {
  return `<div class="wl">
    <div class="wl-labels"><span>${esc(g.scale.l)}</span><span>${esc(g.scale.r)}</span></div>
    <div class="wl-track${drag ? ' drag' : ''}" ${drag ? 'data-drag' : ''}>${inner}</div>
  </div>`;
}

export function view(state, c) {
  const g = state.game;

  if (g.phase === 'done') {
    return `<div class="screen">${gtop('Wavelength')}
      <div class="center-block"><div class="kicker">Final scores</div></div>
      ${standings(state, g.total, ' pts')}
      <div class="grow"></div>
      <button class="primary" data-a="${act('gwagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  const per = g.order.length;
  const head = `${gtop('Wavelength', `${g.i + 1}/${g.rounds}`)}
    <div class="wl-score">Scale ${g.lap + 1}/${g.laps} · Clue ${(g.i % per) + 1}/${per}</div>`;

  if (g.phase === 'reveal') {
    const ids = Object.keys(g.locks).sort((a, b) => g.pts[b] - g.pts[a]);
    const missed = ids.filter((id) => g.pts[id] === 0);
    const rows = ids.map((id) => `<div class="sc-line"><span><i class="dot" style="background:${colorOf(state, id)}"></i>${nm(state, id)}</span><b>${g.pts[id] ? '+' + g.pts[id] : '0'}</b></div>`).join('')
      + `<div class="sc-line"><span>🎤 ${nm(state, g.giver)} <small>(clue)</small></span><b>+${g.giverPts}</b></div>`;
    const drink = missed.length ? `<p class="drink">🍺 Missed: ${names(state, missed)} ${missed.length > 1 ? 'drink' : 'drinks'}!</p>` : '';
    return `<div class="screen">${head}
      ${scale(g, zones(g.target) + ids.map((id) => needle(state, id, g.locks[id])).join(''))}
      ${drink}
      <div class="scorecard">${rows}</div>
      <div class="grow"></div>
      <button class="primary" data-a="${act('gwnext')}">${g.i + 1 >= g.rounds ? 'See results' : (g.i + 1) % per === 0 ? 'Next scale ▶' : 'Next clue, same scale'}</button>
    </div>`;
  }

  const wait = waitLine(state, g.ids, Object.keys(g.locks), 'locked in', 'gwforce');

  if (c.me === g.giver) {
    return `<div class="screen">${head}
      <div class="chip me">Your turn to give the clue</div>
      <p class="hint center-text">Only you can see the 🎯. Say a clue out loud that fits that spot on the scale.</p>
      ${scale(g, zones(g.target))}
      ${wait}
      <div class="grow"></div>
    </div>`;
  }

  if (!g.ids.includes(c.me)) {
    return `<div class="screen">${head}<div class="chip">${nm(state, g.giver)} gives the clue</div>
      ${scale(g, '')}${spectator()}${wait}</div>`;
  }

  if (c.me in g.locks) {
    return `<div class="screen">${head}
      <div class="chip">${nm(state, g.giver)} gives the clue</div>
      ${scale(g, needle(state, c.me, g.locks[c.me]))}
      <p class="hint center-text">Locked in ✓</p>
      ${wait}
      <div class="grow"></div>
    </div>`;
  }

  const key = `${g.i}:${g.target}`;
  if (local.key !== key) local = { key, v: 50 };
  return `<div class="screen">${head}
    <div class="chip">${nm(state, g.giver)} gives the clue</div>
    <p class="hint center-text">Listen to the clue, drag your needle to where you think it belongs, then lock in.</p>
    ${scale(g, needle(state, c.me, local.v), true)}
    ${wait}
    <div class="grow"></div>
    <button class="primary" data-lock>🔒 Lock in</button>
  </div>`;
}

// Dragging stays on this phone; only the final position is sent when locking in.
export function mount(state, root, c) {
  const track = root.querySelector('[data-drag]');
  const lock = root.querySelector('[data-lock]');
  if (lock) lock.addEventListener('click', () => c.dispatch({ type: 'gwlock', v: local.v }));
  if (!track) return;
  const n = track.querySelector('.wl-needle');
  let dragging = false;
  const set = (e) => {
    const r = track.getBoundingClientRect();
    local.v = clamp(((e.clientX - r.left) / r.width) * 100);
    n.style.left = local.v + '%';
  };
  track.addEventListener('pointerdown', (e) => { dragging = true; track.setPointerCapture(e.pointerId); set(e); });
  track.addEventListener('pointermove', (e) => { if (dragging) set(e); });
  track.addEventListener('pointerup', () => { dragging = false; });
  track.addEventListener('pointercancel', () => { dragging = false; });
}
