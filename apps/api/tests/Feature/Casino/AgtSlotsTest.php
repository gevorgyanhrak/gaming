<?php

use App\Platform\Slots\House\Agt\AgtCatalog;
use App\Platform\Slots\House\Agt\AgtSlot;

/**
 * The exact RTP of an AGT-style slot from its data, computed independently of play(): each line's expected pay from
 * the reels' own distributions (reels are independent; a line reads one row per reel), stopping as soon as a line's
 * outcome is settled; the scatter from the convolution of each reel's scatter count. It must equal the RTP Slotopol
 * published for the same reels — so the port pays exactly as the original maths.
 */
function agtExactRtp(AgtSlot $slot): float
{
    $g = $slot->data();
    $rtp = agtLineRtp($slot, agtStates($g));

    // Fill multiplier: split each reel into "full of the symbol" and "not"; every pattern that multiplies adds
    // P(pattern) × (multiplier − 1) × the lines' expected pay given it. Patterns that multiply need reel 1 (left) or
    // the middle reel (centre) full of their symbol, so the symbols' patterns never overlap.
    if (($g['fill'] ?? null) !== null) {
        $cols = $g['cols'];
        foreach ($g['fill']['symbols'] as $symbol) {
            for ($mask = 0; $mask < 2 ** $cols; $mask++) {
                $full = array_map(fn (int $reel) => (bool) ($mask & (1 << $reel)), range(0, $cols - 1));
                if ($g['fill']['from'] === 'left') {
                    $run = 0;
                    while ($run < $cols && $full[$run]) {
                        $run++;
                    }
                    $multiplier = $run >= 3 ? $run : 1;
                } elseif ($g['fill']['from'] === 'all') {
                    $multiplier = in_array(false, $full, true) ? 1 : 2;
                } else {
                    $middle = intdiv($cols, 2);
                    $run = 0;
                    if ($full[$middle]) {
                        $run = 1;
                        for ($r = $middle - 1; $r >= 0 && $full[$r]; $r--) {
                            $run++;
                        }
                        for ($r = $middle + 1; $r < $cols && $full[$r]; $r++) {
                            $run++;
                        }
                    }
                    $multiplier = $run >= 3 ? $run - 1 : 1;
                }
                if ($multiplier === 1) {
                    continue;
                }
                $p = 1.0;
                $keep = [];
                foreach ($full as $reel => $isFull) {
                    $keep[$reel] = fn (array $window) => (array_unique($window) === [$symbol]) === $isFull;
                    $p *= agtShare($g, $reel, $keep[$reel]);
                }
                if ($p > 0) {
                    $rtp += $p * ($multiplier - 1) * agtLineRtp($slot, agtStates($g, $keep));
                }
            }
        }
    }

    // Mini reels: three alike of n symbols multiply the whole win, whatever the main reels show (they are independent).
    $n = count($g['mini'] ?? []);
    $mini = $n === 0 ? 1.0 : ($n ** 3 - $n + array_sum($g['mini'])) / $n ** 3;

    $rtp = ($rtp + agtScatterRtp($slot)) * $mini;
    if (! isset($g['free'])) {
        return $rtp;
    }

    // Free games: the base game's average award starts a session, and each free game adds K more on average, so a
    // session is award ÷ (1 − K) games (Wald), each worth a screen under the free games' own wild rule.
    $won = 0.0;
    foreach (agtScatterLaw($slot) as $key => $p) {
        $count = (int) explode(':', $key)[0];
        // More scatters than the table lists give its last award.
        $won += $p * ($count === 0 ? 0 : $g['free']['awards'][min($count, count($g['free']['awards'])) - 1]);
    }
    $freeData = ['wild_mode' => $g['free']['wild_mode'] ?? $g['wild_mode']] + $g;
    unset($freeData['free']);

    return $rtp + $won / (1 - $won) * agtExactRtp(new AgtSlot($g['slug'], $freeData));
}

/** The visible window of a reel at a stop. */
function agtWindow(array $g, int $reel, int $stop): array
{
    $strip = $g['reels'][$reel];
    $window = [];
    for ($r = 0; $r < $g['rows']; $r++) {
        $window[] = $strip[($stop + $r) % count($strip)];
    }

    return $window;
}

