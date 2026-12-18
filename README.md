# Us Two · Us All

Little phone games. The start screen asks who's playing.

https://tjtj-cpu.github.io/OnlineGame/

## 💞 Us Two: for two people on a (video) call

- **Describe it**: describe the word in any language without saying it; your partner guesses the English word out loud. Timed turns (1:00 / 1:30 / 2:00); categories Food, Animals, Around the house, Feelings, Sports, or Mix (1,000+ words).
- **Know Me**: a question about one of you; you both answer secretly (Yes/No or This-or-That) and see if you match. 10 questions, team score.
- **Guess Me**: a question about one of you; the other guesses out loud and the one asked taps Correct or Wrong. 10 questions.
- **Wavelength**: a scale (e.g. Trash ↔ Delicious) with a hidden target only the clue-giver sees; they say a clue out loud and the partner drags a needle to where it belongs. 12 rounds: 3 scales, each played 4 times with a different target; team score out of 48.

## 🎉 Us All: party games for 3–10 people in the same room

Made for drinking: the games say who drinks. About 1 question in 5 is a spicy (18+) one.

- **Most Likely**: "Who is most likely to …?" Everyone votes for a player; the votes show as bars. 10 questions.
- **Wavelength**: one clue-giver, everyone else drags their own needle and locks in. Guessers score 4/3/2/0 by distance; the clue-giver gets half the guessers' average. Each scale stays for a full lap so everyone gives one clue on the same scale, then a new scale (3–4 players play 2 scales, 5+ play 1).
- **Imposter**: everyone sees the same secret word except the imposter, who only sees the category. Say one-word clues out loud, then vote. A caught imposter gets one guess at the word.
- **Never Have I Ever**: everyone taps 🍺 I have or 😇 Never, then the answers are revealed. 15 statements.
- **Kings Cup**: take turns drawing from one deck; each card shows its rule. Tracks Kings drawn (4th King ends it), the Question Master, mates and custom rules. 📖 Rules button.
- **Deck of Cards**: a shared 52-card deck (no Jokers) for making up your own games. Tap to draw; Shuffle what's left; Reset all 52; "Anyone draws" or "Take turns".

No accounts: just a name and scores for the current session.

## How it works

A static site with no backend and no build step. The phones connect directly (WebRTC) using
[PeerJS](https://peerjs.com) and its free public signaling and TURN relay servers. The phone that
creates the room is the "host" and holds the game state; the other phones send their taps to it
and get the new state back.

## Run locally

    npx serve .

Open it in a few browser windows (or a laptop and phones on the same Wi-Fi), create a room in one,
and join with the 4-letter code or the invite link in the others.

## Deploy (GitHub Pages)

Repo **Settings → Pages → Deploy from a branch → main / (root)**. Every push updates the site.

## Files

    index.html          page shell
    style.css           phone-first styles (pink for Us Two, teal/yellow for Us All)
    sw.js               makes phones always fetch the newest files
    js/start.js         start screen: Us Two or Us All
    js/config.js        optional extra STUN/TURN servers
    js/util.js          small helpers (and the version number)
    js/net.js           room + connection (PeerJS)

    Us Two
    js/main.js          screens, lobby, scores, state sync
    js/describe.js      Describe it
    js/knowme.js        Know Me
    js/guessme.js       Guess Me
    js/wavelength.js    Wavelength

    Us All
    js/group.js         screens, lobby, players, state sync
    js/groupnet.js      host connection to many phones
    js/party.js         shared helpers for the group games
    js/cards.js         52-card deck
    js/g-mostlikely.js  Most Likely
    js/g-wave.js        Wavelength (group)
    js/g-imposter.js    Imposter
    js/g-never.js       Never Have I Ever
    js/g-kings.js       Kings Cup
    js/g-deck.js        Deck of Cards

    data/words.js       Describe it + Imposter words
    data/questions.js   Know Me + Guess Me questions
    data/scales.js      Wavelength scales
    data/party.js       Most Likely + Never Have I Ever lists
    vendor/peerjs.min.js  PeerJS 1.5.4
