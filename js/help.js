// "How to play" for every game, opened with the ? button in the game's header.
// Each entry: title, the goal in one line, the steps, and optional tips. The sheet lives outside #app,
// so it stays open on this phone while the game redraws behind it.
const LINEUP = (levels) => ({
  title: '🔢 Line Up',
  goal: 'You’re one team. Play everyone’s secret numbers from lowest to highest without saying them.',
  steps: [
    'Look at the scale, e.g. 🥶 Cold = 1 and Hot 🔥 = 100. Your cards are secret numbers on that scale.',
    'For each card, say something that fits its spot. A 30 on that scale could be “a cold shower”. Never say the number.',
    'When you think you hold the lowest card left, tap <b>Play</b>.',
    'If someone still had a lower card, the team loses a ❤️ and those lower cards are thrown out.',
    `You have 3 lives for the whole game. ${levels}`,
  ],
  tips: ['Compare out loud: “Is your thing hotter than a cup of tea?”', 'Nobody talking? Whoever has the most extreme card should start.'],
});

const DICE = {
  title: '🎲 Liar’s Dice 吹牛',
  goal: 'Bluff about how many dice of one face are on the whole table.',
  steps: [
    'Everyone gets 5 dice. Only you can see yours.',
    'Take turns bidding out loud, counting <b>everyone’s</b> dice: “three 5s” means at least three 5s on the table.',
    'Each bid must go up: a higher count with any face, or the same count with a higher face. After three 5s you can say three 6s or four 2s, but not three 4s.',
    'Don’t believe the last bid? Call <b>开</b> (kāi, “open”) and tap <b>Reveal</b>.',
    'If there are enough dice, the caller drinks. If not, the bidder drinks. The loser starts the next round.',
  ],
  tips: [
    '<b>1s are usually wild</b> and count as any face. Read the “With ⚀” column on the reveal screen.',
    '<b>斋</b> (zhāi) means 1s only count as 1s for that bid. Then read the “Only” column.',
    'With wild 1s, expect about a third of all dice to match any face. Without them, about a sixth.',
  ],
};

const CARD_GUESS = {
  title: '🍻 Drink or Pass',
  goal: 'Guess the next card. Right, and you pass the turn on. Wrong, and you drink and go again.',
  steps: [
    'Everyone shares one deck of 52 cards. The table shows the latest 4, with the newest on the left.',
    'Each player gets one question, in this order:',
    '<b>Red or black?</b> Guess the color of the next card.',
    '<b>Higher or lower?</b> Will the next card be higher or lower than the newest card?',
    '<b>Inside or outside?</b> Will the next card land between the newest two cards, or not? With a 4 and a 10, a 7 is inside and a King is outside.',
    '<b>Right:</b> the next person goes. <b>Wrong:</b> drink, and answer the same question again with a new card.',
    'The game ends when the deck is empty.',
  ],
  tips: ['The same number is always wrong. Aces are the highest card.', 'The bright cards are the ones you compare with. A wrong card counts too: it becomes the newest card.', 'Two cards far apart? Say inside. Close together? Say outside.',
    'With 3, 6 or 9 players, every second round skips red or black, so you don’t always get the same question.'],
};

