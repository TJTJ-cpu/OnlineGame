# Us Two

Little games for two people to play on their phones while on a (video) call.

- **Describe it**: describe the word in any language without saying it; your partner guesses the English word out loud. Timed turns (1:00 / 1:30 / 2:00); categories Food, Animals, Around the house, Feelings, Sports, or Mix (1,000+ words).
- **Know Me**: a question about one of you; you both answer secretly (Yes/No or This-or-That) and see if you match. 10 questions, team score.
- **Guess Me**: a question about one of you; the other guesses out loud and the one asked taps Correct or Wrong. 10 questions.
- **Wavelength**: a scale (e.g. Trash ↔ Delicious) with a hidden target only the clue-giver sees; they say a clue out loud and the partner drags a needle to where it belongs. 12 rounds: 3 scales, each played 4 times with a different target; team score out of 48.

No accounts: just a name and scores for the current session.

## How it works

A static site with no backend and no build step. The two phones connect directly (WebRTC) using
[PeerJS](https://peerjs.com) and its free public signaling and TURN relay servers. The phone that
creates the room is the "host" and holds the game state; the other phone sends its taps to it.

## Run locally

    npx serve .

Open it in two browser windows (or a laptop and a phone on the same Wi-Fi), create a room in one,
and join with the 4-letter code or the invite link in the other.

## Deploy (Vercel free plan)

Push to GitHub, then in Vercel: **Add New → Project → import the repo**. Framework preset "Other",
no build command, no output directory. Done.

## Files

    index.html          page shell
    style.css           phone-first styles
    js/main.js          screens, lobby, scores, state sync
    js/net.js           room + connection (PeerJS)
    js/config.js        optional extra STUN/TURN servers
    js/describe.js      Describe it
    js/knowme.js        Know Me
    js/guessme.js       Guess Me
    js/wavelength.js    Wavelength
    js/util.js          small helpers
    data/words.js       Describe it words
    data/questions.js   Know Me + Guess Me questions
    data/scales.js      Wavelength scales
    sw.js               makes phones always fetch the newest files
    vendor/peerjs.min.js  PeerJS 1.5.4
