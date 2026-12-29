# Work progress — read this first in every session

The single place that says where the work stands, so a new session (after the terminal was closed) can
continue without asking. **Update it after every finished step** (move items between sections, add the
commit). Newest first inside each section. Details live in the linked files.

How to resume (any Claude account — this file and the repo hold everything): read "Now", check `git log --oneline -5` and `git status`, then continue with the first
unchecked step. Owner's rules: commit and push straight to `main`; work autonomously; run lint, types,
tests and build before pushing; keep the agent files current (`.claude/agents/`, one per game).

## Now

**Owner 2026-12-29 "how many players does Laravel hold?" → load test, then "yes" to the fixes:** staying on Laravel.
- [x] Tables left open after many players dropped at once (deadlock on ranking rows; the seat was marked replaced while the
      game stayed open), presence every 4 s, 24 php-fpm processes, the `uv` extension for Reverb, `php artisan optimize`.
      Measured on 5 cores: AI games 50 → about 100 players (bots are the limit), people only 200 → about 300. Numbers in
      `docs/DEPLOYMENT.md` §2.
- [ ] Next limit, not started: the processor time of the bots, Blot above all (about 0.2 s a turn).

**Owner 2026-12-29 "review the whole site as a senior UI/UX designer, mobile above all; Blot is the main game, then Poker,
then Durak":** review and rules in `docs/design/MOBILE_FIRST_REVIEW.md` — [x] order everywhere (migration
`2026_12_29_100000`), home, header and tab bar; [x] Blot, Poker, Durak phone tables on one screen; [x] game page, games,
wallet, profile, leaders; [x] tablet/desktop check — this commit. [ ] The owner looks at it and reports.

**Owner 2026-12-29 "add our name, make a logo, write Bisetka in all texts (table games)":** [x] name (setting, migration
`2026_12_29_120000`), tagline, a pavilion-with-spade logo, favicon, loading screen, texts — this commit. [ ] On the server set
`APP_NAME=Bisetka`. [ ] The domain (bisetka.am) isn't checked or bought.

**Owner 2026-12-28 "check all of Blot's rules, play it and find the bugs":**
- [x] Every rule compared with reblot.am, terz.am and belote.club; an independent referee (`BlotRefereeTest`) follows whole
      matches. Fixed: a trump lead must be beaten when possible (table and AI); a pair can't win the match by failing its own
      contract — 793f237.
- [x] Owner's answers: after a Quansh the deal's winners take blot; a kaput over a kaput takes the next number (26, 27, …);
      a player who must trump plays a trump even if it can't win; rules text updated (migrations `2026_12_28_150000` and
      `_160000`, run on dev by path at the owner's word; the Softbet ones stay pending) — this commit.

**Owner 2026-12-28 "make the Blot bots play like masters; think up the scenarios yourself":**
- [x] 1–2. Bidding rebuilt from self-play (`BazarReading`, `BidPlanner`) with a set of bidding situations as tests
      (`BlotBazarTest`): +4.54 ± 1.72 sai a deal against the old bot on 600 fresh deals — this commit.
- [ ] 3. Partnership signals (raises, discards): needs the owner's conventions. [ ] 4. A second self-play round.
      [ ] 5. The owner plays against it and reports mistakes.

**Owner 2026-12-28 "separate the agents by game, keep them small":** the one big gaming-agent file is split — [x] 11 game
agents + `slots-agent`, shared knowledge in the skills `platform-backend`, `platform-ui`, `live-checks` — 99b1f13; [x] an AI player
plays only its home game (`BotSelector::playersOf`, ADR 0026 addendum; 13–14 per game) — this commit.

**Owner 2026-11-24 "add casino providers like AGT, free open-source; use the logic, draw symbols like the
originals":** source = Slotopol (MIT, github.com/slotopol/server; kept in branch backup/before-slotopol-restore-2026-11-18,
services/slot-engine/game/slot/agt): 31 AGT maths sets ≈ 60 titles; inventory: lines + wild (substitute or expanding
on reels 2–4) + scatter for most, free spins in 9. Our build: maths ported to a data-driven house slot (exact RTP test
per game), one shared client page, symbols drawn in code in the classic style (no copied art, logos or brand marks).
- [x] 1. Engine `House\Agt\AgtSlot` (lines, wild none/substitute/expanding, scatter), converter
      `play/tools/slotopol_agt.py`, exact-RTP tests (ADR 0029); first games Seven Hot, Ice Fruits, Lucky Slot. Cherry Hot
      and Valentine's Day need the fill multiplier (whole reels of one fruit multiply line wins) — next.
- [x] 2. Shared client `play/agt/` (layout from the session, SVG symbol library, spin/lines/expanding wild/paced
      balance, pay table, upright layout), tiles via `play/tools/agt_tiles.mjs`; live: 27 real spins, wins, lines,
      scatter, expanding wild; in the casino page and lobby — this commit.
- [x] 3. Batch 2: Gems, 50 Gems, Hot Clover, Jokers, 100 Jokers, Ice Fruits 6 Reels (wild `line_wild`; gem/star
      symbols; wild variants joker/clover/crystal via `data-wild`); live: 36 real spins, 8 wins, 5×4 and 6×3 grids — 21cc1ff.
- [x] 4. Fill multiplier (`fill` left/center, exact proof) → Cherry Hot, Valentine's Day (own Valentine symbols,
      `love` theme); pay table shows the fill rule; scatter pays no longer squeezed — 6bc11a3.
