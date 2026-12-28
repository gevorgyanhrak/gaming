<?php

use App\Enums\BotDifficulty;
use App\Gameplay\Engine\Action;
use App\Gameplay\Engine\GameSetup;
use App\Games\Blot\Bot\BlotBot;
use App\Games\Blot\Engine\BlotEngine;
use Tests\Fixtures\Blot\SeededRandom;

/*
 * A second pair of eyes on whole matches: a referee written from docs/games/blot-rules.md alone, sharing no code
 * with the engine, follows every card and checks the legal cards, the trick, the deal's score and the match's end.
 */

const REF_TRUMPS = ['J' => 20, '9' => 14, 'A' => 11, 'T' => 10, 'K' => 4, 'Q' => 3, '8' => 0, '7' => 0];
const REF_PLAIN = ['A' => 11, 'T' => 10, 'K' => 4, 'Q' => 3, 'J' => 2, '9' => 0, '8' => 0, '7' => 0];

/** Does $a beat $b, which is on the table? */
function refBeats(string $a, string $b, ?string $trump): bool
{
    if ($a[1] !== $b[1]) {
        return $a[1] === $trump;
    }
    $order = array_map(strval(...), array_keys($a[1] === $trump ? REF_TRUMPS : REF_PLAIN));

    return array_search($a[0], $order, true) < array_search($b[0], $order, true);
}

/** @param list<string> $trick */
function refWinner(array $trick, ?string $trump): int
{
    $win = 0;
    for ($i = 1; $i < count($trick); $i++) {
        if (refBeats($trick[$i], $trick[$win], $trump)) {
            $win = $i;
        }
    }

    return $win;
}

/**
 * @param  list<string>  $hand
 * @param  list<string>  $trick
 * @return list<string>
 */
function refLegal(array $hand, array $trick, ?string $trump): array
{
    $legal = [];
    foreach ($hand as $card) {
        if ($trick === []) {
            $legal[] = $card;

            continue;
        }
        $led = $trick[0][1];
        $win = refWinner($trick, $trump);
        $hasLed = str_contains(implode(' ', array_column(array_map(str_split(...), $hand), 1)), $led);
        $canBeat = array_filter($hand, fn ($c) => $c[1] === $trump && refBeats($c, $trick[$win], $trump)) !== [];
        $hasTrump = array_filter($hand, fn ($c) => $c[1] === $trump) !== [];
        $partnerWins = $win === count($trick) - 2;
        $ok = match (true) {
            $hasLed && $led === $trump && $canBeat => $card[1] === $trump && refBeats($card, $trick[$win], $trump),
            $hasLed => $card[1] === $led,
            $trump === null, $partnerWins, ! $hasTrump => true,
            ! $canBeat => $card[1] === $trump,
            default => $card[1] === $trump && refBeats($card, $trick[$win], $trump),
        };
        if ($ok) {
            $legal[] = $card;
        }
    }

    return $legal;
}

/**
 * Plays one match to its end, checking every step.
 *
 * @param  callable(array<string, mixed>, int, list<Action>): Action  $choose
 * @return array{deals: int, seen: array<string, int>}
 */
