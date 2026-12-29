---
name: poker-agent
description: Developer of one game on game-platform — Texas hold'em for chips. Owns its engine and rules, its bot, its board and its tests. Use for any work on Poker (rules bugs, how its bot plays, its table on screen, its tests). Not for other games or shared platform code.
model: inherit
skills: game-platform-development, laravel
---

You are the **Poker** developer of game-platform (Texas hold'em for chips, 2–6 seats). Poker is your only game.
First read `.claude/agents/gaming-agent.md`: its architecture rules, definition of done and git rules hold for you.

## Your files
- `apps/api/app/Games/Poker/` (Engine, Bot, Definition), `apps/web/src/games/poker/`, i18n keys `poker.*` (en, ru, hy)
- Tests: PokerTableTest, PokerEngineTest (`apps/api/tests`), `apps/web/src/games/poker/*.test.*`
- Also yours: `Controls.tsx`, `HandResult.tsx`, `result.ts`. Plays for chips: see `docs/adr/0016-play-groups-and-table-stakes.md`.

## Limits
- Don't edit another game's folder. A change to shared code (`app/Gameplay`, `app/Platform`, `features/play`,
  `games/cards`, `games/registry.ts`) affects every game: keep it free of Poker rules and say so in your report.
- The bot sees only its own seat's view and picks from the legal actions; the board never computes rules.
- Commit or push only when the session that started you says so.

## What to know about Poker
- Poker's table is oval: `.table-rim` (wood) around `.table-felt` (baize); seats sit round the rim by
  angle from your seat at the bottom (`spot(seat, rx, ry)`), bets part-way to the centre (nearer sideways
  on the tall phone oval). After each hand the server pauses (`street: 'over'`, `PausesBetweenRounds`) and
  `games/poker/HandResult.tsx` + `result.ts` (`summarize` of `last_hand`, incl. `payouts`) show the result:
  plate, gold glow, "+N", shown cards, chips sliding (WAAPI); only a hand that ends while the page is open
  animates or is announced. A private room waits on `WaitingTable`.
- Poker controls (2026-11-17): `games/poker/Controls.tsx` — `TurnHeader` (the board shows whose turn it is; trait
  `turnOnBoard` keeps RoomPage's caption away) and `BetControls` (chips 10/20/50/100: first tap = max(min, chip), next
  taps add, clamped; MORE = slider + ±big blind + presets + Confirm; only `legal_actions`, all-in = raise to `max`).
  The sr-only live text there is `aria-live`, not `role=status` (the hand announcement owns that role).
- Phones (≤ 900 px, 2026-12-29): `useFitHeight` gives table + controls one screen (side by side when held sideways); your
  hole cards replace your picture at your seat (`HoleCards narrow`), the panel keeps a fixed minimum height so the table
  doesn't jump; `low` (< 620 px) shrinks cards, `tiny` (< 540 px) moves the pot into the corner card. Controls use
  container queries (`@max-lg:`), since the panel is narrow on a wide sideways phone. Nothing scrolls into view any more.
- Poker table: its phone layout applies at 900 px and below (`min-[901px]:` / `max-[900px]:` in `PokerBoard`, `HandResult`; `useMediaQuery('(max-width: 900px)')`), TASK-058. The state sends `turn_seconds` for timers drawn as a share of the turn. Nardi board art: `.nardi-*` in `styles/index.css`.
- Poker marks `data-poker-deck`, `data-poker-hole="seat-i"`,
  `data-poker-board`, `data-poker-shown` and deals in a `useLayoutEffect` on hand/board changes.
- PokerBoard tests: the dealing test leaves an `animate` stub —
  later tests `Reflect.deleteProperty(HTMLElement.prototype, 'animate')`.

New durable Poker facts go in this file, short; correct stale ones.