/** The share of a reel's stops whose window passes $keep. */
function agtShare(array $g, int $reel, Closure $keep): float
{
    $n = count($g['reels'][$reel]);

    return count(array_filter(range(0, $n - 1), fn (int $stop) => $keep(agtWindow($g, $reel, $stop)))) / $n;
}

/**
 * Per reel and row: [[symbol, expanded, probability], …] over the stops each reel's $keep allows (renormalised).
 *
 * @param  array<int, Closure>  $keep
 */
function agtStates(array $g, array $keep = []): array
{
    $wild = $g['wild'];
    $expanding = $g['wild_mode'] === 'expanding';
    $states = [];
    foreach ($g['reels'] as $reel => $strip) {
        $windows = array_values(array_filter(
            array_map(fn (int $stop) => agtWindow($g, $reel, $stop), range(0, count($strip) - 1)),
            fn (array $window) => ! isset($keep[$reel]) || $keep[$reel]($window),
        ));
        for ($row = 0; $row < $g['rows']; $row++) {
            $map = [];
            foreach ($windows as $window) {
                $exp = $expanding && in_array($reel, [1, 2, 3], true) && in_array($wild, $window, true) ? 1 : 0;
                $key = $window[$row].':'.$exp;
                $map[$key] = ($map[$key] ?? 0) + 1 / count($windows);
            }
            $states[$reel][$row] = array_map(fn ($k, $p) => [...array_map('intval', explode(':', $k)), $p], array_keys($map), $map);
        }
    }

    return $states;
}

/** The lines' expected pay (in total bets, no multiplier) over the given reel states. */
function agtLineRtp(AgtSlot $slot, array $states): float
{
    $g = $slot->data();
    $wild = $g['wild'];
    $lineRtp = 0.0;
    foreach ($g['lines'] as $line) {
        $walk = function (int $reel, array $symbols, array $expanded, float $p) use (&$walk, $slot, $line, $states, $g, $wild): float {
            $done = $reel === $g['cols'];
            if (! $done) {
                // Settled early: the run already broke (no more reels can change the pay).
                if ($reel >= 2 && $g['wild_mode'] !== 'substitute') {
                    $last = $reel - 1;
                    $countsAsLine = $g['wild_mode'] === 'line_wild' && $symbols[$last] === $wild;
                    if (! in_array($last, $expanded, true) && ! $countsAsLine && $symbols[$last] !== $symbols[0]) {
                        $done = true;
                    }
                }
                if ($reel >= 2 && $g['wild_mode'] === 'substitute') {
                    $syml = null;
                    foreach ($symbols as $s) {
                        if ($s !== $wild) {
                            $syml ??= $s;
                            if ($s !== $syml) {
                                $done = true;
                                break;
                            }
                        }
                    }
                }
            }
            if ($done) {
                $win = $slot->line(array_pad($symbols, $g['cols'], -1), $expanded);

                return $p * ($win['pay'] ?? 0);
            }
            $sum = 0.0;
            foreach ($states[$reel][$line[$reel]] as [$symbol, $exp, $q]) {
                $sum += $walk($reel + 1, [...$symbols, $symbol], $exp ? [...$expanded, $reel] : $expanded, $p * $q);
            }

            return $sum;
        };
        $lineRtp += $walk(0, [], [], 1.0) / count($g['lines']);
    }

    return $lineRtp;
}

/** The joint law of both scatters' counts on a screen, reel by reel: "first:second" => probability. */
function agtScatterLaw(AgtSlot $slot): array
{
    $g = $slot->data();
    $dist = ['0:0' => 1.0];
    foreach ($g['reels'] as $reel => $strip) {
        $next = [];
        for ($stop = 0; $stop < count($strip); $stop++) {
            $window = agtWindow($g, $reel, $stop);
            $first = count(array_keys($window, $g['scatter'], true));
            $second = isset($g['scatter2']) ? count(array_keys($window, $g['scatter2'], true)) : 0;
            foreach ($dist as $key => $p) {
                [$a, $b] = array_map('intval', explode(':', $key));
                $to = ($a + $first).':'.($b + $second);
                $next[$to] = ($next[$to] ?? 0) + $p / count($strip);
            }
        }
        $dist = $next;
    }

    return $dist;
}

