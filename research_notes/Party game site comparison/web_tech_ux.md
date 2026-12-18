# Web tech and UX best practices for a small, free, browser-based multiplayer party game (PeerJS on GitHub Pages)

Scope note: research done 2026-12-18. Sources are a mix of primary docs (Cloudflare, Firebase, Supabase, GitHub, W3C, MDN, WebKit/Apple, PeerJS source) and secondary or vendor write-ups, flagged as such. A few canonical reference URLs (marked "canonical ref, not fetched this session") are standard spec pages cited for well-established facts. Everything else was read or surfaced in search during this session.

---

## 1. WebRTC/PeerJS reliability, TURN, alternatives, and host migration

### Takeaway
The free PeerJS cloud broker (0.peerjs.com) has no SLA, no stated limits, and a history of outages. Its built-in TURN uses a shared public password on port 3478 only (no TLS/443), so roughly 10–20% of real-world pairs that need a relay may fail on restrictive or mobile networks. The cheapest big reliability win is to pass your own `iceServers` to PeerJS, using Cloudflare TURN (1,000 GB/month free) or Metered. A lightweight server-authoritative backend (Cloudflare Durable Objects / PartyServer, Supabase Realtime, Firebase RTDB) removes both the NAT problem and the "host phone holds all state" problem, at the cost of no longer being purely static.

### Cited Findings

