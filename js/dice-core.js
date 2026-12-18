// Liar's Dice (吹牛 / 大话骰), shared by Us Two and Us All. The phones are just the cups:
// everyone rolls 5 dice that only they can see, and the bidding happens out loud.
// When someone calls 开, anyone taps Reveal: everyone's dice are shown with a count of each face.
import { act } from './util.js';

export const DICE = 5;
const roll = () => Array.from({ length: DICE }, () => 1 + Math.floor(Math.random() * 6)).sort((a, b) => a - b);

// A new round: everyone here rolls. ids = who's at the table.
export function newRound(g, ids) {
  g.ids = [...ids];
  g.roll = {};
  for (const id of g.ids) g.roll[id] = roll();
  g.n = (g.n || 0) + 1;
  g.by = null;
  g.phase = 'play';
  g.at = Date.now();
}

export function reveal(g, who) {
  if (g.phase !== 'play') return false;
  g.by = who;
  g.phase = 'reveal';
  g.at = Date.now();
  return true;
}

// ---------- screen pieces

const PIPS = { 1: ['2/2'], 2: ['1/1', '3/3'], 3: ['1/1', '2/2', '3/3'], 4: ['1/1', '1/3', '3/1', '3/3'],
  5: ['1/1', '1/3', '2/2', '3/1', '3/3'], 6: ['1/1', '2/1', '3/1', '1/3', '2/3', '3/3'] };
export const die = (f, cls = '') =>
  `<span class="die f${f} ${cls}" data-f="${f}">${PIPS[f].map((p) => `<i style="grid-area:${p}"></i>`).join('')}</span>`;

export const HOW = `Bid out loud on <b>all</b> the dice on the table (“three 5s”). Each bid goes up: a higher count, or the same count with a higher face. Think it’s a lie? Call <b>开</b> and tap Reveal.`;

export const myDice = (g, me) => `<div class="ld-mine">${g.roll[me].map((f) => die(f)).join('')}</div>`;

export function table(g, name) {
  const s = g.ids.map((id) => `<span class="pill">${name(id)} · ${g.roll[id].length}🎲</span>`).join('');
  return `<div class="ld-log">${s}</div><p class="hint center-text">${g.ids.length * DICE} dice on the table</p>`;
}

export const revealBtn = () =>
  `<button class="primary ld-open" data-a="${act('ldreveal')}" data-confirm="Reveal everyone’s dice?">开 Reveal</button>`;

export function revealHtml(g, name) {
  const all = g.ids.flatMap((id) => g.roll[id]);
  const ones = all.filter((x) => x === 1).length;
  const rows = g.ids.map((id) =>
    `<div class="ld-row"><span>${name(id)}</span><div>${g.roll[id].map((f) => die(f, 'sm')).join('')}</div></div>`).join('');
  // How many of each face: on its own, and (only if anyone rolled a 1) with the 1s added, for wild-1s bids.
  const faces = [1, 2, 3, 4, 5, 6].map((f) => {
    const n = all.filter((x) => x === f).length;
    return `<button class="ld-tl" data-tf="${f}">${die(f, 'sm')}<b>${n}</b>${ones ? `<em>${f === 1 ? '' : n + ones}</em>` : ''}</button>`;
  }).join('');
  const th = ones ? `<div class="ld-th"><span></span><small>Only</small><small>With ${die(1, 'xs')}</small></div>` : '';
  return `<p class="hint center-text">${name(g.by)} revealed. Tap a face to light up those dice.</p>
    <div class="ld-reveal">
      <div class="ld-rows">${rows}</div>
      <div class="ld-tally${ones ? '' : ' no1'}">
        ${th}
        ${faces}
        <div class="ld-th sum"><span>${all.length} dice</span></div>
      </div>
    </div>`;
}

// Tapping a face in the tally lights up those dice (and the 1s, which may be wild). This phone only.
export function mountReveal(root) {
  const box = root.querySelector('.ld-reveal');
  if (!box) return;
  box.querySelectorAll('[data-tf]').forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.tf;
    const on = !b.classList.contains('hl');
    box.querySelectorAll('[data-tf]').forEach((x) => x.classList.toggle('hl', on && x === b));
    box.querySelectorAll('.ld-row .die').forEach((d) => {
      const hit = d.dataset.f === f, one = d.dataset.f === '1';
      d.classList.toggle('hl', on && hit);
      d.classList.toggle('one', on && !hit && one);
      d.classList.toggle('dim', on && !hit && !one);
    });
  }));
}