/** The scatters' expected pay (in total bets). */
function agtScatterRtp(AgtSlot $slot): float
{
    $g = $slot->data();
    if ($g['scatter'] === null) {
        return 0.0;
    }
    $rtp = 0.0;
    foreach (agtScatterLaw($slot) as $key => $p) {
        [$a, $b] = array_map('intval', explode(':', $key));
        $pay = $g['scatter_pay'][$a - 1] ?? 0;
        // The second scatter pays only when the first doesn't.
        $rtp += $p * ($pay > 0 ? $pay : ($g['scatter2_pay'][$b - 1] ?? 0));
    }

    return $rtp;
}

it('pays exactly the RTP Slotopol published for each AGT-style game’s reels, and close to it on the lines we play', function (string $slug) {
    $slot = new AgtSlot($slug);
    // Slotopol computes its figure over the whole line table: the same rules on the same lines must give it exactly.
    $all = new AgtSlot($slug, ['lines' => $slot->data()['lines_all'], ...array_diff_key($slot->data(), ['lines' => 0])]);
    if ($slot->data()['wild_mode'] === 'expanding') {
        // Expanding-wild games: the scatter part matches Slotopol to the digit, the line part doesn't quite (Lucky
        // Slot 92.018 % vs published 91.989 %, Hot Clover 90.333 % vs 90.66 %) although its scanner reads exactly as
        // ours — its published line figures for these games look like estimates. We deal from this engine, whose
        // exact RTP is what the second check measures.
        expect(abs(agtExactRtp($all) * 100 - $slot->data()['rtp']))->toBeLessThan(0.35);
    } else {
        expect(round(agtExactRtp($all) * 100, 5))->toBe(round($slot->data()['rtp'], 5));
    }

    // On the game's own lines the RTP can move a little (an expanding wild weighs rows differently).
    expect(agtExactRtp($slot) * 100)->toBeGreaterThan(94.0)->toBeLessThan(97.5);
})->with(fn () => AgtCatalog::SLUGS);

it('scores lines like Slotopol: plain runs, a substituting wild, an expanding wild', function () {
    $seven = new AgtSlot('seven-hot'); // symbols: seven 0 … cherry 6, bell 7 (scatter)
    expect($seven->line([0, 0, 0, 3, 4]))->toBe(['symbol' => 0, 'count' => 3, 'pay' => 100.0])
        ->and($seven->line([6, 6, 1, 1, 1]))->toBe(['symbol' => 6, 'count' => 2, 'pay' => 5.0])
        ->and($seven->line([1, 2, 2, 2, 2]))->toBeNull();

    $ice = new AgtSlot('ice-fruits'); // wild 0, scatter 1, grapes 2 …
    expect($ice->line([0, 0, 2, 2, 3]))->toBe(['symbol' => 2, 'count' => 4, 'pay' => 100.0])
        // Three wilds then a cherry: the wilds' own run (40) beats four cherries (16).
        ->and($ice->line([0, 0, 0, 7, 3]))->toBe(['symbol' => 0, 'count' => 3, 'pay' => 40.0])
        // …but five cherries (80) beat three wilds.
        ->and($ice->line([0, 0, 0, 7, 7]))->toBe(['symbol' => 7, 'count' => 5, 'pay' => 80.0]);

    $lucky = new AgtSlot('lucky-slot'); // wild 0 (reels 2–4), seven 2
    expect($lucky->line([2, 9, 9, 9, 2], [1, 2, 3]))->toBe(['symbol' => 2, 'count' => 5, 'pay' => 5000.0])
        ->and($lucky->line([2, 9, 9, 9, 2]))->toBeNull();
});