function refereeMatch(callable $choose, SeededRandom $random, int $target): array
{
    $engine = new BlotEngine;
    $state = $engine->initialState(new GameSetup(4, ['target' => $target]), $random);
    $totals = [0, 0];
    $seen = [];
    $deals = 0;
    $trick = [];
    $points = $tricks = [0, 0];
    $start = $state['hands'];

    for ($step = 0; $step < 50000 && $engine->outcome($state) === null; $step++) {
        if ($engine->pauseMs($state) !== null) {
            $wasOver = $state['phase'] === 'over';
            $dealer = $state['dealer'];
            $state = $engine->resume($state, $random)->state;
            if ($wasOver) {
                expect($state['dealer'])->toBe(($dealer + 1) % 4);
            }

            continue;
        }
        $seat = $engine->seatsToAct($state)[0];
        if ($state['phase'] !== 'playing') {
            $start = $state['hands'];
            $all = array_merge(...$start);
            expect(array_map(count(...), $start))->toBe([8, 8, 8, 8])->and(count(array_unique($all)))->toBe(32);
            $trick = [];
            $points = $tricks = [0, 0];
        }
        $actions = $engine->legalActions($state, $seat);
        $trump = $state['contract']['suit'] ?? null;
        if ($state['phase'] === 'playing') {
            $offered = array_map(fn (Action $a) => $a->payload['card'], array_values(array_filter($actions, fn (Action $a) => $a->type === 'play')));
            expect($offered)->toBe(refLegal($state['hands'][$seat], $trick, $trump));
            if ($tricks === [0, 0] && $trick === []) {
                expect($seat)->toBe(($state['dealer'] + 1) % 4);
            }
        }
        $action = $choose($state, $seat, $actions);
        $before = $state;
        $state = $engine->apply($state, $seat, $action, $random)->state;
        if ($action->type !== 'play') {
            continue;
        }

        $trick[] = $action->payload['card'];
        if (count($trick) < 4) {
            continue;
        }
        $winner = ($seat + 1 + refWinner($trick, $trump)) % 4;
        $last = array_sum($tricks) === 7;
        foreach ($trick as $card) {
            $points[$winner % 2] += $card[1] === $trump ? REF_TRUMPS[$card[0]] : REF_PLAIN[$card[0]] + ($trump === null && $card[0] === 'A' ? 8 : 0);
        }
        $points[$winner % 2] += $last ? 10 : 0;
        $tricks[$winner % 2]++;
        $trick = [];
        $contract = $before['contract'];
        [$us, $them] = [$contract['team'], 1 - $contract['team']];
        $kaputLost = $contract['kaput'] && $tricks[$them] > 0;
        if (! $last && ! $kaputLost) {
            expect($state['to_act'])->toBe($winner)->and($state['phase'])->toBe('playing');

            continue;
        }

        // The deal is over: score it by the book.
        $deals++;
        if ($last) {
            expect(array_sum($points))->toBe(162);
        }
        $bonus = [0, 0];
        $best = null;
        foreach ([1, 2, 3, 4] as $i) {
            $who = ($before['dealer'] + $i) % 4;
            foreach ($state['declared'][$who] as $d) {
                expect(array_diff($d['cards'], $start[$who]))->toBe([]);
                $bonus[$who % 2] += $d['points'];
                $rank = $d['cards'][count($d['cards']) - 1][0];
                $four = $d['kind'] === 'carre';
                $height = strpos($four ? ($trump === null ? 'JQKTA' : 'QKTA9J') : '789TJQKA', $rank);
                $key = $d['points'] * 1000 + ($four ? 500 : 0) + $height * 10 + (! $four && $d['cards'][0][1] === $trump ? 1 : 0);
                if ($best === null || $key > $best[0]) {
                    $best = [$key, $who % 2];
                }
            }
        }
        if ($best !== null) {
            $bonus[1 - $best[1]] = 0;
        }
        $blot = [0, 0];
        foreach ($start as $who => $hand) {
            if ($trump !== null && in_array("K$trump", $hand, true) && in_array("Q$trump", $hand, true)) {
                $blot[$who % 2] = 20;
            }
        }
        $bid = $contract['value'] * ($trump === null ? [2, 3, 5] : [1, 2, 4])[$contract['doubled']];
        $made = $contract['kaput'] ? $tricks[$us] === 8 : $points[$us] + $bonus[$us] + $blot[$us] >= $contract['value'] * 10;
        $sai = fn (int $p) => (int) floor(($p + 4) / 10);
        $score = [0, 0];
        if ($made && $contract['doubled'] === 0) {
            $score[$us] = $bid + ($tricks[$us] === 8 ? 25 : 16 - $sai($points[$them])) + $bonus[$us] / 10;
            $score[$them] = $sai($points[$them]) + $bonus[$them] / 10;
        } else {
            $side = $made ? $us : $them;
            $score[$side] = $bid + ($last && $tricks[$side] === 8 ? 25 : 16) + array_sum($bonus) / 10;
        }
        if ($contract['doubled'] > 0) {
            $side = $made ? $us : $them;
            $blot = [$side => array_sum($blot), 1 - $side => 0];
        }
        $totals = [$totals[0] + $score[0] + $blot[0] / 10, $totals[1] + $score[1] + $blot[1] / 10];
        expect($state['last_hand']['made'])->toBe($made)->and($state['scores'])->toEqual($totals);

        $lead = $totals[0] <=> $totals[1];
        $leader = $lead > 0 ? 0 : 1;
        $winnerTeam = match (true) {
            $last && $tricks[$us] === 0 => $them,
            $contract['kaput'] && $contract['doubled'] > 0 && $made => $us,
            max($totals) >= $target && $lead !== 0 && ($made || $leader === $them) => $leader,
            default => null,
        };
        expect($engine->outcome($state)?->winners)->toBe($winnerTeam === null ? null : [$winnerTeam, $winnerTeam + 2]);
        foreach ([$made ? 'made' : 'failed', 'x'.$contract['doubled'], $trump === null ? 'boy' : 'trump', $contract['kaput'] ? 'kaput' : 'number', $engine->outcome($state)->reason ?? 'goes_on'] as $what) {
            $seen[$what] = ($seen[$what] ?? 0) + 1;
        }
    }
    expect($engine->outcome($state))->not->toBeNull();

    return ['deals' => $deals, 'seen' => $seen];
}