**PeerJS cloud broker and default TURN**
- PeerJS 1.5.4's default config hard-codes `CLOUD_HOST = "0.peerjs.com"` and `iceServers` = `stun:stun.l.google.com:19302` plus `turn:eu-0.turn.peerjs.com:3478` and `turn:us-0.turn.peerjs.com:3478` with the public credentials `username: "peerjs"`, `credential: "peerjsp"`. No `turns:`/port-443 entry is listed. — [PeerJS v1.5.4 lib/util.ts](https://raw.githubusercontent.com/peers/peerjs/v1.5.4/lib/util.ts)
- The official cloud page says the service is shared ("you will be sharing it with other people") and that "IDs may collide if you set them manually". It recommends that high-traffic apps host their own PeerServer, links a status page (status.peerjs.com), and asks for donations to "keep our servers running". It states no limits or uptime guarantees. — [PeerJS Cloud](https://peerjs.com/server/cloud)
- Past outages are documented in GitHub issues. A 2020 thread reports the public TURN server down while STUN still worked. — [peers/peerjs #671](https://www.github.com/peers/peerjs/issues/671). A vendor-authored round-up (author works at Metered, a TURN seller) also cites #941 (April 2022, "server down") and #851 (2021), describes the broker as "donation-funded community service with no SLA", and says users learned of outages through the issue tracker. — [dev.to: PeerJS alternatives in 2026](https://dev.to/alakkadshaw/peerjs-alternatives-in-2026-free-turn-auto-reconnect-and-which-webrtc-library-to-actually-pick-14ad)
- The same (vendor) source's code review of PeerJS v1.5.5 (June 2026) says `peer.reconnect()` is manual, makes a single attempt with no backoff, and that a failed ICE connection is closed rather than ICE-restarted (no `restartIce()` in the code). It describes PeerJS as "maintained, not dead". — [dev.to (Metered-affiliated)](https://dev.to/alakkadshaw/peerjs-alternatives-in-2026-free-turn-auto-reconnect-and-which-webrtc-library-to-actually-pick-14ad)
- Custom TURN goes in via `new Peer(id, { config: { iceServers: [...] } })`. The vendor guide warns that static TURN credentials embedded in a client bundle can be leaked. — [ExpressTURN: Using with PeerJS](https://www.expressturn.com/docs/peerjs)
- Self-hosting PeerServer is the standard fallback (`peer` npm package, Docker images). — [npm: peer](https://www.npmjs.com/peer)

**How often TURN is needed**
- No authoritative, recent measurement turned up. Commonly quoted figures: "10–20% of WebRTC connections require TURN relay", higher on corporate and mobile networks — [dev.to colocohen](https://dev.to/colocohen/stop-paying-for-turn-run-your-own-in-nodejs-28ch). "Most large vendors I've spoken to report 20% TURN relay traffic" — [discuss-webrtc Google Group](https://groups.google.com/g/discuss-webrtc/c/5d_EJwM6iJM). See also [BlogGeek TURN glossary](https://bloggeek.me/webrtcglossary/turn/).
- Relay need comes not only from symmetric NAT but also from mobile carrier-grade NAT and from firewalls that block UDP. You cannot predict which users are affected. — [dev.to colocohen](https://dev.to/colocohen/stop-paying-for-turn-run-your-own-in-nodejs-28ch)
- The vendor source notes that relays listening on 80/443 with TLS help traffic get through corporate firewalls. PeerJS's default TURN has only `:3478` (see util.ts above). — [dev.to (Metered-affiliated)](https://dev.to/alakkadshaw/peerjs-alternatives-in-2026-free-turn-auto-reconnect-and-which-webrtc-library-to-actually-pick-14ad)

**Free or cheap TURN options**
- **Cloudflare Realtime TURN** (formerly "Calls"; the docs moved from /calls/ to /realtime/): the first 1,000 GB/month is free, shared with the SFU, then $0.05/GB. Only egress from Cloudflare to the client is billed. STUN at `stun.cloudflare.com` is free and unlimited. Self-serve and enterprise plans have the same features. — [Cloudflare Realtime TURN FAQ](https://developers.cloudflare.com/realtime/turn/faq/); [Cloudflare Realtime pricing](https://developers.cloudflare.com/realtime/pricing/)
- **Metered / Open Relay**: the sources conflict. The Open Relay page advertises a free TURN service with 20 GB/month — [Metered Open Relay](https://metered.ca/tools/openrelay/). Metered's pricing page lists a free tier of 500 MB/month TURN (ingress + egress) — [Metered STUN/TURN](https://metered.ca/stun-turn). Its docs say the free plan gets only `standard.relay.metered.ca` (no regional endpoints) — [Metered llms-turn-server.txt](https://www.metered.ca/docs/llms-turn-server.txt). No discontinuation notice was found.
- Bandwidth note: a party game sends tiny JSON state messages, not media, so even 500 MB/month of relayed data channel traffic is likely to be a lot of games (inference, see below).

**Alternatives to PeerJS's signaling**
- **Trystero**: serverless WebRTC matchmaking over public infrastructure, with strategies for Nostr (the current default), BitTorrent trackers, MQTT, IPFS, Supabase and Firebase, plus a self-hosted WS relay in newer versions. App data goes peer-to-peer and is end-to-end encrypted. SDPs are visible on the signaling medium unless the encryption option is on. — [Trystero GitHub](https://Github.com/dmotz/trystero); [Trystero README](https://raw.githubusercontent.com/dmotz/trystero/main/README.md). Trystero still needs TURN for hard NATs. It accepts custom `rtcConfig`/TURN (per the README; check the current version).
- **Firebase Realtime Database (Spark/free)**: hard cap of 100 simultaneous connections per database ("cannot be raised"). One connection is one device or tab. Further connections are rejected until existing ones close, and current users are unaffected. Blaze allows 200,000. — [Firebase RTDB limits](https://firebase.google.com/docs/database/usage/limits?hl=en); [Firebase RTDB FAQ](https://firebase.google.com/docs/database/faq-and-troubleshooting)
- **Supabase Realtime (Free)**: 200 concurrent connections, 100 messages/s, 2 million messages/month, with no overage (it is a hard ceiling). Exceeding msgs/s causes disconnects, and supabase-js reconnects automatically. Pro: 500 connections, 5M msgs, $2.50 per extra 1M. — [Supabase Realtime quotas](https://supabase.com/docs/guides/realtime/quotas); [Supabase Realtime pricing](https://supabase.com/docs/guides/realtime/pricing). (Separately, free Supabase projects pause after inactivity. Not verified this session.)
- **Cloudflare Durable Objects (Workers Free plan)**: available on the free plan since April 2025, SQLite-backed only. Limits: 100,000 requests/day, 13,000 GB-s/day duration, 5 GB storage. Over-limit operations fail with an error and reset at 00:00 UTC. — [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing); [Changelog 2025-04-07 DO free tier](https://developers.cloudflare.com/changelog/post/2025-04-07-durable-objects-free-tier/). The WebSocket Hibernation API keeps clients connected while the object sleeps, and idle objects are not billed for duration. — [DO WebSockets best practices](https://developers.cloudflare.com/durable-objects/best-practices/websockets)
- **PartyKit/PartyServer** runs each room as a Durable Object (secondary source only). A claimed free tier of "100K requests/day, unlimited connections" is unverified. — [dev.to PartyKit post](https://dev.to/0012303/partykit-has-a-free-api-build-multiplayer-apps-on-cloudflare-23hg)
- **Other managed P2P**: Metered's `@metered-ca/realtime` (vendor-described as MIT, ~13 KB gz, managed signaling + free TURN + auto-reconnect, not self-hostable). simple-peer's last release was Feb 2022. — [dev.to (Metered-affiliated)](https://dev.to/alakkadshaw/peerjs-alternatives-in-2026-free-turn-auto-reconnect-and-which-webrtc-library-to-actually-pick-14ad)
- Ably/Pusher free tiers were not researched this session (see Gaps).

**Host migration (star topology)**
- In a WebRTC star, when the host disconnects every host–peer connection is severed, and peers have no links to each other unless a full mesh exists. Re-forming needs the signaling server again. — [Bugnet: Construct 3 host migration crash](https://bugnet.io/blog/fix-construct3-multiplayer-host-migration-crash)
- A classic election rule (DirectPlay) picks the longest-connected peer as the new host, syncs missing state to it, and then has it announce itself to all peers. — [Microsoft DirectPlay spec: Host Migration](https://learn.microsoft.com/en-us/openspecs/windows_protocols/mc-dpl8cs/c188116b-228c-4c39-9959-381845f3d1af)
- Unity's legacy host migration loses any data that existed only on the host. — [Unity Manual: Host Migration](https://docs.unity3d.com/2019.2/Documentation/Manual/UNetHostMigration.html)

### Inferences
- **Highest-value fix (about 10 lines):** override PeerJS `config.iceServers` with Cloudflare STUN plus a TURN provider that offers `turns:` on 443 and UDP/TCP on 3478. Keep Google STUN as a fallback. This addresses the "2 players on a video call, on different networks" case, which is the one most likely to need TURN. Same-room 3–10 players on one Wi-Fi rarely need TURN. Phones on mobile data (CGNAT) are the risk.
- **Caveat for Cloudflare TURN:** it issues short-lived credentials from an API key, so a purely static site would need a tiny Worker (free) to mint credentials rather than embedding the key. Verify against [Cloudflare TURN credential docs](https://developers.cloudflare.com/realtime/turn/) (canonical ref, not fetched this session). Metered's static free credentials are simpler but can be leaked and abused.
- **Collision risk:** if 4-letter room codes are used directly as PeerJS IDs on the shared 0.peerjs.com broker, they share a namespace with every other PeerJS app. Prefix IDs with an app-specific string (for example `mygame-ABCD`) to avoid "ID taken" errors. This is based on the cloud page's collision warning, and the developer should check how IDs are currently formed.
- **Single points of failure:** the current stack depends on 0.peerjs.com (signaling) and peerjs.com TURN, both community-run. The developer has already seen an ISP block a host domain (vercel.app). A block or outage of 0.peerjs.com would break joining entirely. A self-hosted PeerServer, or Trystero with several strategies, removes that dependency.
- **Host migration, pragmatic version:** because the host already broadcasts full state, every guest holds a recent snapshot. A cheap approach: (1) the host persists state to sessionStorage/localStorage so a host page reload restores the game; (2) on host loss, guests wait N seconds, then the guest with the lowest join index re-registers the host peer ID (for example `mygame-ABCD`) with the broker and others reconnect to the same ID. This is feasible because the room code maps to a deterministic peer ID.
- For a 2–10 player game, Supabase (200 concurrent) and DO free tiers are generous. Firebase's 100-connection cap is about 10–25 simultaneous rooms, so it is the tightest.

### Gaps
- No uptime statistics for 0.peerjs.com or the peerjs TURN servers. status.peerjs.com exists but wasn't fetched.
- No primary measurement of TURN-required percentage specifically for mobile/CGNAT in 2025–2026. The 10–20% figures are vendor or anecdotal.
- No official rate limits for 0.peerjs.com were found.
- Ably/Pusher free-tier limits, and Supabase free-project pausing, were not verified this session.
- PartyKit's own pricing and status after the Cloudflare acquisition were not verified from primary sources.

---

## 2. Mobile web pitfalls: backgrounding, screen lock, Wake Lock, reconnects

### Takeaway
On iOS, assume every socket and data channel dies when the screen locks or the user switches apps. Wake Lock (now in all browsers, and working in iOS Home Screen apps since Safari 18.4) prevents auto-lock but not manual locking or app switching. A robust `visibilitychange` → reacquire wake lock → reconnect-and-resync path is required, not optional.

### Cited Findings
- An Apple Developer Forums post reports that WebRTC and Web Audio are suspended when the screen locks or Safari leaves the foreground on iOS, unlike other platforms. — [Apple Dev Forums 774239](https://developer.apple.com/forums/thread/774239)
- Developers report the WebSocket server seeing the client go away when Safari is backgrounded. — [Apple Dev Forums 696310](https://developer.apple.com/forums/thread/696310); [socket.io #2924](https://www.github.com/socketio/socket.io/issues/2924)
- A 2026 WebKit bug report (per the search summary, Safari 26.3) says that after resume, `new WebSocket()` stays at readyState 0 with no events, in both Safari tabs and Home Screen mode. — [WebKit Bugzilla 308073](https://bugs.webkit.org/show_bug.cgi?id=308073) (attribution from search summary, not opened directly)
- An iOS 17 WebKit bug reports that after locking, incoming video recovered after about 1 minute, but outgoing video sometimes didn't recover. — WebKit Bugzilla (search result list included [bug 259337](https://onbugs.webkit.org/show_bug.cgi?id=259337); exact bug attribution unverified)
- Apple's networking guidance (quoted in forums) says arbitrary sockets don't keep running once an app is suspended. — [Apple Dev Forums 779540](https://developer.apple.com/forums/thread/779540)
- **Wake Lock:** the Screen Wake Lock API is now supported in all major browsers. MDN marks it broadly available since March 2025. — [web.dev: Screen Wake Lock supported in all browsers](https://web.dev/blog/screen-wake-lock-supported-in-all-browsers?hl=en); [MDN Screen Wake Lock API](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API)
- On iOS 16.4–18.3, Wake Lock worked in Safari tabs but not in Home Screen web apps. This was fixed in Safari 18.4 (released 31 March 2025): "Fixed Wake Lock API for Home Screen Web Apps". — [WebKit bug 254545](https://bugs.webkit.org/show_bug.cgi?id=254545); [Safari 18.4 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes)
- Wake locks are released automatically when the page becomes hidden and must be re-requested on `visibilitychange`. — [Chrome Developers: Screen Wake Lock](https://developer.chrome.com/docs/capabilities/web-apis/wake-lock?hl=en)

### Inferences
- **Reconnect recipe for guests:** on `visibilitychange` to visible (and `pageshow`/`online`), (1) re-request the wake lock; (2) check `peer.disconnected`/`peer.destroyed` and connection `open` state; (3) if dead, call `peer.reconnect()` or create a new Peer with exponential backoff (PeerJS does only one attempt per call); (4) ask the host for a full-state resync instead of relying on missed deltas.
- **Host-side:** the host's phone is the riskiest device. If the host locks or switches apps (for example to answer the video call app on the same phone), all guests drop. In the UI, tell the host to keep the screen on and the app in the foreground, and consider showing a "Host is away, waiting…" state on guests instead of an error.
- **2-player-on-a-video-call case:** on iPhone, a FaceTime/WhatsApp call running in the foreground means the game tab is backgrounded. Players need to run the call on another device or use picture-in-picture.
- Persist the host's game state to storage on every change, so a host tab reload (or iOS tab eviction) can resume.

### Gaps
- No primary source quantifying how long iOS keeps a backgrounded tab's WebRTC data channel alive (seconds vs. immediate).
- Android Chrome tab discarding / freezing specifics (Page Lifecycle API) not researched this session.

---

## 3. PWA: installability, caching strategy, update prompts

### Takeaway
On iOS 26, any site added to the Home Screen opens as a web app by default, so a manifest plus a 180×180 apple-touch-icon is enough. Network-first for HTML plus cache-first or stale-while-revalidate for versioned assets is a sound pattern. Add a simple "new version, tap to reload" prompt via `skipWaiting` messaging, and avoid auto-reloading mid-game.

### Cited Findings
- Since iOS/iPadOS 26, every website added to the Home Screen opens as a web app by default, even without a manifest or `apple-mobile-web-app-capable`. Users can untoggle "Open as Web App" to get a bookmark. If a manifest exists, Safari uses it, including its icons. — [WebKit: Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/); [MacRumors: Safari changes on iOS 26](https://www.macrumors.com/2025/06/18/safari-changes-on-ios-26/); [heise: iOS 26 web app behaviour](https://heise.de/-10749652)
- The `apple-touch-icon` link element tends to override manifest icons on iOS. The usual size is 180×180 PNG. — [web.dev: Add an Apple touch icon](https://web.dev/codelab-apple-touch-icon); [firt.dev: iOS PWA compatibility notes](https://firt.dev/notes/pwa-ios/)
- An Apple forum thread reports "Add to Home Screen" not working on some iOS 26 setups (unresolved). — [Apple Dev Forums 793367](https://developer.apple.com/forums/thread/793367)
- A service worker counts as updated if it is byte-different. `self.skipWaiting()` activates it immediately instead of waiting for all tabs to close. — [web.dev: Service worker lifecycle](https://web.dev/articles/service-worker-lifecycle)
- Workbox's recommended update UX is to detect a waiting worker, show a reload prompt, `postMessage` the waiting worker to call `skipWaiting()`, then reload on `controllerchange`. Prompting matters most when HTML is precached. With runtime (network-first) caching, a prompt is less necessary. For stale-while-revalidate, `workbox-broadcast-update` can notify users. — [Chrome Developers: Handling service worker updates](https://developer.chrome.com/docs/workbox/handling-service-worker-updates?hl=en)

### Inferences
- The current network-first strategy is a good fit for a game that changes often: online users always get fresh code. Downsides: (a) on a slow or captive network it waits for the network before falling back, so add a short network timeout (~2–3 s) before using the cache; (b) offline is only useful for "how to play" screens, since PeerJS needs the network anyway.
- **Version-skew risk:** if the host runs new JS and a guest runs a cached old JS, message formats can mismatch. Send a protocol/app version in the join handshake, and show "please refresh" when it doesn't match. This is cheap and prevents confusing bugs.
- Never `skipWaiting()` + auto-reload during an active game. Defer the reload prompt to the lobby or end-of-round.
- Manifest essentials: `name`, `short_name`, `start_url` (keep the `?room=` param out of it), `display: standalone`, `theme_color`, `background_color`, 192 and 512 PNG icons (plus a maskable one), and the apple-touch-icon link. Note that Home Screen web apps on iOS have separate storage from Safari, so the localStorage name won't carry over (canonical behaviour per firt.dev notes; verify).

### Gaps
- Official Chrome/Android installability criteria for 2025–2026 not fetched this session.
- Whether iOS 26 "Open as Web App" preserves query strings (`?room=`) when added from an invite link was not verified.

---

## 4. Onboarding and sharing: QR codes, Web Share, link previews, deep links, how-to-play

### Takeaway
Show a QR code plus a big room code on the host screen (lean-qr is about 2–4 kB). Use `navigator.share()` behind a button with a clipboard fallback. Add OG/Twitter meta tags with an absolute 1200×630 og:image under 300 KB so WhatsApp/iMessage previews render.

### Cited Findings
- **lean-qr**: under 4 kB compressed, with a "nano" export of about 2 kB, no dependencies, and browser and Node support. — [lean-qr GitHub](https://github.com/davidje13/lean-qr); [npm lean-qr](https://npmjs.com/package/lean-qr)
- **qr-creator** (Nimiq): 12.2 kB minified / 4.75 kB gzipped, with rounded corners and gradients. — [nimiq/qr-creator](https://github.com/nimiq/qr-creator/)
- **Project Nayuki** QR generator: about 1,000 lines, no dependencies, correctness-focused, with a JS port. — [Nayuki QR Code generator](https://nayuki.io/page/qr-code-generator-library)
- **Web Share API**: secure context only, requires transient activation (must be called from a click), and is not Baseline because it is missing in some major browsers. Feature-detect `navigator.share`. — [MDN Web Share API](https://developer.mozilla.org/docs/Web/API/Web_Share_API); [MDN Navigator.share()](https://developer.mozilla.org/docs/Web/API/Navigator/share)
- **WhatsApp link previews (official Meta docs)**: og:image must be an absolute URL, under 600 KB, at least 300 px wide, with an aspect ratio of 4:1 or less. Previews are best-effort. — [Meta: WhatsApp link previews](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/)
- Several secondary reports say WhatsApp drops images over about 300 KB in practice (this conflicts with Meta's 600 KB). — [Flarum forum: WhatsApp embed](https://discuss.flarum.org/d/39207/5). 1200×630 is a cross-platform convention, not a spec requirement. — [dev.to: OG image sizes 2026](https://dev.to/corbanware/og-image-sizes-the-complete-guide-for-2026-4l6d)
- Meta's image guidance for link shares. — [Meta: Images in Link Shares](https://developers.facebook.com/docs/sharing/webmasters/images)

### Inferences
- **Minimal head block:** `og:title`, `og:description`, `og:image` (absolute https URL, 1200×630 JPG/PNG, ≤300 KB), `og:url`, `og:type=website`, `twitter:card=summary_large_image`. GitHub Pages is static, so every `?room=CODE` link shows the same preview. That is fine; make the description say "Tap to join the game".
- **Share text pattern:** `navigator.share({ title, text: "Join my game, code ABCD", url: "https://…/?room=ABCD" })`. Fallback: `navigator.clipboard.writeText(url)` plus a "Copied!" toast.
- **QR on host screen:** for same-room 3–10 players, a QR code on the host phone is the fastest join path (camera → link → name → in). Encode the full `?room=` URL, not just the code. Keep the 4-letter code big and readable for people whose camera won't scan.
- **Deep links:** the `?room=` param should prefill the code and focus the name field, or skip the name step if localStorage already has a name. Make the room code case-insensitive and avoid ambiguous letters (O/0, I/1).
- **How-to-play:** a dismissible 3–5 step overlay shown on first visit (flag in localStorage), with a "?" button to reopen. Show rules on all phones during the lobby, so the host isn't the only one explaining.

### Gaps
- iMessage and Facebook Messenger preview-specific requirements were not sourced separately (they generally follow OG tags).
- No measured data on QR vs. code-typing join success rates.

---

## 5. Accessibility for party web games

### Takeaway
Aim for 44–48 px tap targets (WCAG AA minimum is only 24 px), 4.5:1 text contrast, `prefers-reduced-motion` support, and proper slider semantics. Never rely on colour alone for player identity: pair an Okabe-Ito-style palette with names, initials or icons.

### Cited Findings
- WCAG 2.2 SC 2.5.8 Target Size (Minimum, Level AA) requires 24×24 CSS px, or adequate spacing. SC 2.5.5 (AAA) asks for 44×44 CSS px. — [W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html); [Smashing Magazine: minimum WCAG-conformant element size](https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/)
- Apple recommends 44×44 pt and Google/Material 48×48 dp. These are platform guidance, not WCAG, and points/dp are not identical to CSS px. — [Smashing Magazine](https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/); [GovtNZ: touch target sizing](https://govtnz.github.io/web-a11y-guidance/ka/accessible-ux-best-practices/mobile-apps/mobile-app-a11y-by-feature-type/touch-and-pointer-target-sizing.html)
- The Okabe-Ito palette (8 colours, from Color Universal Design) is designed to be distinguishable by colour-blind and non-colour-blind viewers. Examples: orange #E69F00, sky blue #56B4E9, yellow #F0E442 (the full set also includes bluish green #009E73, blue #0072B2, vermillion #D55E00, reddish purple #CC79A7 and black). It is a good first choice, but no palette is universal, so convey information by more than colour. — [The Node: Data visualization with flying colors](https://thenode.biologists.com/data-visualization-with-flying-colors/research/); [Siegal lab colour table](https://siegal.bio.nyu.edu/color-palette/)
- Text contrast minimum is 4.5:1 for normal text and 3:1 for large text (WCAG 1.4.3). — [W3C Understanding 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) (canonical ref, not fetched this session)
- Custom sliders should use native `<input type="range">` or the ARIA slider pattern (`role="slider"`, `aria-valuenow/min/max`, `aria-valuetext` for human-readable values, and keyboard arrows). — [WAI-ARIA APG Slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) (canonical ref, not fetched this session)
- `prefers-reduced-motion` media query. — [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) (canonical ref, not fetched this session)

### Inferences
- **Wavelength-style dial/slider:** a native `<input type="range">` styled with CSS gets screen-reader and keyboard support for free. If the slider is custom, add `aria-valuetext` (for example "62, leaning Hot") and a visible numeric readout.
- **Player colours:** with up to 10 players, 8 Okabe-Ito colours aren't enough on their own. Combine colour with a letter/initial badge or emoji per player.
- **Font scaling:** use `rem` units and avoid `maximum-scale=1`/`user-scalable=no` in the viewport meta, so iOS/Android text zoom works. Test at 200% text size.
- Wrap confetti, shakes and spins in `@media (prefers-reduced-motion: no-preference)`.

### Gaps
- No party-game-specific accessibility postmortems were found.
- Primary Apple HIG and Material pages weren't fetched. The figures come via Smashing/GovtNZ summaries.

---

## 6. Lightweight, privacy-friendly analytics, feedback, and error reporting

### Takeaway
GoatCounter (free for non-commercial use, no cookies, one script tag) or Cloudflare Web Analytics (free JS beacon) cover hobby needs without a consent banner. For errors, a `window.onerror`/`unhandledrejection` hook posting to a free endpoint is enough. Wire up custom events for "room created", "joined" and "connection failed" to measure the WebRTC failure rate directly.

### Cited Findings
- GoatCounter identifies unique visits without cookies or persistently storing personal data, is open source and can be self-hosted. — [goatcounter.com](https://goatcounter.com/); [GoatCounter rationale](https://www.github.com/arp242/goatcounter/blob/master/docs/rationale.md)
- GoatCounter is described as free for non-commercial use up to 100k views/month (secondary source, so verify on the pricing page). — [awesome-privacy-friendly-web-analytics](https://www.github.com/spekulatius/awesome-privacy-friendly-web-analytics)
- Cloudflare Web Analytics is free and privacy-first. One review found its beacon originally set a cookie that Cloudflare planned to deprecate, and another says it uses no cookies or IP hashes. Its current behaviour should be verified. — [ctrl.blog review of Cloudflare Web Analytics](https://www.ctrl.blog/entry/review-cloudflare-analytics/); [wmtips comparison](https://www.wmtips.com/technologies/compare/cloudflare-web-analytics-vs-goatcounter/)

### Inferences
- **Most useful metric:** log a custom event when a guest's connection to the host fails (ICE failed, timeout, or "peer unavailable") vs. succeeds. That gives a real measurement of whether custom TURN is needed. GoatCounter supports custom event paths via `goatcounter.count({path: 'event/conn-fail', event: true})` (per GoatCounter docs, not fetched this session).
- **Feedback:** a link to a Google Form, GitHub Issues, or a free form-backend in the end-of-game screen is zero-maintenance.
- **Errors:** a 10-line `window.addEventListener('error'|'unhandledrejection')` that sends `{message, stack, ua, appVersion}` to a free endpoint (for example a Cloudflare Worker that logs it, or GoatCounter events with a short message) avoids a heavy SDK. Sentry has a free developer tier (not verified this session).

### Gaps
- Plausible pricing (paid-only, no free tier as of my knowledge) and Sentry free-tier limits were not verified this session.
- Whether Cloudflare Web Analytics works on a GitHub Pages domain without proxying through Cloudflare (it is believed to work via a JS snippet) was not confirmed.

---

## 7. GitHub Pages specifics

### Takeaway
GitHub Pages is fine for this traffic level (100 GB/month soft bandwidth, 1 GB site). It sends `Cache-Control: max-age=600` and you can't change headers, so deploys take up to about 10 minutes to reach returning users unless the service worker bypasses the HTTP cache. A custom domain is a cheap hedge against hostname blocking, like the vercel.app block the developer hit.

### Cited Findings
- Limits: published site max 1 GB; source repo recommended ≤1 GB; 100 GB/month bandwidth (soft); 10-minute deploy timeout; soft limit of 10 builds/hour (not applied to custom Actions workflows). — [GitHub Docs: GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- GitHub Pages serves `Cache-Control: max-age=600` and does not allow custom headers. This is community-sourced, with no official GitHub doc found. — [Stack Overflow (mirror) on GH Pages max-age=600](https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/a/15122268); [GitLab Pages issue citing GH Pages' max-age=600](https://gitlab.com/gitlab-org/gitlab-pages/-/issues/69); [GitHub Community #4444: custom headers/HSTS not possible](https://github.com/orgs/community/discussions/4444)
- Header-injecting service workers (for example coi-serviceworker) are a known workaround for some header needs on GH Pages. — [Stack Overflow (mirror)](https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/a/15122268)
- GitHub's terms on Pages use (no commercial SaaS / excessive bandwidth). — [GitHub Docs: What is GitHub Pages](https://help.github.com/articles/what-is-github-pages)

### Inferences
- **max-age=600 and the service worker:** a network-first SW using plain `fetch(request)` may still get a stale copy from the browser HTTP cache for up to 10 minutes after a deploy. Use `fetch(request, { cache: 'no-cache' })` (revalidates with ETag, which is cheap) for HTML/JS in the SW, or add `?v=` version query strings to module imports. Browsers already bypass HTTP cache for the SW script itself on update checks (`updateViaCache` defaults to 'imports'), so `sw.js` updates are detected. The ES modules it imports may be stale, and bumping a version constant in `sw.js` forces a new install.
- Mixed versions are a real risk with no-build ES modules: one module can be fresh while another is cached. This is another reason for an app-version handshake between host and guests (see §3).
- A custom domain (about $10/yr) on GitHub Pages gives free HTTPS and decouples the game URL from `*.github.io`. If GitHub Pages or an ISP becomes a problem, the same domain can be pointed at Cloudflare Pages/Netlify without breaking shared links or installed home-screen icons. See [GitHub Docs: custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site) (canonical ref, not fetched this session).
- Putting Cloudflare (free) in front of a custom domain would allow custom cache headers. That adds complexity, though, and is probably not worth it at hobby scale.

### Gaps
- No official GitHub documentation confirming the 600 s max-age value. It comes from community observation (and is easily verified with `curl -I`).
- Whether *.github.io is blocked by the developer's ISP/region (or others' ISPs) is unknown. The custom-domain hedge is precautionary.
