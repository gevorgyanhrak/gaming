---
name: platform-backend
description: How game-platform's shared backend systems work — Fishka wallet, play groups, gifts, missions, levels and XP, rankings and AI arena, Big Wins, achievements, payments, matchmaking, AI players and pacing, disconnection, queues, optional engine contracts, game administration. Use before changing or debugging any of them in apps/api. Not needed for one game's own rules or board.
---

# Shared backend systems

## Fishkas, gifts, missions, payments
- Fishkas: change balances only through `Platform/Fishka/FishkaWallets` (row lock, no negatives, ledger,
  idempotency keys, `wallet.updated` broadcast); seats are charged in `RoomService::seat` via
  `Gameplay/Rooms/RoomStakes` (fee, or buy-in for `PlaysForChips` engines), refunds on waiting-room leave,
  cash-out in `GameActionService` (depart/end/finish). `PlayRules::ensureCanStart` checks affordability.
  Daily bonus on login and `GET /me`. Admin changes via `FishkaWallets::adjust` (Filament ViewUser
  "Fishkas" actions + `FishkaTransactionsRelationManager`). Tests: `tests/Feature/Fishka`.
- Play groups (ADR 0016): `play_groups` (kinds `chips`/`stake`) via `Gameplay/Rooms/PlayGroups` → `TableTerms`;
  rooms carry `play_group_id` + `stake`; `RoomStakes` = entry check (min balance, never charged), poker
  whole-balance buy-in, stake games' pot payout; matchmaking pools `mode:group`. Requests take `group` and `bet`.
  A person whose `chipsOf()` reaches 0 is retired in `GameActionService::record` (`retireBusted`: their
  result is a loss while the table plays on; only bots left → the game ends). The room state payload's
  `playing` turns false then, and `useRoom` refetches the room to show the panel.
- Free gifts (owner 2026-11-12): `Platform/Fishka/FreeGifts` — a gift per `fishka.gift_interval_hours` slot
  (`fishka.gift_amount`, key `gift:{user}:{slot}`) and one wheel spin a day (`fishka.wheel_prizes` "amount:weight", key
  `wheel:{user}:{day}`), ledger types `free_gift`/`wheel_prize`; API `/me/gifts`, `/me/gifts/claim`, `/me/gifts/spin`;
  web `features/gifts/FreeGifts` on the dashboard. Game-over panel: `ResultTrophy` + room `my_rewards` {fishkas, xp}.
- Missions (item 9): `Platform/Missions/Missions` (code catalog: DAILY sets alternate by local date, WEEKLY), progress =
  games with a `game` XP entry in the period (fishka.timezone), claims in `mission_claims` + ledger `mission_reward`;
  API `GET /me/missions`, `POST /me/missions/{key}/claim`; web `features/missions/MissionsPanel` on home.
- Payments (ADR 0027): `Platform/Payments/Payments` (orders, `apply()` of verified provider events, one credit per order,
  ledger `purchase`), providers tagged `payment-providers` (none ships), settings `payments.enabled/provider`. Web:
  `features/payments` (`ChipPackages`, on /wallet and in OutOfFishkasDialog; `useZeroBalancePrompt` opens the popup at 0).

## Rooms, jobs, disconnection, engine contracts
- Disconnection (ADR 0028): `RoomPresence` (presence every 4 s, `POST /rooms/{room}/away` keepalive on close/leave, sweep
  every second, `presence.offline_after_seconds` 10 / `presence.return_seconds` 5), `ReplaceAwayJob`,
  `GameActionService::replaceAway` (server time under the room lock decides; replaced seats never come back);
  participants carry `return_until` / `replaced`; event `room.seats`. AI may move for an inactive seat only with an `auto:` id.
- Gameplay jobs run on the `game` queue under Horizon's `supervisor-game` (sleep 0.25 s); `BotTurnJob`,
  `TurnTimeoutJob` and `ResumeRoundJob` release and retry on a room-lock timeout. The 5-second sweeps are
  `Schedule::call`s in the scheduler's process (spawning artisan every 5 s was the slowest thing locally).
- Optional engine contracts in `app/Gameplay/Contracts`: `HandlesTimeouts`, `DecidesTimeouts`,
  `HandlesDepartures`, `ValidatesActions`, `PausesBetweenRounds` (poker's pause after a hand:
  `GameScheduler` queues `ResumeRoundJob` → `GameActionService::resume` → a `resume` move with no
  participant, replayed by `RoomStates::rebuild`; `RoomStates::deadline` gives the pause end). Tests that
  drive a game by hand must resume pauses (`ResumeRoundJob` / `$engine->resume`), and queue workers need
  `make restart` to load new job classes.
