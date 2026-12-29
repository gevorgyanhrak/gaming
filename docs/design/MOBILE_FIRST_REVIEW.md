# Mobile-first UI/UX review — 2026-12-29

Owner: "check the whole site as a senior UI/UX designer, the mobile view above all; redesign whatever needs it; the
main game must be Blot, then Poker, then Durak." Checked at 390×844 and 360×640 (tables also 320×568 and 844×390),
then 820 and 1440.

## Product order
Blot → Poker → Durak everywhere: the catalogue's order (`games.sort_order`, migration `2026_12_29_100000`, seeder), the
home showcase (`MAIN_GAMES`: Blot is the one large card with the one gold button), the hero, and the raised middle
button of the phone tab bar. An order an administrator chose stays.

## What was wrong on phones, and what replaced it
| Page | Finding | Now |
|---|---|---|
| Home | 12,555 px long, Blot third, a gold button on every card, everything stacked in full-width grids | ~4,400 px: main games, promos, missions (folded), then shelves that scroll sideways |
| Header | Seven controls in 390 px | Menu, logo, search, balance, avatar; online count and sound live in the menu |
| Tables | Group row, two-line turn pill and the site footer took ~200 px | One slim bar; no footer in a room |
| Blot | The bidding panel covered players; the hand was clipped at 360×640 | Panel docked above the hand, hand always whole, table fills the screen |
| Poker | On your turn the board and pot scrolled off the screen | Table and controls share one screen; your cards lie at your seat |
| Durak | Bout cards over the trump and your status on low screens; small cards on tall ones | Piles beside the bout on low screens, cards ~20–30 % bigger on tall ones, one status line with the clock |
| Game page | PLAY below the fold in Poker and Durak | Name and record on the picture; PLAY above the tab bar; other ways to play are one-row cards |
| Wallet, profile, leaders | Long explanations and tall stat boxes first; five lines of filter pills | Rules folded, stats side by side, pills and packages scroll sideways |

## Rules to keep
- At a table everything needed for the decision (table, own cards, actions) fits one phone screen; `useFitHeight`.
- One gold button per view on phones. Lists longer than a screen are shelves or show five and "See all".
- The controls' area keeps its height between turns, so the table never jumps.

## Known, not done
- 320×568 with six poker players: seats touch the board cards at the edges.
- Domino and Rummy: the AI face covers the end of "· AI" in the narrow name plates (older than this review).
