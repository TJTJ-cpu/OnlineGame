// Wavelength (team): the clue-giver sees a hidden target on a scale and says a clue out loud;
// the guesser drags a needle to where they think the clue belongs. Closer = more points.
import { SCALES } from '../data/scales.js';
import { esc, other, act, drawCard, shuffle, top } from './util.js';

export const PER_SCALE = 4;              // each scale is played 4 times in a row, with a different target each time
export const SCALES_PER_GAME = 3;
export const ROUND = PER_SCALE * SCALES_PER_GAME;   // 12 rounds
export const MAX = ROUND * 4;
// Scoring bands: distance from the target (on a 0-100 scale) -> points.
const BANDS = [[4, 4], [10, 3], [17, 2]];
const VERDICT = { 4: '🎯 Bullseye! +4', 3: '🔥 So close! +3', 2: '👍 Nearby +2', 0: '❌ Missed it' };
const clamp = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
const pointsFor = (d) => (BANDS.find(([w]) => d <= w) || [0, 0])[1];

export function start(state, who) {
  state.scores.wave ||= { rounds: 0, best: null, last: null };
  const g = { mode: 'wave', phase: 'clue', i: 0, giver: who, score: 0 };
  next(state, g);
  return g;
}

function next(state, g) {
  if (g.i % PER_SCALE === 0) {
    const [l, r] = SCALES[drawCard(state, 'scales', SCALES.length)].split('|');
    g.scale = { l, r };
    // One target in each quarter of the scale (random order), so the 4 clues have to be different.
    g.targets = shuffle([0, 1, 2, 3]).map((q) => 4 + q * 23 + Math.floor(Math.random() * 23));   // 4..95
  }
  g.target = g.targets[g.i % PER_SCALE];
  g.needle = 50;
  g.pts = null;
}

export function apply(state, a, who) {
  const g = state.game;
  if (a.type === 'wmove') {
    // A late needle update (e.g. arriving after Lock in) is simply dropped: no re-render either way.
    if (g.phase !== 'clue' || who === g.giver) return { skip: true };
    g.needle = clamp(a.v);
    return { live: true };   // high-frequency update: sent as a small message, no full re-render
  }
  if (a.type === 'wlock' && g.phase === 'clue' && who !== g.giver) {
    g.needle = clamp(a.v);
    g.pts = pointsFor(Math.abs(g.needle - g.target));
    g.score += g.pts;
    g.phase = 'reveal';
    g.revealedAt = Date.now();
  } else if (a.type === 'wnext' && g.phase === 'reveal') {
    // Ignore taps in the first moment after the reveal (e.g. a double tap on Lock in).
    if (Date.now() - (g.revealedAt || 0) < 1000) return { skip: true };
    if (g.i + 1 >= ROUND) {
      g.phase = 'done';
      const w = (state.scores.wave ||= { rounds: 0, best: null, last: null });
      w.rounds++;
      w.last = g.score;
      w.best = Math.max(w.best ?? 0, g.score);
    } else {
      g.i++;
      g.giver = other(g.giver);
      g.phase = 'clue';
      next(state, g);
    }
  } else if (a.type === 'wagain' && g.phase === 'done') {
    state.game = start(state, other(g.giver));
  }
}

function zones(target) {
  return [...BANDS].reverse().map(([w, p]) => {
    const l = Math.max(0, target - w), r = Math.min(100, target + w);
    return `<div class="wl-zone z${p}" style="left:${l}%;width:${r - l}%">${p === 4 ? '4' : ''}</div>`;
  }).join('');
}

function scale(g, { showTarget, draggable }) {
  return `<div class="wl">
    <div class="wl-labels"><span>${esc(g.scale.l)}</span><span>${esc(g.scale.r)}</span></div>
    <div class="wl-track${draggable ? ' drag' : ''}" ${draggable ? 'data-drag' : ''}>
      ${showTarget ? zones(g.target) : ''}
      <div class="wl-needle" style="left:${g.needle}%"><i></i></div>
    </div>
  </div>`;
}