- [x] 5. Two scatters → Shining Stars; mini reels ×3/×6/×9 → Egypt (own Egyptian symbols); exact RTP proofs; live: 40
      real spins, balances and mini reels match the server — this commit.
- [x] 6. Small grids and the free-games engine: Double Ice, Halloween, Ice Ice Ice (3×3), Zeus (4×4); all four equal
      the published RTP — this commit.
- [x] 7. Merry Christmas, Panda (3×3), Santa (4×4): free games from scatters that pay nothing; exact RTP — this commit.
- [ ] 8. The 5-reel free-spin games, starting with those needing no new rule (AI slot, Aladdin, Extra Spin III).

**Owner 2026-12-28 Softbet: declined virtual credits — not built.** The provider-independent wallet, approval lock and
rollback debts (ADRs 0030, 0031; 3 migrations, not run) wait unmerged on the local branch `feature/softbet-integration`.

**Owner brief 2026-11-20 "Mobile QA" — done (paused by the owner, resumed, finished):** Playwright suite `apps/web/e2e`
(README there), report `docs/qa/MOBILE_QA_REPORT.md`.
- [x] Iteration 1: audit (routes × 11 sizes, 11 games vs AI, 13 slots, admin) + visual review → H-1, V-1…V-19, C-1,
      G-1…G-6, A-1; fixes by UI/UX and Game UI developers, reviewed — 9908aad, 8f6f9b6, 3a2f51a.
- [x] Iteration 2 complete: all routes, games, slots pass at 320–1440; L-1 fixed. Open: none.
- [x] docs/qa/MOBILE_QA_SUMMARY.md + report status.

**Done — owner brief 2026-11-20 "HayBet" (17 items, verbatim in `docs/product/briefs/HAYBET-2026-11-20.md`).**
Owner decisions (2026-11-20, asked before starting): payments = build the architecture (new ADR; packages, orders
with statuses, provider adapter, purchase popup; no provider connected, no fake success; owner checks legality);
online counter = real count + a separate figure clearly labelled demo, never mixed; leaderboards = AI players earn
real points by playing real server games (AI arena), marked AI — no invented scores; AI avatars (item 13) =
skipped by the owner (2026-11-20: "skip it"): bots keep the current drawn portraits with the AI badge. Item 12 (5 s return,
then AI takes the seat for good) changes ADR 0021 → new ADR.
- [x] 1. Online counter: the header pill shows the real count, rolling to each value; a separate demo figure
      (`Platform/Presence/DemoActivity`: settings `online.demo_enabled` / `online.demo_base` 30,000, a daily rhythm
      ± drift per minute, same for everyone) in its own `demo` field and its own home stat tagged "Demo" with a note —
      never added to the real count — 42adcc2.
- [x] 2. `/` is the one home (guests: hero; players: welcome strip + their shelves, nothing twice); `/dashboard` is
      the games section (public); `/games` redirects there with its filters; links, sign-in and verify updated — 7358785.
- [x] 3–4. Boards (ADR 0026): every game ranked by points ×10 (win 100 / loss 50, totals scaled); 152 AI players
      (52 new names, mostly men; 12 near-duplicate handles renamed), one home game each (13–14 per game, never on two
      boards); the AI arena plays real AI-vs-AI games every 5 min and scores them; rows show games and win rate;
      admin: Bots → Home game, Settings → arena rate — d425a48.
- [x] 5. Navigation: the ☰ side drawer is gone; sections inline in the header (1280+), a second header row of icon
      pills (768–1279), and on phones a More panel dropping from the header (section tiles, sounds, language) next to
      the tab bar — b9f04ea.
- [x] 6. Payments architecture (ADR 0027): chip packages ($2–$15, admin-managed), payment orders with statuses,
      provider contract + signed webhook, Fishkas credited once on a verified "paid"; no provider ships, so buying is
      off and says so; packages on /wallet and in the out-of-Fishkas popup, which opens at a zero balance — 6d2f71e.
- [x] 7. HayBet brand: the name (setting, set by a migration unless an admin chose another), a new mark (gold chip with
      eight notches, an "H" whose crossbar is a diamond) drawn in code (`shared/ui/BrandMark`: BrandMark, BrandLogo with
      the two-tone wordmark) — header, phone header, footer, maintenance screen, favicon, loading screen, page title.
      An uploaded admin logo still wins — d635e5f, fix e6292c9.
- [x] 8. Casino sounds (synthesized, one on/off switch): a quiet lounge ambience outside tables (soft chords drifting
      every 12–20 s, a distant chip clink now and then, about 4 % volume, after the first tap), a welcome chime once a
      session, a game-start riffle, reward coins (daily bonus, gifts, top-up, level rewards), a level-up fanfare;
      win/lose and buttons already had theirs — cbe4b81.
- [x] 9. Engagement: daily missions (3 a day, two alternating sets) and weekly challenges (2), progress only from
      games that earned XP (anti-farming), Fishka rewards claimed once (ledger `mission_reward`), a Missions panel on
      home; level-up popup now with fireworks and a fanfare. Already there: daily streak bonus, gifts, wheel,
      achievements incl. daily best / weekly champion, ranks, frames. Not added: VIP (owner said no), tournaments (none
      exist) — 47e6dd3.
- [x] 10. Mobile game navigation bug — root cause: after a matchmaking game, the server kept the matched room as a
      2-minute hint and `MatchmakingStatus` (on every game page) followed any room it saw, cached or fresh, so "Return to
      lobby" or opening another game sent the player back into the finished room and its result popup. Fix: the
      server forgets a matched room once its game is over; the client follows a match only while it was searching and
      clears the status on entering the room. Regression tests on both sides (the web one fails on the old code) —
      78249e2.