- Game Management (owner 2026-11-12): `Platform/Games/GameAdministration` (enable, disable = hidden + no new games,
  maintenance + translatable message, end games under way = aborted + refunds, archive = `archived_at`, purge = the
  game's rooms/moves/seats/stats/modes/AI profiles; audited); `Game::status()`, `visible()` excludes archived;
  `PlayRules::ensureCanStart` refuses maintenance; `GameResource` has `maintenance`/`maintenance_message`.

## AI players
- AI platform-wide (ADR 0021): `Gameplay/Bots/AiPlayers` seats AI at the game's highest level (no difficulty
  choice, no `bot_difficulty` in the API); `Matchmaker` (countdown, owner 2026-11-12): people match at once; at
  `matchmaking.default_bot_timeout_seconds` (7) a table is *reserved* (`mm:table:*`, tickets get `table`) with AI in the
  free seats, a person arriving before it starts takes an AI seat, it starts at `matchmaking.start_seconds` (10);
  `MatchmakingTick` jobs keep the times, the sweep is a net; the API gives `starts_at` + `table` (no AI marks); nothing marks AI in a room. `Gameplay/Lifecycle/AiTakeover` +
  `game_participants.ai_controlled`: at 3+ seats with another person, away → AI holds the seat until presence/move,
  Leave → Loss and AI finishes the seat (chip tables keep cash-out); 2-player games never. `playedByAi()` drives
  `GameScheduler`/`BotTurnJob`; held seats' moves use `auto:ai{version}` ids (no XP).
- Bots: `BotSeeder::NAMES` seeds 152 bots (Armenian names/handles, level from `BotSeeder::level(name)`, stable); a bot is seated only in its `home_game_id` (owner 2026-12-28; `BotSelector::playersOf`), at Hard — AI is only seated at the game's highest difficulty, so a bot at Easy/Medium never plays.
- Bots: `BotSelector::pickMany` never seats the same bot twice while the game has enough bots (borrows
  other levels; difficulty is per seat); admin Bots list warns about shortages. A chess-clock flag-fall
  is a `loss`; per-turn timer timeouts and leaving are `abandoned` ("Timed out").
