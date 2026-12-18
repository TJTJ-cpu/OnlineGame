// A standard 52-card deck (no Jokers). A card is a string like "10♥" or "Q♠".
import { shuffle } from './util.js';

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS = ['♠', '♥', '♦', '♣'];
export const fullDeck = () => SUITS.flatMap((s) => RANKS.map((r) => r + s));
export const newDeck = () => shuffle(fullDeck());
export const rankOf = (c) => c.slice(0, -1);
export const suitOf = (c) => c.slice(-1);
const red = (c) => suitOf(c) === '♥' || suitOf(c) === '♦';

export function cardFace(c) {
  const r = rankOf(c), s = suitOf(c);
  return `<div class="pcard${red(c) ? ' red' : ''}"><span class="pc-c">${r}<br>${s}</span><span class="pc-m">${s}</span><span class="pc-c pc-b">${r}<br>${s}</span></div>`;
}

export const cardBack = (text = '') => `<div class="pcard back"><span>${text}</span></div>`;
export const miniCard = (c) => `<span class="mini${red(c) ? ' red' : ''}">${c}</span>`;