- [x] 11. Checkers timer: `TurnTimer` (ring draining with the server's deadline, seconds inside, red from 10 s, a
      gentle tick in the last 5, none under reduced motion) on the acting player's seat plate — Checkers, and Chess /
      Nardi without a clock — 5882196.
- [x] 12. Disconnection (ADR 0028): presence every 2 s + a keepalive "away" when the page closes or the player leaves
      the table; quiet 6 s = disconnected; a 5-second return window decided by server time under the room lock (4.9 s
      keeps the seat, 5.0 s doesn't); then AI takes the seat for good (2-player tables too; chip tables cash out;
      AI-only tables end); playing elsewhere ends the window. Seat plates count down, then show the AI face; small
      banners; "Return to the game" button. Fixed on the way: AI couldn't move for a seat taken over after Leave.
      Live: player2 closed the page → countdown on player1's screen at 0.5 s, AI took the seat at 5.1 s — 7f13013.
- [—] 13. New photorealistic AI faces — skipped by the owner (2026-11-20).
- [x] 14. AI reads as AI everywhere: the Avatar gives AI players a holographic cyan/violet ring and an "AI" chip (with or
      without an uploaded picture); Blackjack, Domino, Ludo, Rummy and Pool — which draw their own seats and showed no
      AI mark — now show the ringed AI face by each AI seat (`AiSeatMark`) — d41b87c.
- [x] 15. One background everywhere: the homepage's night room on every page, game lobbies and tables included (the
      room-only `.classic-scope` tokens, the green `.table-room` and the per-game page backdrops are gone; the tables
      keep their own felt, wood and boards). Checked: all 11 tables vs AI at 1440 and 390 — 9a988ff.
- [x] 16. Big Wins: only wins of 100,000+ Fishkas (admin `wins.feed_min`) are listed and announced, from the last
      30 days; smaller ones still count for leaderboards and achievements; a 100,000+ chip, stronger gold amounts,
      an honest empty state — this commit.

**Owner 2026-11-18 "remove Slotopol, find open-source providers like AGT / Pragmatic / Novomatic":**
- [x] Slotopol removed from the app: the six integration commits reverted on main (tree = 1ffa46c), branch
      `slotopol-original` deleted, its containers/volume/images and dev data removed. Backup of the removed work:
      branch `backup/before-slotopol-restore-2026-11-18`. The casino has the 12 APEXSLOTS house slots (ADR 0024).
- [x] Research: no free open-source slot with provider-quality art beyond APEXSLOTS on GitHub
      (docs/research/slot-providers-2026-11-18.md); OpenGameArt "Jungle Slot Assets" (CC0) is a complete design →
- [x] Jungle Slot, the 13th house slot: original 1920×1080 layout rebuilt from the PSD layers (play/jungle-slot),
      5×3 20-line wild-chest maths ours, exact RTP 95.61387608 % (JungleSlotTest), credit line per game
      (`CreditedHouseSlot`). Live: desktop, phone sideways/upright, spins, wins, Info, Lines.

**Owner brief 2026-11-15 (strict order; casino only after phase A is done and tested; no asking — owner checks at the end):**
Phase A — platform first:
- [x] A1. Restore game categories and images on the home page (the casino home of 1ebcb25 dropped the lobby): every
      game with its picture, category filter, clickable cards, category banners; the top 3 (Blackjack, Poker, Blot)
      much larger, premium, TOP badge.
- [x] A2. Big Wins: works with real data and refreshes about every 5 s. Cause found: `game_wins` is empty — no person
      has had a net win since it shipped. Fix: real results only — people's Fishka wins, plus AI players' real wins
      from real games, marked AI; never invented (owner allows "clearly identified AI/demo"; we use real AI results).
- [x] A3. Online players counter at the top, from real connected sessions; live.
- [x] A4. AI opponents — personalities (pace + poker/blackjack style) and drawn AI faces —: personalities/styles (names and avatars exist: 100 bots), marked AI (ADR 0022).
- [x] A5. Blackjack dealer — drawn croupier with reactions, shoe, dealt/flipped cards, optional tip (out-of-turn engine action) —: dealer character + avatar, deal/flip animations from the shoe, reactions; optional
      Fishka tip to the dealer after a win (server-side debit, ledger type `dealer_tip`, reactions by amount).
      A tip goes to the house, never to a user (house rule holds).
- [x] A6. Design/animation polish (count-up balance, win burst, hover shine on cards/banners/gold buttons, page rise-in) — (keep the direction): screen transitions, hover, animated cards, win effects,
      animated balance.
- [x] A7. Tested end to end (live: categories/images/top 3 shots, tip in a real game + dealer thanks, win → Big Wins, online count, card deal animations counted; suites 658 API / 236 web; CI green). Found and fixed: feeds rate limit (d2d0b09), double deal animation in dev.
Phase B — casino:
- [x] B0. Slot provider research → `docs/research/casino-slots.md`: no provider is both licensed for us and able to
      take a secure Fishka wallet for free → no slot is playable until one is connected; owner decides option A
      (commercial provider) or B (MIT outcome tables + MIT renderer).
- [x] B1. Casino banners managed in admin (Content → Casino banners: picture, title, text, button, link, visible,
      date window, order; audited) and the home carousel (`PromoBanners`, nothing shown when none) — this commit.
- [x] B2. Slot wallet (`Platform/Slots`: signed provider calls, unique tx ids, win cap, rollback; ADR 0023) + adapter
      contract (no adapter ships) + admin Casino → Slot providers / Slot games / Slot wallet calls — this commit.