it('agrees with an independent referee through matches of random but legal play', function () {
    $random = new SeededRandom((int) (getenv('BLOT_SEED') ?: 20261228));
    $deals = 0;
    $seen = [];
    foreach (range(1, (int) (getenv('BLOT_MATCHES') ?: 60)) as $_) {
        $match = refereeMatch(function (array $state, int $seat, array $actions) use ($random): Action {
            $of = fn (string $type) => array_values(array_filter($actions, fn (Action $a) => $a->type === $type));
            if ($state['phase'] === 'playing') {
                $from = $of('declare') !== [] && $random->int(0, 9) > 0 ? $of('declare') : $of('play');

                return $from[$random->int(0, count($from) - 1)];
            }
            $roll = $random->int(0, 99);
            $range = $of('bid')[0] ?? null;

            return match (true) {
                $state['phase'] === 'answer' => $of($roll < 40 ? 'recontra' : 'pass')[0],
                $of('contra') !== [] && $roll < 12 => $of('contra')[0],
                $roll < 15 && $of('kaput') !== [] => $of('kaput')[$random->int(0, 4)],
                $range !== null && $roll < 45 => new Action('bid', [
                    'suit' => BlotEngine::BID_SUITS[$random->int(0, 4)],
                    'value' => min($range->payload['max'], $range->payload['min'] + $random->int(0, 3)),
                ]),
                default => $of('pass')[0],
            };
        }, $random, [101, 151, 301][$random->int(0, 2)]);
        $deals += $match['deals'];
        foreach ($match['seen'] as $what => $n) {
            $seen[$what] = ($seen[$what] ?? 0) + $n;
        }
    }
    if (getenv('BLOT_MATCHES')) {
        fwrite(STDERR, json_encode(['deals' => $deals] + $seen).PHP_EOL);
    }

    // The run met the cases that matter, not only plain contracts.
    expect($seen)->toHaveKeys(['made', 'failed', 'x0', 'x1', 'x2', 'boy', 'trump', 'kaput', 'number', 'target_reached']);
});

it('agrees with the referee on a match between AI players', function () {
    $random = new SeededRandom((int) (getenv('BLOT_SEED') ?: 7));
    $engine = new BlotEngine;
    $bot = new BlotBot;
    foreach (range(1, (int) (getenv('BLOT_AI_MATCHES') ?: 1)) as $_) {
        $match = refereeMatch(
            fn (array $state, int $seat, array $actions) => $bot->chooseAction($engine->viewFor($state, $seat), $actions, BotDifficulty::Hard, $random),
            $random,
            101,
        );
        if (getenv('BLOT_AI_MATCHES')) {
            fwrite(STDERR, json_encode($match).PHP_EOL);
        }
    }
    expect($match['deals'])->toBeGreaterThan(0);
});