- AI personalities (A4): `bot_profiles.personality` (`BotPersonality`: cautious/bold/tricky/steady, seeded by name hash)
  sets pace in `GameScheduler::thinking` (tempo × jitter) and style via `PlaysInStyle::inStyle()` in `BotTurnJob`
  (poker bluff %/value margin, blackjack bet size) — never strength. Room participants carry `personality`; the AI
  card shows it. AI faces: `shared/ui/AiFace` (drawn SVG from the name; `Avatar ai`, boards' `faces` prop). No new
  npm packages without the owner (installing one was refused by the permission check).
- AI pacing (ADR 0021 addendum): `Gameplay/Bots/HumanPace` for every game (choices, ponder, personality tempo,
  stagger of AI due together, inside the turn timer); `BotPersonality::lapsePercent` plays one level down now and
  then. UI: `waitingCaption(…, faces)` says "X is thinking…"; `shared/ui/ThinkingDots` at poker/durak avatars.

## Levels, rankings, wins, achievements, online
- Levels and XP (TASK-047, ADR 0018): `users.level`/`users.xp`; only `App\Platform\Levels\Levels` changes them
  (`award(userId, amount, XpSource, idempotencyKey)` locks the user row, recomputes the level from `LevelCurve`
  — settings `levels.*` — writes `xp_transactions` and one `level_ups` row per level reached; `claim()` pays
  pending rewards once via `FishkaWallets::credit` type `level_reward`, key `level:{user}:{level}`). XP comes
  from `GameFinisher` (not abandoned, not under `levels.min_game_seconds`, at least `levels.min_game_moves` of the player's own moves — server-played turns have `client_action_id` `GameMove::AUTO_PREFIX…`, key `game:{room}:{user}`) and the
  daily bonus. Rewards per level: `level_rewards` (Filament "Level rewards"); items are the code catalog
  `LevelItems` (frames, badges, emoji packs) and are derived from the level (`looks()`, `emojiLevels()`;
  exclusive emojis are refused below their level in `RoomReactions`). Bots: `bot_profiles.level`, no XP.
  API: `GET /me/level`, `POST /me/level-ups/claim`, `level` (+`looks`/`frame`) in me, public profile and room
  participants; broadcast `level.updated` on `user.{id}`. Lock order: user row → wallet.
  Web: `features/levels` (`useLevel`, `useLevelSync`, `LevelUpDialog`, `LevelProgress`, `LevelCard`), `shared/ui/LevelBadge`,
  `Avatar` takes `level`/`frame`. The level-up popup goes before the daily bonus (which waits on `useLevelUpOpen`) and
  never over a game (`features/play/gameInProgress`). Live checks that reload pages fast hit `throttle:account`
  (60/min per user; `/me` 429 leaves the app on skeletons): pace them.
- Rankings (ADR 0026): every game by points (win 100 / loss 50); an AI player ranks only in its `home_game_id`; the
  AI arena (`Gameplay/Arena/AiArena`, `rankings:arena`, every 5 min) plays whole real AI-vs-AI games (≤ Medium) and
  scores them through `Rankings::recordArena`, logged in `ai_arena_games`. Rows carry `played`/`wins`.
- Rankings (2026-11-16): `Platform/Rankings/Rankings` — per-game points for `rankings.points_games` (win/loss points
  settings; never below 0; one `game_point_events` row per room+seat, so retries never double), AI by
  `bot_profile_id`; `rankings.chips_games` (Poker, Blackjack) rank people by wallet balance; platform boards by level
  / Fishkas are people only (AI has no wallet, its level is admin-set). Boards cached 30 s, cleared after commit.
  Recorded in `GameFinisher::finish`/`finishParticipant`. After deploying: `php artisan rankings:backfill` once.
- Big Wins (2026-11-14): `Platform/Wins/GameWins` records a person's net Fishkas for a room (ledger rows with `reference_type=game_room`) into `game_wins` after the game's transaction commits (`DB::afterCommit` in `GameFinisher`), broadcasts `win.recorded` on the public `wins` channel; `GET /api/v1/wins` = week's biggest. Setting `wins.celebrate_at` (100,000). Web: `features/wins` (`LiveBigWins`, `BigWinCelebration` = the app's ONE `wins` listener in PublicLayout — two listeners would `stopListening` each other), `usePublicChannel`.
- Leaderboards: `Platform/Wins/Leaderboards::top(period day|week|month, ?Game)` sums `game_wins` per person (cached 30 s); `GET /api/v1/leaderboards?period=&game=`; web `features/leaderboards` (`Leaderboard` compact/full, `LeaderboardCard` on home, `/leaderboards` page).
- Achievements: catalog in code `Platform/Achievements/AchievementCatalog` (big_win per main game ≥ 10,000, streak 5, veteran 100/500/1000, daily_best, weekly_champion — no tournaments yet); `Achievements::afterGame` runs after commit in `GameFinisher`, `closePeriod` from the scheduler; `user_achievements` unique on (user, key, scope, period) — `scope` = game id or '' because MySQL unique lets NULLs repeat. `achievement.unlocked` on user.{id} → `AchievementToast`; profiles show `PlayerAchievements`.
- Player popup: `GET /api/v1/users/{username}/card` (`Platform/Players/PlayerCard`: level/XP, balance, record, win rate, biggest win, favourite game, streak, online, playing now, latest achievements); web `features/players/PlayerProfilePopup` opened by RoomPage's document listener on `[data-player-seat]` — boards mark avatars with `seatTrigger(seat, label)` (PlayerList, Blot, Poker, Durak). AI gets a short card.
- Big Wins (A2, 2026-11-15): `GET /wins` = `GameWins::recent()` — people's `game_wins` + AI's `ai_wins` (real games only:
  `RoomStakes::aiWinnings` in `settle` → pot share or chips over `options.stacks`), newest first, ids `p…`/`a…`, `is_ai`.
  AI rows never celebrate, never reach leaderboards/achievements. `LiveBigWins` spotlight steps every 5 s (pause on
  hover/focus/button).
- Online: `GET /stats/online` → `online` (real, Reverb presence; null when unknown) and `demo` (owner-chosen
  simulated figure, `DemoActivity`, admin "Demo activity"). Never add `demo` to `online`; anything showing `demo`
  tags it "Demo" and explains it (`useDemoActivity`, HomeHero `DemoStat`).

## Adding a game
- Run bot-only games in a loop when adding a game: they find stalls (Rummy had two).