- [x] B3. Top Winners: the leaderboards already rank real game wins (people only); slot wins join when a slot runs.
- [x] B4. Casino shelf (Blackjack, Poker; first), lobby search over all games, "Recently played" — this commit.
- [x] B2c. House slots from APEXSLOTS open-source games (owner 2026-11-16: "find open-source casino code… copy slot
      to my code"; ADR 0024): [x] infrastructure (house provider, `HouseSpins`, `slot_spins`, `/slots/{slug}/play|spin`,
      `/casino/slots/:slug` iframe page, slots shelf, `play/shared/house.ts`) + Stellar Sevens (exact RTP test) —
      b62f755; [x] Nitro Hot, Scorching Hot (exact RTP tests, live spins incl. a win) — 666c987; [x] Tropic Escape (free games;
      exact RTP incl. free games via Wald; feature-client adapter `play/shared/apex.ts`) — 4ea6abb; [x] Pearl Reef (shared `WildLinesFreeGames`, exact RTP) —
      49d3a42; [x] Discovery Voyage (galleon wild in free games) — d7f5981; [x] Golden Papyrus (book: expanding symbol) —
      ebb4518; [x] House of Ra (best-way free games) — b2770b4; [x] Samurai (wild reels) — 2f913c0; [x] The Dynasty (heirs) — 1471e36; [x] Fairytale (covered reels; a free-games round
      seen live: 10 games, 669 on a 10 bet) — 9c6691d; [x] Bumper Crop (avalanches + ladder) — this commit. All 12 done. (owner 2026-11-16: no keno, open-source slots only);
      Client copy: apps/web/play/tools (vendor_slot.py stateless, vendor_feature.py free games).
- [ ] B2b. (superseded by B2c) Open-source slot provider (MIT Stake Engine Math SDK sample tables, drawn by our server): BLOCKED — running
      the SDK (pip + third-party code) was denied by the permission classifier; needs the owner's permission.
