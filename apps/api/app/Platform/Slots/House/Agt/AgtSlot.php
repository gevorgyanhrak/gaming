<?php

namespace App\Platform\Slots\House\Agt;

use App\Platform\Slots\House\CreditedHouseSlot;
use App\Platform\Slots\House\HasClientLayout;
use Closure;
use RuntimeException;

/**
 * An AGT-style line slot (owner, 2026-11-24): the maths of one game from Slotopol (MIT, github.com/slotopol/server),
 * read from data/<slug>.json (converted by apps/web/play/tools/slotopol_agt.py: symbols, pay tables, lines, reel
 * strips at one RTP) and dealt by our server like every house slot. Rules, as Slotopol's scanners:
 *
 * - lines pay left to right per line bet (here: pay ÷ lines, in total bets);
 * - wild `none`; `substitute` — it stands in for the line's symbol and pays its own leading run if that pays more;
 *   `expanding` — a wild anywhere on reels 2–4 makes that whole reel wild for every line (it pays nothing itself);
 *   `line_wild` — the first reel's symbol sets the line and a wild on the line counts as it (never pays itself);
 * - the scatter pays anywhere, by its count, times the total bet; a second scatter (`scatter2`) pays only when the first doesn't;
 * - mini reels (`mini`): three reels of that many multipliers spin beside the game; three alike multiply the whole win.
 *
 * Rounds: {grid: symbol names [reel][row], lineWins, scatterWin, expanded: reels, mini: multipliers, totalWin} (amounts in total bets).
 */
final class AgtSlot implements CreditedHouseSlot, HasClientLayout
{
    /** @var array{slug: string, title: string, cols: int, rows: int, lines: list<list<int>>, symbols: list<string>, line_pay: list<list<int|float>>, scatter: int|null, scatter_pay: list<float>, wild: int|null, wild_mode: string, fill?: array{from: string, symbols: list<int>}|null, scatter2?: int, scatter2_pay?: list<float>, mini?: list<int>, rtp: float, reels: list<list<int>>} */
    private readonly array $game;

    /**
     * @param  array<string, mixed>|null  $data  the game's data (default: data/<slug>.json)
     */
    public function __construct(string $slug, ?array $data = null)
    {
        if ($data === null) {
            $path = __DIR__."/data/{$slug}.json";
            $data = is_file($path) ? json_decode((string) file_get_contents($path), true) : null;
        }
        if (! is_array($data)) {
            throw new RuntimeException("No AGT slot data for [{$slug}].");
        }
        /** @var array{slug: string, title: string, cols: int, rows: int, lines: list<list<int>>, symbols: list<string>, line_pay: list<list<int|float>>, scatter: int|null, scatter_pay: list<float>, wild: int|null, wild_mode: string, fill?: array{from: string, symbols: list<int>}|null, scatter2?: int, scatter2_pay?: list<float>, mini?: list<int>, rtp: float, reels: list<list<int>>} $data */
        $this->game = $data;
    }

    public function id(): string
    {
        return $this->game['slug'];
    }

    public function credit(): string
    {
        return 'Game maths: Slotopol (open source, MIT). Symbols and screen by this platform; every round is dealt on our server.';
    }

    /**
     * @return array{slug: string, title: string, cols: int, rows: int, lines: list<list<int>>, symbols: list<string>, line_pay: list<list<int|float>>, scatter: int|null, scatter_pay: list<float>, wild: int|null, wild_mode: string, fill?: array{from: string, symbols: list<int>}|null, scatter2?: int, scatter2_pay?: list<float>, mini?: list<int>, rtp: float, reels: list<list<int>>}
     */
    public function data(): array
    {
        return $this->game;
    }

    /**
     * What the shared client (play/agt) draws from: the grid, lines, symbols and pay tables (no reel strips).
     *
     * @return array<string, mixed>
     */
    public function layout(): array
    {
        $g = $this->game;

        return [
            'title' => $g['title'],
            'cols' => $g['cols'],
            'rows' => $g['rows'],
            'lines' => $g['lines'],
            'symbols' => $g['symbols'],
            'line_pay' => $g['line_pay'],
            'scatter' => $g['scatter'] === null ? null : $g['symbols'][$g['scatter']],
            'scatter_pay' => $g['scatter_pay'],
            'scatter2' => isset($g['scatter2']) ? $g['symbols'][$g['scatter2']] : null,
            'scatter2_pay' => $g['scatter2_pay'] ?? [],
            'mini' => $g['mini'] ?? null,
            'wild' => $g['wild'] === null ? null : $g['symbols'][$g['wild']],
            'wild_mode' => $g['wild_mode'],
            'fill' => ($g['fill'] ?? null) === null ? null : [
                'from' => $g['fill']['from'],
                'symbols' => array_map(fn (int $s) => $g['symbols'][$s], $g['fill']['symbols']),
            ],
        ];
    }

