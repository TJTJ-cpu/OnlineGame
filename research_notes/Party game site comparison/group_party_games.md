# Group Party Games (phone-per-player pattern): join flow, round structure, engagement and player sentiment, compared with "Us All"

Research date: 2026-12-18. About 16 tool calls. Some official pages could not be fetched: the Gartic Medium blog returned 403, spyfall.crabhat.com is now a parked domain, and a Jackbox how-to URL returned 404. Several claims below therefore rest on search-result summaries rather than full page reads, and they are marked as such. Reddit threads did not show up in search results, so first-hand Reddit sentiment is a gap.

Reference point: "Us All" is a free browser game for 3–10 players. Players enter a name only, with no accounts. The host creates a room and others join with a 4-letter code or an invite link. It runs peer-to-peer over WebRTC with the game state on the host's phone, and there is no shared TV. Its modes are Most Likely To, Group Wavelength, Imposter, Never Have I Ever, Kings Cup and a deck of cards. Scores last for the session only.

## Q1. Jackbox Games: join flow, screen/phone split, audience, filters, freshness, limits, late join, complaints

### Takeaway
Jackbox's model has five parts:
- **Shared screen:** one screen shows the game.
- **Join:** phones join at jackbox.tv with a room code, and since Pack 9 also by QR code.
- **VIP:** the first player to join becomes the VIP, who controls start and skip.
- **Overflow:** extra people become a large voting "audience".
- **Host tools:** a growing set of settings (filters, extended or no timers, kicking, host reconnect).

Its most frequent complaints are phone disconnects and the price per pack. The reconnect flow (refresh, then tap "Reconnect") and a 5-minute pause when the host drops are the features most relevant to a host-authoritative P2P game like Us All.