export function view(state, c) {
  const g = state.game;

  if (g.phase === 'done') {
    const s = g.score;
    const f = s / MAX;
    const msg = f >= 0.9 ? 'Same brain 🧠💞' : f >= 0.7 ? 'Same wavelength 🌊💞' : f >= 0.5 ? 'Pretty close 💕'
      : f >= 0.3 ? 'Getting there 📡' : 'Different planets 🪐😂';
    return `<div class="screen">${top('Wavelength')}
      <div class="center-block grow-center"><div class="kicker">Team score</div>
      <div class="huge">${s}/${MAX}</div><p class="big-msg">${msg}</p></div>
      <button class="primary" data-a="${act('wagain')}">Play again</button>
      <button class="link" data-a="${act('lobby')}">Back to lobby</button>
    </div>`;
  }

  const sc = Math.floor(g.i / PER_SCALE) + 1, turn = (g.i % PER_SCALE) + 1;
  const head = `${top('Wavelength', `${g.i + 1}/${ROUND}`)}
    <div class="wl-score">Scale ${sc}/${SCALES_PER_GAME} · Clue ${turn}/${PER_SCALE} · 🌊 Team score <b>${g.score}</b></div>`;

  if (g.phase === 'reveal') {
    return `<div class="screen">${head}
      <div class="verdict ${g.pts ? 'good' : 'bad'}">${VERDICT[g.pts]}</div>
      ${scale(g, { showTarget: true })}
      <div class="grow"></div>
      <button class="primary" data-a="${act('wnext')}">${g.i + 1 >= ROUND ? 'See result' : (g.i + 1) % PER_SCALE === 0 ? 'Next scale ▶' : 'Next clue, same scale'}</button>
    </div>`;
  }

  if (c.me === g.giver) {
    return `<div class="screen">${head}
      <div class="chip me">Your turn to give the clue</div>
      <p class="hint center-text">Only you can see the 🎯. Say a clue out loud that fits that spot on the scale.</p>
      ${scale(g, { showTarget: true })}
      <p class="note">${c.name(c.other)} is moving the needle…</p>
      <div class="grow"></div>
    </div>`;
  }

  return `<div class="screen">${head}
    <div class="chip">${c.name(g.giver)} gives the clue</div>
    <p class="hint center-text">Listen to the clue, drag the needle to where you think it belongs, then lock in.</p>
    ${scale(g, { draggable: true })}
    <div class="grow"></div>
    <button class="primary" data-lock>🔒 Lock in</button>
  </div>`;
}

// Live needle update without a full re-render.
export function patch(state) {
  const n = document.querySelector('.wl-needle');
  if (n && state.game) n.style.left = state.game.needle + '%';
}

// Wire up dragging for the guesser after each render.
export function mount(state, root, c) {
  const track = root.querySelector('[data-drag]');
  const lock = root.querySelector('[data-lock]');
  let dragging = false, lastSent = 0, trailing = null;
  if (lock) lock.addEventListener('click', () => { clearTimeout(trailing); c.dispatch({ type: 'wlock', v: state.game.needle }); });
  if (!track) return;
  const needle = track.querySelector('.wl-needle');
  const set = (e) => {
    const r = track.getBoundingClientRect();
    const v = clamp(((e.clientX - r.left) / r.width) * 100);
    needle.style.left = v + '%';
    state.game.needle = v;
    const now = Date.now();
    if (now - lastSent > 50) { lastSent = now; c.quiet({ type: 'wmove', v }); }
    // Always send the latest position shortly after the finger stops moving.
    clearTimeout(trailing);
    trailing = setTimeout(() => { lastSent = Date.now(); c.quiet({ type: 'wmove', v: state.game.needle }); }, 80);
  };
  track.addEventListener('pointerdown', (e) => { dragging = true; track.setPointerCapture(e.pointerId); set(e); });
  track.addEventListener('pointermove', (e) => { if (dragging) set(e); });
  const end = () => { if (!dragging) return; dragging = false; clearTimeout(trailing); c.quiet({ type: 'wmove', v: state.game.needle }); };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
}