    /** Every line at the top pay plus the top scatter pay, in total bets (an upper bound). */
    public function maxWin(): int
    {
        $line = max(array_map(fn (array $pays) => $pays === [] ? 0 : max($pays), $this->game['line_pay']));
        $scatter = max([0, ...$this->game['scatter_pay'], ...($this->game['scatter2_pay'] ?? [])]);
        $mini = max($this->game['mini'] ?? [1]);

        $fill = ($this->game['fill'] ?? null) === null ? 1 : ($this->game['fill']['from'] === 'left' ? 5 : 4);

        return (int) ceil(($line * $fill + $scatter) * $mini);
    }

    public function play(Closure $random): array
    {
        $grid = [];
        foreach ($this->game['reels'] as $reel => $strip) {
            $stop = $random(count($strip));
            for ($row = 0; $row < $this->game['rows']; $row++) {
                $grid[$reel][$row] = $strip[($stop + $row) % count($strip)];
            }
        }
        $mini = [];
        if (isset($this->game['mini'])) {
            for ($i = 0; $i < 3; $i++) {
                $mini[] = $this->game['mini'][$random(count($this->game['mini']))];
            }
        }
        $round = $this->evaluate($grid, $mini);

        return ['round' => $round, 'total_win' => $round['totalWin']];
    }

    /**
     * The screen's wins.
     *
     * @param  array<int, array<int, int>>  $grid  symbol ids [reel][row]
     * @param  list<int>  $mini  what the three mini reels show
     * @return array{grid: list<list<string>>, lineWins: list<array<string, mixed>>, scatterWin: array<string, mixed>|null, expanded: list<int>, multiplier: int, mini: list<int>, totalWin: float}
     */
    public function evaluate(array $grid, array $mini = []): array
    {
        $expanded = $this->expandedReels($grid);
        $times = $this->miniMultiplier($mini);
        $multiplier = $this->fillMultiplier($grid) * $times;
        $lineWins = [];
        $lines = count($this->game['lines']);
        foreach ($this->game['lines'] as $index => $rows) {
            $symbols = [];
            foreach ($rows as $reel => $row) {
                $symbols[] = $grid[$reel][$row];
            }
            $win = $this->line($symbols, $expanded);
            if ($win !== null) {
                $positions = [];
                for ($reel = 0; $reel < $win['count']; $reel++) {
                    $positions[] = [$reel, $rows[$reel]];
                }
                $lineWins[] = [
                    'line' => $index,
                    'symbol' => $this->game['symbols'][$win['symbol']],
                    'count' => $win['count'],
                    'amount' => $win['pay'] * $multiplier / $lines,
                    'positions' => $positions,
                ];
            }
        }

        $scatterWin = $this->scatterWin($grid, $this->game['scatter'], $this->game['scatter_pay'], $times)
            ?? $this->scatterWin($grid, $this->game['scatter2'] ?? null, $this->game['scatter2_pay'] ?? [], $times);

        return [
            'grid' => array_map(fn (array $column) => array_map(fn (int $s) => $this->game['symbols'][$s], array_values($column)), array_values($grid)),
            'lineWins' => $lineWins,
            'scatterWin' => $scatterWin,
            'expanded' => $expanded,
            'multiplier' => $multiplier,
            'mini' => $mini,
            'totalWin' => (float) (array_sum(array_column($lineWins, 'amount')) + ($scatterWin['amount'] ?? 0)),
        ];
    }

    /**
     * @param  array<int, array<int, int>>  $grid
     * @param  list<float>  $pays
     * @return array{symbol: string, count: int, amount: float, positions: list<array{int, int}>}|null
     */
    private function scatterWin(array $grid, ?int $scatter, array $pays, int $times): ?array
    {
        if ($scatter === null) {
            return null;
        }
        $positions = [];
        foreach ($grid as $reel => $column) {
            foreach ($column as $row => $symbol) {
                if ($symbol === $scatter) {
                    $positions[] = [$reel, $row];
                }
            }
        }
        $pay = $this->scatterPay(count($positions), $pays);

        return $pay > 0 ? ['symbol' => $this->game['symbols'][$scatter], 'count' => count($positions), 'amount' => $pay * $times, 'positions' => $positions] : null;
    }

    /**
     * Three alike on the mini reels give their multiplier, anything else ×1.
     *
     * @param  list<int>  $mini
     */
    public function miniMultiplier(array $mini): int
    {
        return count($mini) === 3 && count(array_unique($mini)) === 1 ? $mini[0] : 1;
    }