### Cited Findings
- **Phone as controller:** Jackbox chose the phone-as-controller design to remove friction. Leadership says they wanted to "eliminate as much friction as we possibly could" and avoided requiring an app download. They also aim for games that nearly anyone with an older phone can play. — [Nintendo Life CEO interview](https://www.nintendolife.com/features/time-to-laughter-is-like-zero-jackbox-games-ceo-on-quiplash-t-shirts-and-10-years-of-party-packs); [Built In Chicago, design principles](https://www.builtinchicago.org/articles/jackbox-games-design-party-pack) (from search summaries; pages not fully read)
- **Roles on the phone:** A Jackbox engineer contrasts phones with gamepads: "you can't assign player roles like that on a PlayStation controller." The phone shows private info per player. — [Built In Chicago](https://www.builtinchicago.org/articles/jackbox-games-design-party-pack) (search summary)
- **Origin of the design:** Allard Laban (CCO) says the phone-controller idea came out of earlier projects. It wasn't until the first Fibbage prototype that the team realized what they had. — [MCV/Develop Q&A](https://mcvuk.com/business-news/qa-allard-laban-chief-creative-officer-at-jackbox-games-on-jackbox-party-pack-10/) (search summary)
- **QR code join (Pack 9, Oct 20 2022):** Players scan an on-screen QR code, which opens jackbox.tv with the room code already filled in. — [Jackbox: Kick players & new PP9 features](https://www.jackboxgames.com/the-ability-to-kick-players-and-other-new-features-coming-to-party-pack-9/)
- **Easy Host Reconnects (Pack 9):** If the host loses connection mid-game, the game pauses for 5 minutes instead of ending, and the game data and players are kept so the host can reconnect. — [Jackbox PP9 features](https://www.jackboxgames.com/the-ability-to-kick-players-and-other-new-features-coming-to-party-pack-9/)
- **Kicking (Pack 9):**
  - Moderators kick players through mod.jackbox.tv using the room code.
  - Anyone, including the VIP, can be kicked in the lobby. After the game starts, kicks are allowed only while the room stays above the minimum player count.
  - Kicked players can't rejoin that room.
  - If the VIP is kicked, another player becomes VIP.
  - Source: [Jackbox PP9 features](https://www.jackboxgames.com/the-ability-to-kick-players-and-other-new-features-coming-to-party-pack-9/)
- **Settings returning in Pack 9:**
  - Family-Friendly Filter
  - Profanity Filter (None/Moderate/Strict)
  - U.S.-Centric Content Filter
  - Post-game sharing (shareable content for Twitter)
  - "Start Game from Controller" (VIP's controller vs host device)
  - Source: [Jackbox PP9 features](https://www.jackboxgames.com/the-ability-to-kick-players-and-other-new-features-coming-to-party-pack-9/)
- **Settings per game (Pack 8):**
  - Max Players
  - Passworded Game
  - Start Game from Controller Only
  - Allow Room Code Hiding
  - Require Twitch
  - Moderation (moderators approve content at mod.jackboxgames.com before it shows on screen)
  - Subtitles
  - Extended Timers
  - "No Timer Mode" (in Job Job, the game advances only when everyone has submitted answers and votes)
  - Motion Sensitivity
  - Skip Tutorial
  - Settings can be changed mid-game, but player count can't.
  - Source: [Jackbox PP8 streaming/moderation/accessibility](https://jackboxgames.com/streaming-moderation-accessibility-features-jackbox-party-pack-eight)
- **Audience roles (Pack 8):**
  - The Poll Mine: the audience's votes are added to the totals. In "Streamer Mode" the audience plays as one team against 1–10 streamers.
  - Wheel of Enormous Proportions: the audience predicts which player will do best and earns "audience slices".
  - Job Job: the audience votes on favourite answers.
  - Source: [Jackbox PP8 features](https://jackboxgames.com/streaming-moderation-accessibility-features-jackbox-party-pack-eight)
- **Audience size:** Audience Play-Along lets up to 10,000 audience members join once the player slots are full. — [PlayStation Blog, 2015 (older)](https://blog.playstation.com/2015/06/30/quiplash-new-party-game-expands-audience-participation-to-10000/); [Jackbox: how audience differs per game](https://www.jackboxgames.com/how-audience-play-along-differs-in-each-jackbox-game)
- **Hiding the room code:** This option is off by default. With it on, viewers can't join until the host is ready. "Max Player" caps the player spots, and anyone past the cap goes to the audience. — [Jackbox PP5 Streamer's Guide (older, 2018)](https://jackboxgames.com/the-jackbox-party-pack-5-streamers-guide/)
- **Late joiners:** People who join after the game has left the lobby "will join right into the audience". This comes from a 2016 developer reply on Steam, so it is older and less authoritative. — [Steam PP3 discussion](https://steamcommunity.com/app/434170/discussions/0/333656722969565136) (search summary)
- **Content ratings and filters:**
  - All Jackbox games except The Jackbox Naughty Pack are rated T (Teen).
  - Most games have a Family-Friendly Filter. Some games are family-friendly by design and have no filter, and others (e.g. Trivia Murder Party) have a theme that can't be filtered.
  - The filter removes suggestive in-game content but not user-generated content.
  - In Pack 11 and later, Family-Friendly, Profanity Filter and Moderation are grouped under "Content Control".
  - Source: [Jackbox support: family friendly](https://support.jackboxgames.com/hc/en-us/articles/15794785491351-Are-your-games-family-friendly-What-are-they-rated); [Jackbox blog: keeping stream safe](https://www.jackboxgames.com/how-to-keep-your-stream-safe-while-playing-jackbox-games/) (search summary)
- **Extended Timers:** Recommended for new players and for remote play, to allow for lag. — [Jackbox: tips for playing virtually](https://www.jackboxgames.com/our-tips-for-playing-jackbox-games-virtually-over-the-holidays) (search summary)
- **Customer survey responses (Nov 14 2022):**
  - **Disconnects:** These are a top frustration. The official fix is to refresh the browser and tap "Reconnect", which Jackbox says works about 90% of the time. Changing your name or re-entering the game can cause a permanent disconnect.
  - **Skipping tutorials:** Players asked for this. Since Pack 6, the VIP can skip tutorials from their phone, and tutorial videos are also on YouTube.
  - **Settings:** Many players never open the settings menu.
  - **"Megapicker":** Players have asked for one menu to pick across all games for years.
  - Source: [Jackbox: responding to customer survey](https://jackboxgames.com/responding-to-your-questions-from-the-jackbox-customer-survey)
- **Connection complaints:** Connection problems are the most common complaint in reviews and on Steam.
  - Phones get kicked soon after joining, and rejoining fails with "invalid room code".
  - Phone screens go dark between turns and sometimes need a jackbox.tv refresh.
  - A Party Pack 11 reviewer found connection problems common.
  - Sources: [Steam PP1 discussion](https://steamcommunity.com/app/331670/discussions/0/619574421241120886); [CGM/COGconnected PP11 review](https://cogconnected.com/review/the-jackbox-party-pack-11-review/); [COGconnected PP10 review](https://cogconnected.com/review/jackbox-party-pack-10-review/) (search summaries)
- **Downtime praise:** The PP10 review praised the pack for avoiding long lulls, with players rarely left waiting on slow tasks. — [COGconnected PP10 review](https://cogconnected.com/review/jackbox-party-pack-10-review/) (search summary)
- **Price:** Some people feel the per-pack cost is steep if they only like a few of the games, while many say it is worth it for groups. This comes from a secondhand blog summary of Reddit, so it is low reliability. Party Pack 7 lists from $19.99 on Switch, with PC deals around $11. — [Blog summarizing Reddit](https://kibana.briz.ua/blog/jackbox-tv-app-what-reddit-users-are-saying-1764798259); [Slickdeals PP7](https://slickdeals.net/f/15868027-the-jackbox-party-pack-7-pc-digital-download-12-60)

### Inferences
- **Idea: QR code on the lobby screen.** Us All already has codes and invite links. A QR code on the host's lobby screen would match Jackbox's PP9 join flow and suits the same-room use case best: one phone shows the QR code and the others scan it.
- **Idea: host-reconnect grace period.** Us All's host phone is the single point of failure. Jackbox's 5-minute pause on host drop suggests a grace period: keep peers connected or waiting with a "Host reconnecting…" screen, and save the state to the host's localStorage so a refreshed host can resume. Player reconnects should key on a stable client ID in localStorage, not on the name. Jackbox warns that changing the name on rejoin breaks reconnects.
- **Idea: one "VIP" with lobby controls.** The VIP should get kick, skip tutorial/rules, force next round and "start" controls. Kicks mid-game should only be allowed while the room stays above the mode's minimum player count.
- **Idea: a "No timer / wait for all" vs timed toggle.** Jackbox ships both Extended Timers and No-Timer modes. For an in-room game without a TV, waiting for everyone with a host "force next" is a good default.
- **Late joiners as spectators.** Jackbox's late-joiners-become-audience pattern maps onto Us All as a "spectator until next round" state, rather than refusing the join.
- **Strengths to highlight:** Us All needs no shared screen and is free. These answer the two most common Jackbox barriers (needing a TV and a pack price). The cited complaint evidence for these is mostly about price and connectivity, though, not the TV requirement (see Gaps).

### Gaps
- No direct Reddit or Steam quote was found that specifically complains about "needing a TV/shared screen". It is plausible but uncited here.
- The exact max players per current Jackbox title (Quiplash 3 is commonly 3–8) was not verified in this session.
- Streaming lag complaints are only implied through Jackbox's Extended Timers advice. No primary complaint thread was retrieved.
- How Jackbox writes and refreshes prompts, and how many prompts each game has, was not found. Search returned no writers' room source.

## Q2. Feature/settings comparison: Gartic Phone, skribbl.io, Codenames, Spyfall, imposter apps, Psych!, Wavelength app, Kahoot/Heads Up

### Takeaway
Browser-first competitors (Gartic Phone, skribbl.io, Codenames Online) compete on configurability:
- presets
- timers
- round counts
- custom word lists
- shareable settings links

App-store competitors (Psych!, Wavelength) monetise with paid decks or packs, where only the host needs to own a pack. The official Wavelength app is co-op only, app-only (no browser), and lets the host force the next round. These points are directly comparable to Us All's Group Wavelength.

### Cited Findings
- **Gartic Phone presets and settings:**
  - It has 12 presets and a custom mode. Each preset has a gear icon to tweak its settings.
  - Custom settings include Time, Task Flow, Turns, Scoreboard, Secrecy, Animation and Estimated Duration.
  - Settings can be saved and shared by copying a link.
  - Source: [Gartic Medium: customize your match](https://medium.com/gartic/unlocking-gartic-phone-how-to-fully-customize-your-gartic-phone-match-3c3d67f418de) (search summary; page returned 403)
- **Gartic Phone moderation:** This toggle is in Custom Settings. Turning it off and on generates a new link and cancels the old one, which acts as invite-link revocation. — [Gartic Medium: moderation tool](https://medium.com/gartic/gartic-phones-moderation-tool-keeping-the-game-fun-and-safe-fce642d4814c) (search summary)
- **Gartic Phone mode count:** The current number of modes is disputed. Different sources say 9, 11 or 12, and modes have been removed and added over time (Movie and No Rush were replaced by Background and Complement). — [Gartic Medium: 4 fresh modes](https://medium.com/gartic/gartic-phone-updates-4-fresh-game-modes-to-spark-your-creativity-5bf7e1578974); [TheGamer: all modes ranked](https://www.thegamer.com/gartic-phone-all-game-modes-ranked/) (search summaries)
- **skribbl.io private rooms:** Sources conflict on some of the ranges, as noted.
  - **Rounds:** 2–10.
  - **Draw time:** default 80s. One source gives a range of 30–180s, another 15–240s.
  - **Players:** 2–20, with public games defaulting to 8.
  - **Hints:** 0–5 per word.
  - **Word mode:** normal, hidden or combination.
  - **Word choices:** 1–5.
  - **Custom words:** entered as a comma-separated list, with an option to use custom words only. The minimum is either 4 or 10 words, and sources conflict.
  - Sources: [Cinevva 2026 browser games review](https://app.cinevva.com/game-reviews/2026-11-21-best-multiplayer-browser-games); [Progameguides skribbl guide](https://progameguides.com/?p=272131); [Mytour private room guide](https://mytour.vn/en/blog/kinh-nghiem-hay/how-to-create-a-private-room-in-skribblio-mytour.html) (search summaries)
- **Codenames Online (official):** You can pick existing word lists in 44 languages or create your own custom word list for a session. — [codenamesgame.com play online](https://www.codenamesgame.com/play-online) (search summary). No official info on rematch or spectators was found.
- **Spyfall rules (physical game):**
  - 3–8 players, about 6–10 minute games ending on a timer.
  - Players question each other in turns.
  - Any player can accuse at any time, and a consensus vote decides.
  - The spy can reveal themselves at any time and guess the location. A correct guess wins for the spy, and a wrong guess loses.
  - Later variants (Spyfall 2, 2017) introduced multiple spies.
  - Source: [Wikipedia: Spyfall](https://en.wikipedia.org/wiki/Spyfall_(card_game))
- **spyfall.crabhat.com:** The once-popular free web version is now a parked "domain may be for sale" page. — [spyfall.crabhat.com](https://spyfall.crabhat.com/) (fetched 2026-12-18)
- **Psych! (Ellen / Warner Bros):**
  - At launch (Oct 2015) it had 3 free category decks ("Word Up!", "Is That a Fact?", "Movie Bluff!") and 9 more decks at $0.99 each.
  - A later Play Store review says the popular "The Truth Comes Out" deck now costs money.
  - These are older sources, and current pricing is unverified.
  - Source: [TouchArcade 2015](https://toucharcade.com/2015/10/08/ellen-releases-psych-a-mobile-multiplayer-guessing-game/); [Google Play listing](https://play.google.com/store/apps/details?id=com.wb.goog.ellen.psych&hl=en_US&gl=US)
- **Wavelength official app:**
  - **Platform:** iOS and Android only, with no web or browser version. It needs internet even in the same room, and has no voice chat.
  - **Players and modes:** 2–10 players, and bigger rooms "may become unreliable". It is fully co-op ("Everyone plays together as one team"), and teams-vs-teams is only in the board game.
  - **Turns:** Each player writes clues and everyone takes a turn as Psychic.
  - **Scoring:** The closer the guess, the more points.
  - **Host control:** The host can force the next round at any time, which locks the dial at its current position.
  - **Monetisation:** The base game is free with no ads. Packs cost $0.99–$4.99 (spectrums and avatars) and arrive every few months. Only the host needs to own a pack.
  - **Languages:** 9.
  - Source: [Wavelength App FAQ](https://www.wavelength.zone/app/faq); [App Store listing](https://apps.apple.com/us/app/wavelength/id1512834505)

### Inferences
- **Group Wavelength's niche.** Us All's Group Wavelength (one scale per lap, each player clues in turn, everyone else guesses with a needle) is close to the official app's co-op structure. The official app is app-only, with no browser version, so a free browser version fills a real gap. The host's "force next round / lock dial" control is worth copying.
- **Settings to copy from Gartic and skribbl:**
  - Shareable settings presets, via Gartic's settings link.
  - Custom word lists pasted as comma-separated text, via skribbl and Codenames. This is very cheap to add to Imposter and Most Likely To.
  - A configurable round count and timer.
- **Spyfall's spot in the browser.** With spyfall.crabhat.com gone, the free browser Spyfall-style niche is less crowded. Us All's Imposter can absorb Spyfall's "location + role" variant cheaply.

### Gaps
- Kahoot and Heads Up! were not researched in this session for lack of tool budget. Nothing about them is cited here.
- Fibbage-like games beyond Psych! were not researched.
- Rematch / "play again" flows, spectators and host migration were not confirmed for Gartic, skribbl or Codenames.
- No source was found on how any of these handle host migration. Most are server-hosted, so P2P host migration is an Us All-specific problem.
- The spyfall.app feature set (location packs, timer options) was not fetched.

## Q3. Lobby/onboarding best practices (QR, invite links, avatars, ready-up, min-player gates, tutorials)

### Takeaway
The cited evidence supports five lobby practices:
- QR codes that pre-fill the room code
- a single VIP/host who starts the game and can skip tutorials
- passwords or hidden codes for public settings
- minimum-player gates that also limit mid-game kicks
- skippable tutorials, which players explicitly ask for

### Cited Findings
- **QR join:** Jackbox added a QR code that opens jackbox.tv with the room code pre-entered in PP9 (2022). — [Jackbox PP9](https://www.jackboxgames.com/the-ability-to-kick-players-and-other-new-features-coming-to-party-pack-9/)
- **Who starts the game:** Either the VIP's phone or only the host device can start, via the "Start Game from Controller (Only)" setting. — [Jackbox PP8](https://jackboxgames.com/streaming-moderation-accessibility-features-jackbox-party-pack-eight)
- **Tutorials:** Players asked to skip tutorials, so the VIP can skip them from their phone (Pack 6+), and "Skip Tutorial" is also a setting. Some intros still need a manual skip. — [Jackbox survey response](https://jackboxgames.com/responding-to-your-questions-from-the-jackbox-customer-survey); [Jackbox PP8](https://jackboxgames.com/streaming-moderation-accessibility-features-jackbox-party-pack-eight)
- **Minimum player count:** This gates mid-game kicks. Kicks after the start are allowed only while the room stays above the minimum. — [Jackbox PP9](https://www.jackboxgames.com/the-ability-to-kick-players-and-other-new-features-coming-to-party-pack-9/)
- **Avatars as packs:** Wavelength's paid packs include avatars, which suggests avatars are valued enough to sell. — [Wavelength FAQ](https://www.wavelength.zone/app/faq)
- **Onboarding by difficulty (Imposter):** Use hint mode and common categories for new groups, and no hints, undercovers and shorter timers for experienced groups. — [Dronk imposter guide](https://dronkapp.com/imposter-game/)

### Inferences
- **Lobby ideas for Us All:**
  1. Show a QR code plus the 4-letter code on the host's lobby.
  2. Give each player a colour or emoji avatar picked on join. It costs nothing and helps vote screens, where players tap faces not names.
  3. Show "Need N more players" gates per mode. Imposter needs at least 3 and is best at 5–8, per the Dronk guide.
  4. Show a 3-bullet rules card at the first round of each mode, with "Got it" that the host can skip for everyone.
  5. Offer a "Beginner / Classic / Hard" preset per mode instead of raw settings, since Jackbox notes many players never open settings.
- **Ready-up:** No cited source found. A light "tap when you've seen your word" acknowledgement before Imposter discussion starts is a sensible adaptation, but this is an inference.

### Gaps
- No primary source on ready-up buttons, colour-avatar selection or invite-link UX patterns in Gartic, skribbl or Kahoot was retrieved.
- No GDC talk on Jackbox lobby design was located.

## Q4. Replayability and engagement (content volume, custom packs, player-written prompts, awards, recaps, sharing)

### Takeaway
Freshness comes from four sources:
- player-generated content (Quiplash and drawing games)
- paid or periodic content packs (Wavelength every few months, Psych! decks)
- custom word lists (skribbl, Codenames, imposter apps)
- post-game shareables (Jackbox's post-game sharing)

### Cited Findings
- **Post-game sharing:** Jackbox creates shareable content for Twitter after games. It is a standard returning feature, and some titles also offer merch of player creations after the game. — [Jackbox PP9](https://www.jackboxgames.com/the-ability-to-kick-players-and-other-new-features-coming-to-party-pack-9/); [Jackbox survey response](https://jackboxgames.com/responding-to-your-questions-from-the-jackbox-customer-survey)
- **Periodic packs:** Wavelength releases new spectrum and avatar packs "about every few months". — [Wavelength FAQ](https://www.wavelength.zone/app/faq)
- **Imposter content volume:** One app has about 20 categories of about 40 words each (~800 words), plus a random-category option. Another, Impostr., supports custom lists mixed with built-in ones. — [Dronk imposter guide](https://dronkapp.com/imposter-game/); [Impostr. App Store](https://apps.apple.com/in/app/impostr/id6759191231) (search summary)
- **Custom lists:** These are first-class in Codenames Online (custom word list) and skribbl.io (custom words, "use only custom words"). — [codenamesgame.com](https://www.codenamesgame.com/play-online); [Progameguides skribbl](https://progameguides.com/?p=272131) (search summaries)
- **Ease of play:** Quiplash is praised as "Requires creativity. Learned in 5 seconds. Phone is controller. Doesn't require seating arrangement". This is a single social media opinion. — [X post](https://x.com/bowtiedgerman/status/2018096435749629992)

### Inferences
- **Ideas for Us All:**
  1. **Superlatives at session end.** Most Likely To already produces natural awards ("Most voted: Alex – 7 times"), and a session recap screen with per-mode awards is cheap. No source in this session documents superlatives in competitors, so this is a suggestion, not a cited pattern.
  2. **Player-written prompts.** Let players submit "Most Likely To" / "Never Have I Ever" prompts in the lobby and mix them into the deck. This is a Quiplash-style lever with zero content cost.
  3. **Custom word list for Imposter.** Paste a comma-separated list, as skribbl and Codenames do.
  4. **Shareable results.** A shareable results card (canvas-to-PNG or a share-sheet text summary) mirrors Jackbox's post-game sharing.
  5. **Content scale.** Aim for at least several hundred Imposter words across 15–20 categories to roughly match ~800-word apps.

### Gaps
- No verified numbers for Jackbox prompt counts per game, Psych! deck sizes or Heads Up! deck counts.
- No source retrieved on achievements or end-of-game award screens in Kahoot or Gartic. Gartic's album/GIF sharing is widely known but was not verified this session.

## Q5. Player sentiment: what makes phone party games great or annoying

### Takeaway
In the retrieved sources, connection drops are the number-one complaint and minimal downtime is a key praise point. Tutorials that can't be skipped and per-pack pricing are secondary annoyances. Reddit sentiment could not be retrieved directly.

### Cited Findings
- **Disconnects:** Jackbox's own customer survey names phone disconnects as a frustration, and its fix only works about 90% of the time. — [Jackbox survey](https://jackboxgames.com/responding-to-your-questions-from-the-jackbox-customer-survey)
- **Connection failures:** Steam users report phones disconnecting right after starting and "invalid room code" on rejoin, and one said connection issues made the game unplayable. — [Steam PP1 discussion](https://steamcommunity.com/app/331670/discussions/0/619574421241120886) (search summary; older)
- **Downtime:** The PP10 reviewer valued "rarely left waiting" and noted phones going dark between turns. — [COGconnected PP10](https://cogconnected.com/review/jackbox-party-pack-10-review/) (search summary)
- **Group size:** Smaller groups mean less downtime between turns, but some players miss the chaos of a big group. — [paired.games](https://paired.games/games/jackbox-party-pack) (search summary)
- **Tutorials:** Players want to skip tutorials. — [Jackbox survey](https://jackboxgames.com/responding-to-your-questions-from-the-jackbox-customer-survey)
- **Price:** Players are split on price (summarised secondhand). — [Blog summary of Reddit](https://kibana.briz.ua/blog/jackbox-tv-app-what-reddit-users-are-saying-1764798259); [Steam PP2 2015 thread](https://steamcommunity.com/app/397460/discussions/0/485622864127509010)
- **Wavelength's limits:** The official Wavelength app requires app installs and internet even when players are in the same room. — [Wavelength FAQ](https://www.wavelength.zone/app/faq)

### Inferences
- **Highest-value reliability work for a P2P host-authoritative game:**
  - Wake Lock API so phones don't sleep between turns
  - automatic reconnect with a stable player ID
  - state resync on reconnect
  - a visible "Reconnecting…" indicator
- **Downtime.** In turn-based modes (Group Wavelength clue-giver, Kings Cup), non-active players should have something to do: predict, react with emoji, or see a live needle preview. This addresses the "waiting" complaint.
- **Keep text short.** Reading-heavy UIs were not directly cited, but given the same-room, no-TV setup, short prompts and large tap targets are prudent.

### Gaps
- Direct Reddit threads (r/jackboxgames, r/boardgames, r/partygames) were not surfaced by search. Sentiment on reading-heavy UIs, repetitive prompts and streaming lag lacks first-hand citations.
- No App Store review mining was done for imposter apps or Psych!.

## Q6. Imposter/Spyfall genre: rule variants and which are liked

### Takeaway
The genre has converged on a few configurable knobs:
- the imposter's hint level (none, category, category plus hint word, or a decoy word)
- the number of imposters, scaled with group size
- an optional "undercover" player who gets a near-miss word
- a clue or discussion timer
- the imposter's last-chance guess of the word after being caught

Guides recommend hints on for new groups and off, plus undercovers and short timers, for veterans. Spyfall's distinct twist is the location-plus-role structure and letting the spy guess at any time.

### Cited Findings
- **Impostr. hint modes:** None (pure bluff), Category, Hint word, Hint phrase, or Fake word. It also offers 1, 2 or more imposters and custom lists. — [Impostr. App Store](https://apps.apple.com/in/app/impostr/id6759191231) (search summary)
- **Dronk's round structure:**
  - **Round flow:** Setup, reveal, one-word clues per player in turn, vote, then resolve.
  - **Caught imposter:** gets one final guess at the word to steal the win.
  - **Wrong vote:** if an innocent is voted out, play continues, and imposters win once they equal or outnumber civilians.
  - **Player count:** 3–20, best at 5–8, with 3 the minimum for real deduction.
  - **Imposter count:** 1 for 3–5 players, 2 for 6–10, and up to half the table in "chaos" mode. The guide is internally inconsistent on these thresholds.
  - **"Imposter knows category" toggle:** the imposter sees the category and a one-word hint. It is on for new groups and off for veterans.
  - **Undercover:** a player gets a near-match word (e.g. "toucan" vs "penguin") and isn't told their role.
  - **Clue timer:** off, 30s, 45s, 60s or more.
  - **Categories:** about 20, with about 40 words each.
  - Source: [Dronk imposter guide](https://dronkapp.com/imposter-game/)
- **Dronk's variant guidance:**
  - Imposters who know each other can coordinate. Ones who don't second-guess each other, which adds "chaos".
  - Undercover mode makes the game harder for everyone.
  - Timed clues add pressure.
  - Mixed or tipsy groups should keep hints on.
  - Source: [Dronk imposter guide](https://dronkapp.com/imposter-game/)
- **Imposter counts by group size:** Imposter.online suggests 1 imposter up to about 7 players and a second from 8. Other sites suggest 2–3 imposters for 13–20 players. — [imposter.online how to play](https://imposter.online/how-to-play); [Linguaholic imposter game](https://linguaholic.com/games/imposter-game/) (search summaries)
- **Category as the only clue:** One guide argues the category is the imposter's only real clue, so it should be on in small games. — [Bluffin: imposter generator](https://bluffin.app/blog/imposter-game-generator/) (search summary)
- **Spyfall:**
  - Players have locations and roles, and one player is the spy.
  - It runs on a 6–10 minute timer with Q&A turns.
  - Players can accuse any time, and a consensus vote decides.
  - The spy may reveal and guess the location at any time, winning if right and losing if wrong.
  - Multiple spies appear in later variants.
  - Source: [Wikipedia: Spyfall](https://en.wikipedia.org/wiki/Spyfall_(card_game))

### Inferences
- **Imposter settings to adopt:**
  1. **Hint level:** None / Category / Category + hint word, defaulting to Category for new groups.
  2. **Imposter count:** Auto (1 for ≤7 players, 2 for 8–10) or manual.
  3. **Optional "Undercover" role:** a near-miss word, requiring word pairs in the content.
  4. **Discussion timer:** e.g. 2/3/5 min or off, with host "end discussion".
  5. **Clue round:** each player gives one clue in turn before the vote. It is optional, because Us All currently has free talk.
  6. **Caught-imposter guess:** keep the caught imposter's final guess, which Us All already has. Optionally allow a Spyfall-style "reveal and guess anytime" button.
  7. **Spyfall mode:** add a location list with per-player roles.
  8. **Custom word list paste.**
- **Most-endorsed defaults.** Across guides, hint on, 1 imposter and common categories for newcomers is the most consistently endorsed default. "Undercover" and multi-imposter modes are framed as veteran or chaos variants.

### Gaps
- No quantitative data (ratings, polls) on which imposter variant players prefer. The "well liked" evidence is guide-author opinion, not player surveys.
- Official Spyfall location count and Spyfall 2 rule specifics were not retrieved (Wikipedia didn't list them).
- spyfall.app's current settings were not fetched, and spyfall.crabhat.com is defunct.