- [ ] B5. Identity/sounds pass (after the owner's homepage/AI/poker ticket below).
Owner ticket 2026-11-16 "Homepage UI Improvements" (in progress):
- [x] Compact welcome strip with daily bonus / free gift / lucky wheel tiles; Try next = game cards with Durak — f9dc4cf.
- [x] Human-like AI for all games: `HumanPace` (choices, ponder, personality, stagger, timer), lapses one level down,
      "… is thinking" caption + ThinkingDots at avatars (ADR 0021 addendum) — this commit.
- [x] Poker: cards dealt one by one from the deck round the table, board cards face up, showdown flips, deal sound
      (games/cards/motion.ts).
- [x] Dealer lines: short, 3 variants per situation, never the same twice in a row, a bust line.
- [x] Avatar taps open the reactions picker for that player (emoji flies to them; quick message over your own avatar;
      your own avatar: emoji in its place for 2 s; Profile button → card); chat bar removed; Blackjack, Domino, Ludo,
      Rummy and Pool plates tappable (SeatTap) — this commit.
- [x] Live check (headless Chrome, player1): compact strip on desktop/phone, poker deal order and flips counted in a
      real hand, AI thinking caption + dots, emoji to an AI's avatar, quick message over mine, my avatar emoji 2 s.
Owner brief 2026-11-17 "complete redesign + Latin transliteration search":
- [x] Search (critical): `features/search/gameSearch.ts` — one alias table by slug (`GAME_ALIASES`), Armenian/Cyrillic →
      Latin, sound folding (kh/h/x, sh, ch, y/i, doubles), prefix / word / inside / one-slip matches (first letter
      right); header search and the /games filter use it; a row found in another script is marked whole, one found by
      an alias shows that alias. All brief examples tested (unit + UI + live desktop/375) — 68ccf58.
- [x] Poker journey: rebuy after busting (`room.rebuy.*`: "Rebuy · N Fishkas", or the free top-up first at 0),
      a table hand history (hands seen since the page opened, newest first, earlier ones folded; real `last_hand`s),
      on phones the controls scroll into view when your turn starts — this commit. Re-checked: guest and signed-in
      pages at 375–1440 and the poker room at 375–1024 with More open — no overflow, no small targets.
- [ ] Not redone: the platform identity (Midnight Gold, ADR 0025, shipped today) and the game rooms (each game already
      has its own scene and board; chess/checkers share the classic board by the owner's earlier request).
Owner brief 2026-11-17 "poker turn, bets, AI avatars, chat/emoji":
- [x] Turn: the "waiting for X" line is gone; `games/poker/Controls.tsx` `TurnHeader` (Your turn · Action required /
      Thinking time + the actor's face / Waiting for players / Next hand) with a run-down bar (red under 10 s), the
      acting chair breathes (`turn-glow`), a light glides to the acting seat, seconds on the seat's plate; the room's
      caption steps aside for poker (trait `turnOnBoard`). Bets: chips 10/20/50/100 (first tap at least the minimum,
      next taps add; clamp to max), MORE opens a big slider above the chips (min/max, ±big blind, ½ pot / pot,
      Confirm); only server-offered actions incl. ALL-IN. AI faces: 200 Avataaars portraits in `public/ai`
      (`shared/lib/aiPortraits`, `tableFaces` keeps them distinct at a table). Reactions: sends worked in a live
      check (201 for every avatar, mine and AI); quick-message bubbles now name the recipient ("player1 → Levon").
      Live: chips raise 180, MORE custom amount, check, call, fold, all-in — all accepted; desktop + 390 px.
Owner brief 2026-11-17 "mobile QA, counter, card hover, logo":
- [x] Mobile QA at 375/390/414/768/1024/1440 (guest 9 pages, signed in 14 pages, 11 game tables vs AI at 375–768):
      header fits at 375 with the logo, poker side seats on screen on phones, 44 px tap targets for the back /
      forgot-password / history links; card hover = scale on a steady box (no shaking; hero face floats inside a
      still link, pointer tilt removed); logo → `/` (test). Not done: a fake online counter (26,504+, random) —
      declined, it would show players invented activity (owner rule of 2026-11-15); the real counter stays.
Owner screenshots 2026-11-17 "fix mobile issues":
- [x] Game pages at 375 px (all 11) no longer scroll sideways (PlayPanel grids, GroupPicker fieldset `min-w-0`); Blot
      table: bidding controls above the side seats, top seat left of the facts on phones, phone held sideways drawn at
      800×500 and scaled (`FitStage`), group + turn in the table bar; group badge no longer squeezed — this commit.
Owner brief 2026-11-17 "platform redesign, never the games" (ADR 0025, docs/design/MIDNIGHT_GOLD.md):
- [x] Midnight Gold identity (tokens, Unbounded + Manrope, radii, shadows), `.classic-scope` keeps the game rooms
      exactly (pixel diff of chess/poker rooms: 0.019 % / 0.005 %, animation frame and anti-aliasing), header (glass,
      section links, gold edge), home (HomeHero with real numbers + 3D fan, NightSky, SectionHeading), promo banners
      (Ken Burns, progress segments, glass arrows), top-game and lobby cards, wins/rankings panels, tab bar, footer,
      dashboard sky — this commit.
- [x] Page-by-page pass (desktop + 390 px, hy/en/ru): wallet balance and profile rank on the new reward plate
      (`.surface-reward`), daily-bonus and level-up dialogs, green PLAY (`--btn-play`, classic at tables), game ranking,
      achievement and big-win notices on night; header link = page title (Leaders); guest phone header fits (Log in in
      the tab bar); phone overflow fixed on home (wins/rankings grid), rank ladder (hy) and game pages (older bug) —
      this commit. Rooms re-checked: unchanged.
Owner brief 2026-11-17 "gaming platform redesign" (identity kept — the club look of TASK-048 — the work went into the
game moments; see `docs/research/game-moments.md`):
- [x] Table banners (`features/play/banners`: one at a time, majors first, minors dropped, no clicks taken, over the
      table bar): ALL-IN, WINNER / YOU WIN, quiet "Hand lost −N" at a showdown, "X joined / left" at every table.
- [x] Poker: all-in chair pulse, bets swept into the pot at each round's end (`ChipFlight from`), seat-in animation for
      new players; live: a real all-in hand (banner + red chair, then WINNER for the AI).
- [x] Chess, checkers, Nardi: the moved piece slides from its square (`games/motion/useSlidePiece`; Nardi's step from
      `pointMove`, a pure diff) — live: e2–e4 and the AI's reply both slid — this commit.
- [ ] Not done from the brief: a new visual identity (kept by choice), tournaments (none exist), daily challenges,
      friends, hand history, Blot/Durak extra effects (both already animate deals and bouts).
Owner brief 2026-11-17 "marketplace research → apply" (research and what was left out: `docs/research/marketplace-patterns.md`):
- [x] Header search with suggestions (`features/search`), favourites (♥ on cards, `favorites` table, `/me/favorites`,
      dashboard shelf, Favourites pill), `/games` filters (players, sort) with applied chips; fixes: duplicate
      ViewTransition names (Try next / popup posters pass `morph={false}`), Modal keeps an autofocused field focused,
      phone header fits 360 px (logo hidden under 380 px) — this commit.
Owner request 2026-11-16 (category popup):
- [x] On home/dashboard a category banner (and "All") opens its games in a popup (`CategoryPopup`, `?category=`,
      Back closes it), the whole screen on phones (`Modal fullScreenOnPhone`); the games page keeps its pills — this commit.
Owner request 2026-11-16 (dashboard screenshot):
- [x] Level card moved into the welcome strip (compact); under "Top games" the full catalogue by category
      ("All games", as on the landing page), then Try next, Big Wins / rankings — this commit.
Owner ticket 2026-11-16 "Game-Specific Leaderboards & Ranking":
- [x] Per-game points (`Platform/Rankings/Rankings`, `game_points` + unique `game_point_events`; settings
      `rankings.*` in admin Settings → Rankings): +10 win / −5 loss (also leaving), never below 0, people and AI,
      from `GameFinisher`; `rankings:backfill` scored past games (606 locally). API `GET /rankings/games/{slug}`
      (kind points|chips|null), `GET /rankings/{level|chips}` (people only). Web: `features/rankings`
      (`RankingList` medals + FLIP + profile popup, `GameRanking` on game pages, `HomeRankings` select on home and
      dashboard, replacing the old LeaderboardCard) — this commit.
Phase B — casino (only after A): banners managed in admin; slot games from ready-made providers (research licences;
no own slot engine; Fishka wallet server-side, no client-trusted results, replay-proof; document limits); slot admin;
Top Winners; casino lobby (search, filters, carousel, recently played).

**Earlier queue (done):**
**Owner queue (2026-11-14, in this order):**
- [x] Bidding: the bazar comes back to the bidder, play starts on their OK — dd29ada.
- [x] Cards redesign (CardFace, Fomin CC0 courts), Blot hand/table/avatar badges — 95a8d7e; matchmaking table — 653755a.
- [x] Per-game themes (games/themes.ts + GameBackdrop) and Blot rules text — 91958fb.
- [x] Compact lobby/player info for all games + online player count per game (`games.show_online`, off for poker and
      blackjack; people only) — this commit.
- [x] Card design from the owner's reference (casino jumbo index) — 29cbba2.
- [ ] Casino platform, in stages (owner: stages; AI marked everywhere → new ADR replacing ADR 0021's "never
      marked"; level tiers as named ranks, no "VIP" word; Fishka stays play money): 1) homepage + Blackjack/Poker/Blot
      showcase [x this commit], 2) Big Wins live (real players only, real-time) + >100,000 celebration [x this commit], 3) leaderboards [x this commit],
      4) achievements [x this commit], 5) rank tiers [x this commit], 6) casino sounds with on/off [x this commit].