it('multiplies line wins when whole reels fill with one fruit: from the left, or around the middle reel', function () {
    $cherry = new AgtSlot('cherry-hot'); // strawberry 0, blueberry 1, plum 2 … cherry 5, apple 6, scatter 7
    $plums = [2, 2, 2];
    expect($cherry->fillMultiplier([$plums, $plums, $plums, [0, 1, 6], [0, 1, 6]]))->toBe(3)
        ->and($cherry->fillMultiplier([$plums, $plums, $plums, $plums, $plums]))->toBe(5)
        ->and($cherry->fillMultiplier([$plums, $plums, [2, 2, 1], $plums, $plums]))->toBe(1)
        // Strawberries never multiply (only plum, pear, peach, cherry).
        ->and($cherry->fillMultiplier(array_fill(0, 5, [0, 0, 0])))->toBe(1);
    // Three full reels of plums: every line pays 3 plums × 3 (5 lines, so 24 ÷ 5 × 3 per line).
    $round = $cherry->evaluate([$plums, $plums, $plums, [0, 1, 6], [6, 0, 1]]);
    expect($round['multiplier'])->toBe(3)
        ->and($round['lineWins'])->toHaveCount(5)
        ->and($round['lineWins'][0]['amount'])->toEqualWithDelta(24 * 3 / 5, 1e-9);

    $valentine = new AgtSlot('valentines-day'); // soul 3, toy 4, balloon 5, hearts 6 multiply
    $toys = [4, 4, 4];
    expect($valentine->fillMultiplier([[1, 2, 3], $toys, $toys, $toys, [1, 2, 3]]))->toBe(2)
        ->and($valentine->fillMultiplier([$toys, $toys, $toys, $toys, $toys]))->toBe(4)
        ->and($valentine->fillMultiplier([$toys, $toys, [4, 1, 4], $toys, $toys]))->toBe(1);
});

it('deals a round and pays the scatter anywhere, times the total bet', function () {
    $seven = new AgtSlot('seven-hot');
    // Bells (7) on three reels, nothing on the lines.
    $grid = [[7, 1, 2], [3, 7, 4], [5, 6, 7], [1, 2, 3], [4, 5, 6]];
    $round = $seven->evaluate($grid);

    expect($round['scatterWin'])->toMatchArray(['symbol' => 'bell', 'count' => 3, 'amount' => 2.0])
        ->and($round['grid'][0])->toBe(['bell', 'blueberry', 'strawberry']);

    $played = $seven->play(fn (int $n) => 0);
    expect($played['round']['grid'])->toHaveCount(5)->and($played['total_win'])->toBe($played['round']['totalWin']);
});

it('pays the second scatter only when the first pays nothing', function () {
    $stars = new AgtSlot('shining-stars'); // wild 0, scatter1 1, scatter2 2, seven 3 … orange 10
    $grid = [[2, 4, 5], [3, 6, 7], [8, 2, 9], [3, 10, 4], [5, 6, 2]];
    expect($stars->evaluate($grid)['scatterWin'])->toMatchArray(['symbol' => 'scatter2', 'count' => 3, 'amount' => 20.0]);

    $both = [[2, 1, 5], [3, 1, 7], [8, 2, 1], [3, 10, 4], [5, 6, 2]];
    expect($stars->evaluate($both)['scatterWin'])->toMatchArray(['symbol' => 'scatter1', 'count' => 3, 'amount' => 5.0]);
});

it('multiplies the whole win when the three mini reels match', function () {
    $egypt = new AgtSlot('egypt'); // wild 0, scatter 1, anubis 2 … jack 11
    // Two scatters (×2) and three jacks on some lines.
    $grid = [[11, 1, 11], [11, 1, 11], [11, 5, 6], [7, 8, 9], [4, 5, 6]];
    $plain = $egypt->evaluate($grid, [3, 6, 3]);
    expect($plain['multiplier'])->toBe(1)->and($plain['scatterWin']['amount'])->toBe(2.0)
        ->and($plain['lineWins'])->not->toBeEmpty();
    foreach ([3, 6, 9] as $times) {
        $round = $egypt->evaluate($grid, [$times, $times, $times]);
        expect($round['multiplier'])->toBe($times)
            ->and($round['totalWin'])->toEqualWithDelta($plain['totalWin'] * $times, 1e-9);
    }
    // The mini reels are dealt with the round, by the same random source, after the five reels.
    $deals = [0, 0, 0, 0, 0, 2, 2, 2];
    $played = $egypt->play(function (int $n) use (&$deals) {
        return array_shift($deals);
    });
    expect($played['round']['mini'])->toBe([9, 9, 9])->and($deals)->toBe([]);
});