    /**
     * The fill multiplier (Slotopol's FillMult) on every line win: whole reels of one listed symbol. From the left
     * (Cherry Hot): 3, 4 or 5 full reels from reel 1 give ×3, ×4, ×5. Around the centre (Valentine's Day): the middle
     * reel full, then the full reels next to it on both sides; 3, 4 or 5 in a row give ×2, ×3, ×4. Otherwise ×1.
     *
     * @param  array<int, array<int, int>>  $grid
     */
    public function fillMultiplier(array $grid): int
    {
        $fill = $this->game['fill'] ?? null;
        if ($fill === null) {
            return 1;
        }
        $full = fn (int $reel, int $symbol): bool => array_filter($grid[$reel], fn (int $s) => $s !== $symbol) === [];
        if ($fill['from'] === 'left') {
            $symbol = $grid[0][0];
            if (! in_array($symbol, $fill['symbols'], true)) {
                return 1;
            }
            $count = 0;
            while ($count < $this->game['cols'] && $full($count, $symbol)) {
                $count++;
            }

            return $count >= 3 ? $count : 1;
        }

        $middle = intdiv($this->game['cols'], 2);
        $symbol = $grid[$middle][intdiv($this->game['rows'], 2)];
        if (! in_array($symbol, $fill['symbols'], true) || ! $full($middle, $symbol)) {
            return 1;
        }
        $count = 1;
        for ($reel = $middle - 1; $reel >= 0 && $full($reel, $symbol); $reel--) {
            $count++;
        }
        for ($reel = $middle + 1; $reel < $this->game['cols'] && $full($reel, $symbol); $reel++) {
            $count++;
        }

        return $count >= 3 ? $count - 1 : 1;
    }

    /**
     * Reels a wild makes wild for every line (`expanding` games: reels 2–4).
     *
     * @param  array<int, array<int, int>>  $grid
     * @return list<int>
     */
    public function expandedReels(array $grid): array
    {
        if ($this->game['wild_mode'] !== 'expanding') {
            return [];
        }
        $expanded = [];
        foreach ([1, 2, 3] as $reel) {
            if (isset($grid[$reel]) && in_array($this->game['wild'], $grid[$reel], true)) {
                $expanded[] = $reel;
            }
        }

        return $expanded;
    }

    /**
     * One line, left to right: its paying symbol, run and pay in line bets, or null.
     *
     * @param  list<int>  $symbols
     * @param  list<int>  $expanded
     * @return array{symbol: int, count: int, pay: float}|null
     */
    public function line(array $symbols, array $expanded = []): ?array
    {
        $reels = count($symbols);
        $wild = $this->game['wild'];

        if ($this->game['wild_mode'] === 'substitute') {
            $numw = 0;
            $syml = null;
            $numl = $reels;
            foreach ($symbols as $x => $s) {
                if ($s === $wild) {
                    if ($syml === null) {
                        $numw = $x + 1;
                    }
                } elseif ($syml === null) {
                    $syml = $s;
                } elseif ($s !== $syml) {
                    $numl = $x;
                    break;
                }
            }
            $payw = $numw > 0 ? $this->linePay($wild, $numw) : 0.0;
            $payl = $syml !== null ? $this->linePay($syml, $numl) : 0.0;
            if ($payl > $payw) {
                return ['symbol' => (int) $syml, 'count' => $numl, 'pay' => $payl];
            }

            return $payw > 0 ? ['symbol' => (int) $wild, 'count' => $numw, 'pay' => $payw] : null;
        }

        $syml = $symbols[0];
        $numl = $reels;
        $lineWild = $this->game['wild_mode'] === 'line_wild';
        for ($x = 1; $x < $reels; $x++) {
            if (in_array($x, $expanded, true) || ($lineWild && $symbols[$x] === $wild)) {
                continue;
            }
            if ($symbols[$x] !== $syml) {
                $numl = $x;
                break;
            }
        }
        $pay = $this->linePay($syml, $numl);

        return $pay > 0 ? ['symbol' => $syml, 'count' => $numl, 'pay' => $pay] : null;
    }

    public function linePay(?int $symbol, int $count): float
    {
        if ($symbol === null || $count < 1) {
            return 0.0;
        }

        return (float) ($this->game['line_pay'][$symbol][$count - 1] ?? 0);
    }

    /** @param  list<float>|null  $pays  the scatter's table (default: the first scatter's) */
    public function scatterPay(int $count, ?array $pays = null): float
    {
        $pays ??= $this->game['scatter_pay'];

        return $count < 1 ? 0.0 : (float) ($pays[min($count, count($pays)) - 1] ?? 0);
    }
}
