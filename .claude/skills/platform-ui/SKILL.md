---
name: platform-ui
description: How game-platform's shared React UI works — visual identity and backgrounds, header, home, lobby, search, game page, room page and table bar, banners, piece and card motion, sounds, reactions, AI look, wallet UI, dates and other frontend gotchas. Use before changing or debugging shared screens or components in apps/web. A single game's board is described in that game's agent file.
---

# Shared UI

## Look, brand, navigation, pages
- Platform look = Midnight Gold (ADR 0025, docs/design/MIDNIGHT_GOLD.md): night surfaces, gold primary, violet second
  light, titles Unbounded / text Manrope (Noto Sans for Armenian); `emerald-*` tokens now alias the night shades.
  Home: `features/home/HomeHero` (real numbers only) + `NightSky`; section titles `shared/ui/SectionHeading`; lobby
  cards `posterStyles`; header `SectionLinks` from 1280 px.
- Lamplit Room (TASK-048; since ADR 0025 the game rooms only, plus the menus/shell vocabulary below; modelled on bazarblot.am): the app was a brass-edged window (`.club-frame`) over a lamp-lit
  wood room (`.club-room`); panels are `.club-panel`, icon medallions `.club-medal`. Warm tokens in
  `index.css`: accent is the green "play" colour, accent-text/gold is brass. Navigation (HayBet item 5, no side menu): the
  sections (`useSections`) inline in the header from 1280 px, on a second header row (`SectionBar`) at 768–1279, and on phones
  a header `MoreMenu` panel (section tiles, sounds, language) beside the tab bar; account pages in `UserMenu`; a back arrow on `/rooms/*`. Games are
  a 3D carousel (`GameCarousel`: arrows, dots, swipe, arrow keys, autoplay off with reduced motion);
  the opened game's art and title travel to its page with React `<ViewTransition name>` (names in
  `features/catalog/transitions.ts`; the Outlet is wrapped in one `<ViewTransition>`; don't use the
  deprecated Link `viewTransition` prop). The game page is a lobby: hero with real stats and the big
  green PLAY (matchmaking) + `ModeCard`s (bot, friend, invite code) rising in with `animate-rise`.
  Games without uploaded art use the SVG scenes in `GameArt.tsx`; few short choices are
  `Segmented` radio pills. Never imply VIP or cash prizes; chip packages exist (ADR 0027) but say plainly when buying is off.
- Game themes: `games/themes.ts` (`themeOf(slug)`: image from `assets/themes/<slug>.svg` — our own SVG scenes —, position, size, overlay, accent); `GameBackdrop` paints it as a fixed `-z-10` layer on `GamePage` and `RoomPage`. Quote `url(...)` (`JSON.stringify`): Vite inlines files under 4 KB as data URLs.
- Backgrounds (item 15): every page, tables included, uses the site's night `.club-room`; no `.classic-scope`, no
  `.table-room`, no per-game page backdrop (`games/themes.ts` now only colours the home showcase cards).
- Brand (Bisetka "սեղանի խաղեր", owner 2026-12-29; was HayBet; a pavilion with a spade): the name is the `general.platform_name` setting; the logo is `shared/ui/BrandMark`
  (`BrandMark`, `BrandLogo` = admin upload or mark + name + tagline `footer.tagline`); texts take the name as `{{name}}`; the same drawing as
  `public/favicon.svg` and the `index.html` loading screen.