- [x] AI marked everywhere (ADR 0022) — 5824006.
- [x] Side bar → ☰ account menu (no games list) with the language switcher — this commit; table messages bar redesigned, friendlier (owner screenshots 2026-11-14) [x this commit].
- [x] Player profile popup on every avatar (PlayerCard endpoint, PlayerProfilePopup, seatTrigger) — this commit. No gifts:
      Fishkas are never sent between users (house rule).
- [x] Professional Blot AI (look-ahead, card memory, bazar/Quansh/Sur, thinking time, arena) — this commit.
- [x] Quansh at any time during the bazar (out of turn), AI too — this commit (`HasOutOfTurnActions`, `ActsOutOfTurn`).
- [x] Matchmaking for all games: 10 s countdown, AI fills empty seats at 7 s, people first — this commit (reserved tables, MatchmakingTick; settings 7/10).
- [x] Admin Game Management: enable/disable/maintenance per game, end games under way, delete (archive or purge), audited — this commit (`Platform/Games/GameAdministration`).
- [x] Game-over panel (trophy, Fishkas won, +XP, New game / Exit) for every game — this commit (`ResultTrophy`, room `my_rewards`).
- [x] Blot home with modes (win / bet / target per mode) — this commit (modes Quick 101 / Standard 151 / Bazar 301, trait `modeCards`).
- [x] Blot AI research (3 agents, docs/research/blot-ai) and adopted techniques — e0fc1fe.
- [x] Blot AI learning round 2 (owner: "continue learning"): card-counting playouts and sequential halving measured, no gain (removed); Hall's-condition sampler kept — this commit. Self-play bid calibration learned from 1,200 contracts, measured −0.28 ± 1.90 (not shipped; tools kept).
- [x] 100 bots (owner): Armenian names and handles, varied levels, all play at the strongest level — this commit.
- [x] Next-gift timer + lucky wheel (free Fishkas) — this commit (`Platform/Fishka/FreeGifts`, /me/gifts). No VIP, shop or buying (owner).

**AI platform-wide (owner, 2026-11-12)** — "Play against AI" everywhere, AI always at the highest level, no difficulty
choice, matchmaking humans first then AI fills the seats, AI never marked, AI holds a disconnected player's seat at
tables of 3+ (they can come back; Leave = loss; 1-v-1: the one who stays wins). Shared services, each game keeps its bot.
- [x] 1. AI wording (en/ru/hy), highest level via `Gameplay/Bots/AiPlayers`, no difficulty picker, Bot pills removed from all boards — this commit.
- [x] 2. Matchmaking: people first, then `Matchmaker::fillWithAi` seats everyone waiting + AI in an ordinary matchmaking room (no offer, no countdown; admin: fill or keep waiting) — this commit.
- [x] 3. AI takeover (`Gameplay/Lifecycle/AiTakeover`, ADR 0021): away → AI holds the seat, back on return; Leave → loss, AI finishes the seat (not chip tables) — this commit.