const HELP = {
  // ---------- Us Two
  describe: {
    title: '🗣 Describe it',
    goal: 'Get your partner to say as many words as you can before the time runs out.',
    steps: [
      'Pick a time and a category, then tap Start.',
      'The describer sees a word and explains it in any language, without saying the word itself.',
      'The guesser sees only the category and guesses the English word out loud.',
      'The describer taps <b>Got it</b> or <b>Skip</b>. When time is up, swap roles.',
    ],
    tips: ['Too easy? Ban gestures, or describe using only three words.', 'Try opposites, sounds, or “you do this when…”.'],
  },
  knowme: {
    title: '💞 Know Me',
    goal: 'Match answers as often as you can. You’re on the same team.',
    steps: [
      'Each question is about one of you. That person answers honestly.',
      'The other one answers what they think their partner will say.',
      'Both answers show at the same time. The same answer = in sync.',
      'You take turns being the one it’s about, for 10 questions.',
    ],
    tips: ['When you don’t match, ask why before you tap Next. That’s the best part.'],
  },
  guessme: {
    title: '🤔 Guess Me',
    goal: 'Guess your partner’s answers. Whoever knows the other better wins.',
    steps: [
      'You both see a question about one of you.',
      'That person thinks of their answer but doesn’t say it.',
      'The other one guesses out loud.',
      'The person it’s about taps <b>Correct</b> or <b>Wrong</b>. Then you swap.',
    ],
    tips: ['Agree first how close counts as correct.', 'Don’t like a question? Either of you can skip it.'],
  },
  wave: {
    title: '🌊 Wavelength',
    goal: 'One clue, one hidden spot. Get the needle as close as you can.',
    steps: [
      'The clue-giver sees a hidden 🎯 somewhere between two opposites, like Cold and Hot.',
      'They say one clue that belongs on that spot. Near the hot end, “fresh coffee” could work.',
      'The guesser drags the needle to where the clue fits and locks in.',
      'Closer is better: 4, 3, 2 or 0 points. You share one team score.',
      'You play each scale 4 times with different targets, then get a new one.',
    ],
    tips: ['Say a thing, not a position. “A bit to the left” is cheating.', 'Remember earlier clues on the same scale and compare with them.'],
  },
  lineup: LINEUP('Each of the 4 levels gives you one more card.'),
  dice: DICE,
  pass: CARD_GUESS,

  // ---------- Us All
  ml: {
    title: '👉 Most Likely',
    goal: 'Vote for the person it fits best.',
    steps: [
      'Read the question out loud: “Who is most likely to…?”',
      'Everyone secretly taps a name. You can vote for yourself.',
      'When everyone has voted, the votes are shown.',
      'Whoever gets the most votes drinks. A tie means they all drink.',
    ],
    tips: ['Ask for proof! Whoever voted for you owes you a story.'],
  },
  wp: {
    title: '👀 Who’d They Pick?',
    goal: 'Read the picker’s mind.',
    steps: [
      'The picker reads the question out loud and secretly taps the person they think fits.',
      'Everyone else taps who they think the picker chose.',
      'A right guess = 1 point. If nobody gets it, the picker gets 2 points.',
      'Wrong guessers drink. If everyone was right, the picker drinks.',
      'The picker explains their choice, then the next player is the picker.',
    ],
    tips: ['Only the picker’s opinion counts, not what the group thinks.', 'Pickers: keep a straight face and don’t look at anyone.'],
  },
  hs: {
    title: '🔥 Hot Seat',
    goal: 'Find out who really knows each person.',
    steps: [
      'One player is in the hot seat. The question is about them.',
      'They secretly tap their honest answer.',
      'Everyone else taps what they think the answer is.',
      'Right guesses score 1 point. Wrong guessers drink.',
      'After 2 or 3 questions, the next player takes the seat.',
    ],
    tips: ['In the hot seat you can pass on a question you don’t like.', 'At the end you’ll see who is an open book and who is a mystery.'],
  },
  gw: {
    title: '🌊 Wavelength',
    goal: 'One clue for the whole group. Put your needle closest to the hidden spot.',
    steps: [
      'The clue-giver sees a hidden 🎯 somewhere between two opposites, like Cold and Hot.',
      'They say one clue out loud that belongs on that spot.',
      'Everyone else drags their own needle and locks in.',
      'Closer is better: 4, 3, 2 or 0 points. Anyone with 0 drinks.',
      'The clue-giver gets half of the group’s average, so a good clue pays off.',
    ],
    tips: ['Say a thing, not a position on the scale.', 'Don’t discuss it before you lock in. Argue afterwards!'],
  },
  lu: LINEUP('Bigger groups get fewer cards each.'),
  imp: {
    title: '🕵️ Imposter',
    goal: 'Everyone knows the secret word except one player. Find them.',
    steps: [
      'Tap your card to see your secret. The imposter only sees the category.',
      'Go around the circle. Everyone says <b>one word</b> about the secret word. Do one or two rounds.',
      'Vote for who you think the imposter is.',
      'If they’re caught, they still get one guess at the word.',
      'Caught = 1 point for everyone else. Got away = 2 points for the imposter. Caught but guessed the word = 1 point for the imposter.',
    ],
    tips: ['Too obvious and the imposter learns the word. Too vague and you look guilty.', 'Imposter? Listen first, then say something that fits the earlier clues.', 'A tied vote lets the imposter escape.'],
  },
  nh: {
    title: '🙋 Never Have I Ever',
    goal: 'Find out who has done what.',
    steps: [
      'Read the sentence out loud.',
      'Everyone secretly taps <b>I have</b> or <b>Never</b>.',
      'The answers are shown together. Everyone who has done it drinks.',
      'After 15 rounds you see who is the most guilty.',
    ],
    tips: ['If only one person has done it, they have to tell the story.'],
  },
  ld: DICE,
  dp: CARD_GUESS,
  kc: {
    title: '👑 Kings Cup',
    goal: 'Take turns drawing cards. Every card has a rule. Don’t draw the 4th King.',
    steps: [
      'Put an empty cup in the middle. That’s the King’s Cup.',
      'On your turn, tap the card and do what it says.',
      'The first three Kings each pour some of their drink into the King’s Cup.',
      'Whoever draws the 4th King drinks the cup, and the game ends.',
    ],
    tips: ['Tap 📖 Rules to see what every card does.', 'Stuck on a 9, 10, Jack or Queen? There’s a 💡 idea under the card.'],
  },
  dk: {
    title: '🃏 Deck of Cards',
    goal: 'One shared deck of 52 cards for any game you like.',
    steps: [
      'Tap the deck to turn over the next card. Everyone sees it.',
      '<b>Anyone draws</b> lets everybody tap. <b>Take turns</b> goes around in order.',
      '<b>Shuffle</b> mixes the cards that are left. <b>Reset</b> puts all 52 back.',
    ],
    tips: [
      '<b>Highest card:</b> everyone draws one. The lowest drinks.',
      '<b>Snap:</b> draw fast. When two cards in a row match, the last to shout “Snap!” drinks.',
      '<b>Pick a suit:</b> everyone chooses a suit. When yours comes up, you drink.',
      '<b>Loser chooses:</b> use the deck to decide who goes first, who orders, or who pays.',
    ],
  },
};

export const hasHelp = (mode) => !!HELP[mode];

let close = null;
export function openHelp(mode) {
  const h = HELP[mode];
  if (!h || close) return;
  const el = document.createElement('div');
  el.className = 'sheet open';
  el.innerHTML = `<div class="sheet-in help-in" role="dialog" aria-modal="true" aria-label="How to play">
    <div class="sheet-head"><h3>${h.title}</h3><button data-x aria-label="Close">✕</button></div>
    <p class="help-goal">${h.goal}</p>
    <h4>How to play</h4><ol>${h.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
    ${h.tips ? `<h4>💡 Tips</h4><ul>${h.tips.map((s) => `<li>${s}</li>`).join('')}</ul>` : ''}
  </div>`;
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  close = () => { el.remove(); document.removeEventListener('keydown', onKey); close = null; };
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(el);
  el.querySelector('[data-x]').focus();
}