- Routes (HayBet item 2, 2026-11-20): `/` is the one home (`LandingPage`: guests get `HomeHero`, signed-in players
  `features/home/WelcomeStrip` + favourites, Try next, `DashboardGames`); `/dashboard` is the games section
  (`GamesPage`, public, filter pills; the header's Games and the tab bar link here); `/games` redirects to `/dashboard`
  keeping `?category=`/`?q=` (`GamesRedirect`); `/games/:slug` unchanged. Sign-in and verify land on `/`.
- Game page (compact, 2026-11-14): one-line record chips in the hero, modes as compact pills (Blot: name + target; win/bet once under PLAY), groups as one compact row (short numbers, full figures in title/sr-only), rules in a `<details>`. `games.show_online` (admin toggle) + `playing_now` (people in active rooms, `Game::playingNow()` cached 15 s) drive the "N playing" chip, shown only when > 0.
- Casino home (2026-11-14): `features/casino` — `CasinoHero` (gold dust, floating chips, `.casino-gold` title sweep, glowing CTA; animations `float-chip`, `gold-dust`, `gold-glow`, `gold-sweep`, all `motion-safe:`) and `GameShowcase` (the main games) on `/`.
- Lobby (TASK-048): in "All" the first game (admin order) is a double-width featured `GamePoster` (`featured`, wide art,
  `lg:grid-cols-6`); category views stay plain.
- Home (2026-12-29, `docs/design/MOBILE_FIRST_REVIEW.md`): main games Blot, Poker, Durak (`features/casino/mainGames.ts`,
  also `games.sort_order`) → `GameShowcase` (Blot the large card with the only gold button) → promos → missions (folded on
  phones) → recently played and favourites as sideways shelves (`posterStyles.shelf`) → category banners, the other games,
  a slots shelf (12) → wins and rankings (5 rows + "See all" on phones). No search field here: the header has it.
- Phone chrome: header = menu, logo, search, balance, avatar (online and sound in `MoreMenu`); the tab bar's raised middle
  button opens the main game; no footer in rooms; the turn pill is one line. `GamePoster` quick seat only where hover exists.
- Home dashboard (2026-11-16): a compact welcome strip (avatar, greeting, Choose a game) with three perk tiles —
  `DailyBonusTile`, `GiftTiles` (features/gifts: free gift + lucky wheel) — icon over label on phones
  (no "Try next" since 2026-12-29). Home lobby: `RecentlyPlayed`
  (from `/me/games`), Casino shelf (`casino` category: Blackjack, Poker).
- Game catalog (TASK-056): `game_categories` + `games.game_category_id`, `category` on each game in `/games`; admin Games → Categories. Web: `GameGrid` → `features/catalog/components/GameLobby`
  (shelves come from the games; `_other` is reserved for uncategorised; on home/dashboard a banner opens `CategoryPopup` —
  `?category=<slug>|_all`, pushed so Back closes it, `Modal fullScreenOnPhone` — while /games keeps filter pills plus
  `?players=two|many`, `?sort=name|playing`, `?category=_favorites`, `?q=` from the header search; pure `lobbyItems.arrange`),
  favourites (`features/favorites`, ♥ `FavoriteButton` beside — never inside — the card link; `GamePoster morph={false}`
  wherever a game's poster may appear twice on a page), header search `features/search/SiteSearch` (combobox; focus a
  field in a Modal from an effect, not `autoFocus` — the Modal focuses its panel unless focus is already inside), `HomeArt` posters, `HomeBackdrop` (the fixed night-room picture on `/` and `/dashboard`, `PublicLayout` `isHome`,
  `.home-scope-night`). `GameArt` still serves game pages and the side nav.
- Game search: every name match goes through `features/search/gameSearch` (`search`, `matchTerms`, `termsOf`); a new
  game's other names (Latin spellings of its hy/ru name, English names) go in `GAME_ALIASES` under its slug — never
  a second game entry.
- Ranks (named tiers, never "VIP", earned by playing only): `features/levels/components/RankEmblem` (shield per rank: laurels from Silver, crown from Gold, stars for Amethyst), `RankLadder` lights your rank + progress bar to the next; profiles show the emblem.

## Tables
- Gameplay UI: `features/play` (api, `useRoom` — merges updates by version and refetches on gaps,
  PlayPanel, MatchmakingStatus); `RoomPage` renders the board from `games/registry.ts`
  (`boards[slug]`, lazy). A board only renders `state.view` and calls `onAction` with one of
  `state.legal_actions` — never rules in the UI. Boards live in `games/<slug>/<Game>Board.tsx` (default
  export) with i18n keys under `<slug>.*`; Nardi's board (pick a source, then one of its legal targets;
  board turned for seat 1) is the reference. Shared card UI: `games/cards` (`PlayingCard`, `useCardLabel`); faces are one SVG (`CardFace`: large corner index, pip layouts, court portraits from `cards/courts/*.svg` — Dmitry Fomin's CC0 English pattern, see its README); `xs`/`sm` use the compact face (big rank + suit); boxes stay 1 : 1.43, and hands size cards with `--card-w` + `size="fluid"`.
  Boards also receive `players` (names by seat). `ActiveGamesBar` (in PublicLayout) lists the games
  you're in with a return link and a close (leave) button; `usePresence` on RoomPage reports presence. Range actions (poker raise {min,max}) are sent as
  {type, amount}.
- Game traits (`games/registry.ts` `traitsOf(slug)`: `seatsOnBoard`, `material`, `capture`, `roundWon`
  (poker hand won → `handWin` sound), `nextRound` (header caption while nobody acts in a pause), `mars` (a winner's score of 2 is a double win — Nardi only; other games score points)) let the room
  page and sounds avoid slug checks. Durak/Poker (`seatsOnBoard`) hide `PlayerList` while active.
- AI is marked (ADR 0022, supersedes ADR 0021's "never marked"): `shared/ui/AiTag` in player lists and the matchmaking
  table (`table[].is_bot`), and RoomPage's `players` map gives every board "Name · AI" (`play.aiName`). AI never counts
  in people statistics (playing now, Big Wins, leaderboards, achievements).
- Phones held sideways (`SHORT_LANDSCAPE` = max-height 520 px, landscape; `features/play/FitStage`): RoomPage moves the
  group and the turn into `TableBar compact` and drops its row; a board laid out for desktop height draws at a design
  size (Blot 800×500) inside `FitStage` and is scaled to fit — sizes inside must not use `vw` there. Grid/flex children
  holding scrollers need `min-w-0` (and `<fieldset>` has min-content width by default) or the page scrolls sideways.
- Table banners (`features/play/banners`): `showBanner({kind, title, detail})` from anywhere at a table; `TableBanners`
  (RoomPage) shows one at a time over the table bar, `allIn`/`winner` jump the queue, minor ones drop when two wait;
  `useSeatBanners` gives joined/left for every game. Fire banners from effects, never during render. Boards detect
  moments by comparing the previous view in state during render (poker `moments`, Nardi `step`).
  Piece motion: `games/motion/useSlidePiece(rootRef, last, positionKey)` with `data-cell` squares and one `data-piece`
  per cell (chess, checkers, Nardi via `pointMove`). PokerBoard tests: the dealing test leaves an `animate` stub —
  later tests `Reflect.deleteProperty(HTMLElement.prototype, 'animate')`.
- At a table (`/rooms/*`) `PublicLayout` drops its header; `RoomPage` renders `TableBar` (back, game + mode, `GroupBadge`
  from md, turn status from 768 px, `FishkaBalance`). Two-player boards get facing seat plates (`PlayerList`: you left,
  "vs" medal, turn ring). `GameOverPanel` floats over the board from 1024 px, is a `Modal` sheet below, and folds into a
  fixed strip (`room.showTable` / `room.showResult`); it sits after the board in the relative table box.
- After a game `GameOverPanel` (RoomPage) offers Play again with the same mode/seats/bot level
  (`room.mode.id`, `participants[].bot_difficulty`). Turn captions come from `waitingCaption`
  (`features/play/turnCaption.ts`). Invite links: `/join/:code` (`JoinPage`); `withNext` keeps the
  destination through login/register/verify. Translated server data refetches on language change
  (`useRefreshOnLanguageChange` + `translatedQuery`).
- Per-turn timers on seat plates: `features/play/components/TurnTimer` (PlayerList `turnTimer` from RoomPage: useCountdown +
  state `turn_seconds`); the caption's text countdown shows only where there are no plates.
- AI look (item 14): `Avatar ai` = `.ai-ring` + an "AI" chip (not on `sm`); boards that draw their own seats put
  `shared/ui/AiSeatMark` by AI seats from `BoardProps.faces` (names already carry "· AI", ADR 0022).
- AI faces: illustrated portraits `public/ai/000–199.svg` (Avataaars, generated by `tools/ai-portraits/generate.mjs`);
  `shared/lib/aiPortraits` picks by name; `tableFaces` (RoomPage → boards `faces`, PlayerList, WaitingTable, popup
  `face`) keeps AIs at one table distinct. An uploaded bot `avatar_url` still wins where `Avatar` gets one.
- Card motion: `games/cards/motion.ts` (`dealCard` from a deck element, staggered with a `deal` UI sound;
  `flipCard`; `settleCards` on first paint). Poker marks `data-poker-deck`, `data-poker-hole="seat-i"`,
  `data-poker-board`, `data-poker-shown` and deals in a `useLayoutEffect` on hand/board changes.
- Reactions (reworked 2026-11-16): no chat bar. A tap on any `seatTrigger`/`SeatTap` avatar or plate opens
  `ReactionPicker` with `target` (Profile button → PlayerProfilePopup); when reactions are off (`canReact` in
  `features/reactions/open.ts`) the tap opens the card. Emoji → flies to the recipient; quick message → bubble over
  the sender; emoji to yourself (to_seat null) → covers your avatar for 2 s. `ReactionLog` is the sr-only log.

## Wallet, sounds, motion
- The header balance is `balance + at_table` (`at_table` includes a buy-in at a chip table that hasn't started); on `wallet.updated` the client refetches the summary (never
  patches `balance` alone — buy-ins and cash-outs move Fishkas between the two).
- Wallet UI: `features/wallet` (`useWallet` query `['me','wallet']`, `useWalletSync` for `wallet.updated`,
  `FishkaBalance` header pill, `OutOfFishkasDialog` opened by the QueryClient's MutationCache on any
  422 `insufficient_fishkas`, `/wallet` page). `ApiError.code` carries server error codes. Tests render
  with the app's `createQueryClient`.
- Sounds: `shared/lib/sounds.ts` synthesizes them (game sounds + casino UI sounds: deal, chips, click, fanfare, unlock — `playUiSound` follows the player's on/off via `features/sound/useSoundSetting`; `SoundToggle` in the header and TableBar) with Web Audio (no files); `useGameSounds` picks
  at most one per new state version via the pure `soundFor` (result > your turn when hidden or > 2
  seats > capture > move) plus a low-time warning at 10 s; honours `preferences.sound`. The room tab
  title shows "● Your turn · {game}".
- Casino sounds (item 8): `shared/lib/sounds.ts` also has `welcome`, `gameStart`, `reward`, `levelUp` and the ambience
  (`setAmbience`), run by `features/sound/useCasinoAmbience` outside tables; the wallet clink is skipped for 1.5 s after a reward sound.
- Motion (A6): `useCountUp` (balance roll), `WinBurst` behind the win trophy, `.hover-shine` (in @layer components so
  utilities like `absolute` still win), page rise-in on `::view-transition-new(root)`. All off under reduced motion.

## Gotchas
- `useCurrentUser().data` is `undefined` while unknown (loading, or a 429 being retried) and `null` for a
  guest: only `null` may show "Log in"/"Join". Presence has its own `presence` limiter (a missed report
  loses the game).
- Hover on cards: grow (`scale`), never lift (`-translate-y`): a lifted card slides out from under the pointer at its
  bottom edge and shakes; anything that floats moves an inner layer while the hovered box stays still. Tailwind 4
  `scale-*` is the `scale` property: list `scale` in `transition-[…]`. The logo always links to `/`.
  Mobile QA scripts (scratchpad pattern): one session, load a route once, resize through the widths (spares the
  `account` limiter); scan for elements past the viewport outside scroll containers and tap targets under 24 px.
- Buttons that wait on the server use `Button`'s `loading` prop (spinner + disabled + `aria-busy`, label kept), not
  `disabled={x.isPending}`; board moves don't (no spinner flicker per move). Hover lifts/scales are `motion-safe:` only.
  Watch prettier's class sorter: it trims spaces inside class strings, so never build classes as `${a ? 'x ' : ''}${b}`.
- Skeletons for queries that are `enabled: !!user` use `isLoading`, not `isPending` (a disabled query stays pending
  forever, so a guest would see a skeleton that never goes).
- `Button` accepts `ref` (React 19 prop). Refs passed into custom hooks must be named `…Ref` or the
  React Compiler lint rejects writes to them.
- Realtime: `VITE_REVERB_HOST` empty = the page's host (LAN-safe). `useRealtimeConnected()` reports the real
  socket state; rooms and the wallet poll whenever it's false. The test fake counts as connected.
- Dates: `shared/lib/dates.ts` (`formatDate`, `formatAgo`) — Chrome has no Armenian Intl data and silently answers in
  English, so hy uses CLDR patterns there; never call `toLocaleDateString` directly. Language names come from a fixed
  list (`languageName`: English / Русский / Հայերեն).
- A `/me` 429 that outlives its retries (Retry-After honoured, ≤ 5) shows `AccountUnavailable` (alert + Try again);
  routes with `handle.requiresAccount` show it in the page instead. Header sections, SectionBar and MoreMenu share `useSections`.
- Pages opened over plain HTTP on the LAN have no `crypto.randomUUID`: use `randomId()`
  (`shared/lib/uuid.ts`).
- Online counter (A3): signed-in pages join presence channel `online` (`useOnlinePresence` in PublicLayout); `GET
  /stats/online` = `Platform/Presence/OnlinePlayers` (Reverb `user_count`, cached 10 s, null when Reverb can't be asked —
  never `last_active_at`). `OnlineCounter` in the header hides on null. Test fake: `join/leave`, `joined('online')`.
  The app's `emerald-*` tokens are dark greens: use explicit hex for bright green.