**New games (owner, 2026-11-11)** — brief in the owner's message: add Blackjack, Domino, Ludo, 8-ball pool, Rummy, Hearts,
Spades, Battleship, Connect Four, Solitaire, and Blot (the owner thought it existed; it didn't — "blot also"), one at a
time, each fully done (engine, bot, Fishkas, UI, tests) before the next. Skill: `.claude/skills/game-platform-development`.
Owner said no extra agents (no UI/UX/PM review rounds unless asked). Not existing yet, owner decision needed before
promising them: achievements, leaderboard, friends (listed in the request as shared features).
- [x] 1. Blackjack (ADR 0019) — 934db02.
- [x] 2. Blot (Bazar blot, 4 players in 2 teams, to 301; owner chose 4 players) — ca711b1.
- [x] 3. Domino (Block, 2–4 players, to 100; owner chose Block) — f3f8294.
- [x] 4. Ludo (standard rules; owner said go) — 01bd960.
- [x] 5. 8-ball pool (server physics, ADR 0020) — 64a0d4c.
- [x] 6. Rummy (classic, 2–6) — 27d962c.
- [x] Blot audit and rebuild to Armenian Bazar Blot rules (owner request; spec `docs/games/blot-rules.md`) — this commit.
- [ ] 7. Hearts · [ ] 8. Spades ·
  [ ] 9. Battleship · [ ] 10. Connect Four · [ ] 11. Solitaire

**Paused by the owner's new request:** TASK-048 step 6 (QA of every page) — resume after the new games or when asked.

**TASK-048 · Complete platform redesign** — started 2026-11-09 (owner said yes). Brief (verbatim): `docs/product/briefs/TASK-048-platform-redesign.md`. Owner rule applies: no paid VIP, no value prizes.

Steps:
- [x] 1. PM market research → `docs/product/research/TASK-048-market-research.md` ("The Lamplit Room"; owner decisions listed at the end of its report: backend for leaderboards/friends/missions, brand name and logo, age confirmation).
- [x] 2. UI/UX agent: visual direction and design system → `docs/design/REDESIGN_048.md`, preview `docs/design/preview-048-home.html` (build order in its §7; show the owner the relit home at stage 6).
- [ ] 3. Platform redesign, by the steps in `REDESIGN_048.md` §7: [x] tokens and surfaces; [x] fonts; [x] primitives; [x] modal, tooltip (toast waits for a real use); [x] shell (`/ranks` link and TableBar come later); [x] home; [x] lobby and game pages; [x] dashboard; [x] tables (surround only; Nardi's walnut unchanged); [x] remaining pages (wallet, profile, auth, ranks). Not done from the spec: TableBar and floating GameOverPanel, Toast (no real use yet), featured double-width poster.
- [x] 4. Game redesign: poker, nardi, shashki, durak, chess (d5d33d5, 257c92d, f3eb0c5; report in IMPLEMENTATION_REPORT). [x] seat plates facing off for two-player tables (Nardi, Checkers, Chess); [x] game-over panel floating / bottom sheet / folded strip and the table bar; [x] Poker (phone bets clear the Bot pill; tokens); [x] Durak (tokens); [x] Nardi dice strip; Checkers/Chess already match §5. Known: at 390×844 poker's action buttons are below the fold (table is width-limited), as before.
- [x] 5. Polish: spinners on every server-waiting button, hover guards, featured double-width poster, turn pill pop (3f752a7); skeletons for the level and daily-bonus cards, dashboard error state with retry (this commit). Interface transitions already on 150/200/260 ms; XP bar and poker chips keep their longer reward motion. Seen for QA: the dashboard's "with us since" date shows an English month in hy.
- [ ] 6. QA of every page, comparison with the research, fixes, final report.

## Next

**Owner rule (2026-11-02): strict sequential order.** Finish one task completely (implemented, tested,
verified, pushed) before starting the next; never two at once; nothing partial. Order = the order the
owner gave them: TASK-043 (done) → 044 (done) → 045 (done) → 046 (done) → 047 (done) → 056 (done) → 057 (done) → 058 (done) → 048 (Now) (owner set 056, 057 after 047 on 2026-11-08). Older items below those come after.

Later (older backlog):
- From TASK-047 QA (O-2, predates it): the host's waiting table doesn't update when someone joins a table with
  3+ seats (`RoomService::join` sends no event).
- TASK-039 · Fishka follow-ups from PM: QA re-run of the 5 failed checks, frozen-clock midnight test,
  live multi-seat poker leave, matchmaking bot fallback without Fishkas.
- TASK-037 · Durak bout space at 1280×720, phone role bubbles 0.65rem.
- Owner questions 6–7 in `docs/product/PRODUCT_BACKLOG.md` (chip dumping at private poker; refill tops up
  or adds).
- The rest of B3 (`docs/product/PRODUCT_BACKLOG.md`), then B4 (needs the owner's choice).

## Done (recent)

- 2026-11-12 · AI platform-wide (ADR 0021): Play against AI at its strongest, people-first matchmaking with AI filling seats, AI standing in for away/leaving players — 2be2a17, 450be1c + this commit.
- 2026-11-12 · Blot bots: strategic Quansh (sampled deals played out with the real rules; 4 skills on 3 difficulties) — this commit.
- 2026-11-12 · Blot: number bids above 24, up to 80, Kaput over any number and over a Kaput (owner's answers) — this commit; cfe5fe6 had capped at 24.
- 2026-11-12 · Blot: the deal is shown card by card from the deck (server `dealing` phase); no "Bot" marks at tables, bots have Armenian names — this commit.
- 2026-11-12 · Blot: kaput stops at the first lost trick, Sur by either partner, table rebuilt to the owner's mockups, dealing and turn animation — this commit.
- 2026-11-11 · Blot: Armenian terms, table announcements (Blot/Reblot, Quansh/Sur, kaput, chakhel), deal log, trump/multiplier/tricks chips — this commit.
- 2026-11-11 · Blot: declared cards shown to all four players at once, announcement banner — this commit.
- 2026-11-11 · Blot rebuilt to Armenian Bazar Blot rules: sai scoring (the match no longer ends after one deal), no-trump, kaput, contra/recontra, announced declarations — this commit.
- 2026-11-11 · Rummy (new games 6/11): classic, 2–6 players — this commit.
- 2026-11-11 · 8-ball pool (new games 5/11): server-side physics, 1 v 1 — this commit.
- 2026-11-11 · Ludo (new games 4/11): 2–4 players, standard rules — this commit.
- 2026-11-11 · Domino (new games 3/11): Block dominoes for 2–4 — this commit.
- 2026-11-11 · Blot (new games 2/11): Bazar blot for 4 in partnerships — this commit. CI Web green again (22d27bf: resend-countdown race in a test).
- 2026-11-11 · Blackjack (new games 1/11): solo and 1–5 seat tables against the dealer, chips, bots — this commit.
- 2026-11-08 · TASK-058 Poker uses its phone layout at 900 px and below; the table's size follows the window height — this commit. Checked live at 1440, 901, 900, 820, 640, 639, 390, 360.
- 2026-11-08 · TASK-057 New Nardi board (own carved walnut design), with TASK-054 — 181b10b + this commit. QA and design `docs/qa/QA_REPORT_TASK057.md` (1 High, 4 Medium → fixed).
- 2026-11-08 · TASK-056 Home page redesign and game categories — 3909990, bc9daf7, 82b7612, 45b0ddf + this close-out. QA and design `docs/qa/QA_REPORT_TASK056.md`
  (7 bugs → fixed), PM ACCEPT WITH FOLLOW-UPS (`docs/product/VALIDATION_TASK056.md`; TASK-063, 064 done here; TASK-065 and owner Q21–23 open).
- 2026-11-08 · TASK-047 Level & XP progression — 51acc3e, 7935e4b, d0ab709, 19dc650 + this close-out. QA `docs/qa/QA_REPORT_TASK047.md`
  (135/148, 5 bugs → fixed), design `docs/design/REVIEW_TASK047.md` (NEEDS REVISION → all fixed), PM ACCEPT WITH FOLLOW-UPS
  (`docs/product/VALIDATION_TASK047.md`; TASK-059, 060 done here; TASK-061, 062 and owner Q18–20 open). Summary in IMPLEMENTATION_REPORT.
- 2026-11-07 · TASK-046 Nardi in two variants, Long (new engine variant: heads, closed points, head rule,
  no 6-wall, mars) and Short (the old backgammon engine), with a picture picker — 61a2181, e0aaa53, c7fc6b0,
  4876787, 6ea1ba0 + this close-out. QA `docs/qa/QA_REPORT_TASK046.md` (38/40 → fixed), design
  `docs/design/REVIEW_TASK046.md` (NEEDS REVISION → all 5 fixed), PM ACCEPT WITH FOLLOW-UPS
  (`docs/product/VALIDATION_TASK046.md`; TASK-055 mars wording — done here; TASK-054 reference-board extras;
  owner Q15 doubling cube, Q16 mars payout, Q17 first-turn head exception).
- 2026-11-07 · TASK-045 Poker table redesign (own art: stage, rail, felt, framed seats on chairs, dealer tray,
  corner table info) — fb3506a, be23f04, 5c3639b, 219b76d, b5d1031. QA `docs/qa/QA_REPORT_TASK045.md` (35/38 →
  fixed), design `docs/design/REVIEW_TASK045.md` (revision → Re-review APPROVED), PM ACCEPT WITH FOLLOW-UPS
  (`docs/product/VALIDATION_TASK045.md`; TASK-052 controls fit — done here; TASK-053 header deltas per hand;
  owner Q14 joinable seats; Q11 chat position).
- 2026-11-06 · TASK-044 Daily bonus popup with a login streak — 8c7a0d6, 89ecad5, b599e4e, 6c816e4, d93d67f.
  QA `docs/qa/QA_REPORT_TASK044.md` (38/41 → fixed), design `docs/design/REVIEW_TASK044.md` (NEEDS REVISION →
  fixed, mid-flight screenshot), PM ACCEPT WITH FOLLOW-UPS (`docs/product/VALIDATION_TASK044.md`; owner Q12:
  confirm amounts/repeat/reset — a 30-day streak is 137,000 vs 30,000 before; Q13: collect-in-popup instead of a
  silent credit; TASK-051 flaky guards test).
- 2026-11-02 · TASK-043 Emoji & Quick Messages + table chat (ADR 0017) — 491b624, 1d9dcef, 2967f6d, 54a3b6b,
  a21a698, c0c0bc4. QA `docs/qa/QA_REPORT_TASK043.md` (44/46 → fixed), design review APPROVED after two
  revisions (`docs/design/REVIEW_TASK043.md`), PM ACCEPT WITH FOLLOW-UPS (`docs/product/VALIDATION_TASK043.md`:
  owner questions 9–11, TASK-050 mute one player = owner's call).
- 2026-11-01 · TASK-040 groups, poker real balance, bots — b90cd47, 7ce1f4a, d4ca892, edd04cf; QA fixes
  fd32039; design fixes 288639d. QA `docs/qa/QA_REPORT_TASK040.md`, PM `docs/product/VALIDATION_TASK040.md`,
  design `docs/design/REVIEW_TASK040.md`, report in IMPLEMENTATION_REPORT. QA re-run 2026-11-02: fixes confirmed;
  R-1…R-4 fixed — cc236d2.
- 2026-10-31 · Admin: edit a player's details (username, email, phone, language, display name, country,
  bio; re-verification on email/phone change; audited). Fishka design-review fixes (popup focus/inert,
  cooldown state, contrast, 44 px pill). Lock timeout → 422 — 7032ada.
- 2026-10-31 · TASK-038 Fishka currency + QA fixes — 53018b3 (pushed with 7032ada) (QA report `docs/qa/QA_REPORT_FISHKA.md`,
  ADR 0015).
- 2026-10-30 · Waiting table shows you at the bottom — e59414a.
- 2026-10-30 · TASK-035 Durak redesign, TASK-036 Poker hand result, pause between hands — 79a053d, a3ea54b.
- Earlier batches: B1, B2 (see `docs/development/IMPLEMENTATION_REPORT.md`).

## Local environment notes

- Stack: `make up`, `make web` (Vite on 5175; for phones on the LAN: `VITE_REVERB_HOST=<lan ip> npm run dev -- --host`,
  and `apps/api/.env` has the LAN origin in `SANCTUM_STATEFUL_DOMAINS`). After backend job/class changes:
  `make restart` (queue workers keep old code).
- Headless Chrome for checks: CDP port 9333; driver scripts in the session scratchpad (`tools/cdp4.mjs`) —
  recreate if missing (see the gaming-agent notes).
- Test accounts: player1/player2@example.test (password `password`); QA admin accounts exist in the dev DB.
- Never run two backend test commands at once (shared testing DB).