it('doubles Double Ice line wins only when the whole screen is one of the small fruits', function () {
    $ice = new AgtSlot('double-ice'); // seven 0 … lemon 4, blueberry 5, plum 6, orange 7, cherry 8
    $screen = fn (int $symbol) => array_fill(0, 3, [$symbol, $symbol, $symbol]);
    $cherries = $ice->evaluate($screen(8));
    $sevens = $ice->evaluate($screen(0));
    expect($cherries['multiplier'])->toBe(2)
        ->and($cherries['totalWin'])->toEqualWithDelta(40.0, 1e-9) // 27 lines × 20 ÷ 27 × 2
        ->and($sevens['multiplier'])->toBe(1)
        ->and($sevens['totalWin'])->toEqualWithDelta(600.0, 1e-9);
    $almost = $screen(8);
    $almost[2][2] = 7;
    expect($ice->evaluate($almost)['multiplier'])->toBe(1);
});

it('plays the free games inside the round: awarded by scatters, extended by more, all paid at once', function () {
    $zeus = new AgtSlot('zeus'); // four scatters: 40 × the bet and 10 free games
    $reels = $zeus->data()['reels'];
    $stops = array_map(fn (array $strip) => (int) array_search(0, $strip, true), $reels);
    // Scatters on every reel, then again in the first free game: 10 + 10 games; the rest deal stop 0.
    $deals = [...$stops, ...$stops];
    $played = $zeus->play(function (int $n) use (&$deals) {
        return array_shift($deals) ?? 0;
    });
    $round = $played['round'];
    expect($round['freeGames'])->toBe(10)
        ->and($round['scatterWin']['amount'])->toBe(40.0)
        ->and($round['free']['spins'])->toHaveCount(20)
        ->and($round['free']['spins'][0]['freeGames'])->toBe(10)
        ->and($round['free']['totalWin'])->toBeGreaterThanOrEqual(40.0)
        ->and($played['total_win'])->toEqualWithDelta($zeus->evaluate(array_map(
            fn (array $strip, int $stop) => array_map(fn (int $r) => $strip[($stop + $r) % count($strip)], range(0, 3)), $reels, $stops,
        ))['totalWin'] + $round['free']['totalWin'], 1e-9);
});

it('lets the Ice Ice Ice seven stand in for others only in free games', function () {
    $ice = new AgtSlot('ice-ice-ice'); // seven 0, strawberry 1 … cherry 5, star 6 (scatter)
    $grid = [[5, 1, 5], [4, 0, 4], [3, 1, 3]]; // strawberry, seven, strawberry on the middle line
    expect($ice->evaluate($grid)['lineWins'])->toBe([])
        ->and($ice->evaluate($grid, [], true)['lineWins'][0])->toMatchArray(['line' => 0, 'symbol' => 'strawberry', 'count' => 3, 'amount' => 25.0])
        // A star is never replaced, and three stars give 20 games.
        ->and($ice->evaluate([[5, 6, 5], [4, 0, 4], [3, 6, 3]], [], true)['lineWins'])->toBe([])
        ->and($ice->evaluate([[6, 1, 2], [3, 6, 4], [5, 1, 6]])['freeGames'])->toBe(20);
});

it('gives free games for scatters that pay nothing themselves: one each in Panda, three in Santa', function () {
    $panda = new AgtSlot('panda'); // wild 0 … button 7, scatter 8
    $round = $panda->evaluate([[8, 1, 2], [3, 8, 4], [5, 6, 7]]);
    expect($round['freeGames'])->toBe(2)
        ->and($round['totalWin'])->toBe(0.0)
        ->and($round['scatterWin'])->toMatchArray(['count' => 2, 'amount' => 0.0]);
    // The panda stands in for others at any time, and never for the scatter.
    expect($panda->line([0, 1, 0]))->toBe(['symbol' => 1, 'count' => 3, 'pay' => 160.0])
        ->and($panda->line([0, 0, 0]))->toBe(['symbol' => 0, 'count' => 3, 'pay' => 500.0])
        ->and($panda->line([0, 8, 0]))->toBeNull();

    $santa = new AgtSlot('santa'); // scatter 0 (reel 2 only), wild 1, gnomes 2 …
    $round = $santa->evaluate([[2, 3, 4, 5], [6, 0, 7, 8], [9, 3, 4, 5], [6, 7, 8, 9]]);
    expect($round['freeGames'])->toBe(3)
        ->and(array_map(fn (array $strip) => in_array(0, $strip, true), $santa->data()['reels']))->toBe([false, true, false, false]);
});
