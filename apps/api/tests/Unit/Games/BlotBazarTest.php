<?php

use App\Enums\BotDifficulty;
use App\Gameplay\Engine\Action;
use App\Gameplay\Engine\GameSetup;
use App\Games\Blot\Bot\BazarReading;
use App\Games\Blot\Bot\BlotBot;
use App\Games\Blot\Bot\CardMemory;
use App\Games\Blot\Engine\BlotEngine;
use Tests\Fixtures\Blot\SeededRandom;

/**
 * Bazar situations a good player answers without thinking (docs/games/blot-ai.md, "Reading the bazar").
 * Seat 0 opens; seats 0 and 2 are partners. The AI looks ahead over sampled deals, so each situation is
 * asked with several seeds and nearly all the answers must agree.
 *
 * @param  list<string>  $hand  the hand of the seat to answer
 * @param  list<array{0: string, 1?: int, 2?: string}>  $said  the bazar so far: [type, value, suit]
 * @return list<Action> its answers
 */
function bazarAnswers(array $hand, array $said, array $scores = [0, 0], int $asked = 5): array
{
    $engine = new BlotEngine;
    $random = new SeededRandom(5);
    $state = $engine->resume($engine->initialState(new GameSetup(4), $random), $random)->state;
    $seat = count($said) % 4;
    $rest = array_values(array_diff(CardMemory::deck(), $hand));
    $state['hands'] = array_map(fn (int $s) => $s === $seat ? $hand : array_splice($rest, 0, 8), range(0, 3));
    [$state['dealer'], $state['to_act'], $state['leader'], $state['scores']] = [3, 0, 0, $scores];
    foreach ($said as $step) {
        $action = new Action($step[0], $step[0] === 'bid' ? ['value' => $step[1], 'suit' => $step[2]] : []);
        $state = $engine->apply($state, (int) $state['to_act'], $action, $random)->state;
    }

    return array_map(fn (int $seed) => (new BlotBot)->chooseAction(
        $engine->viewFor($state, $seat), $engine->legalActions($state, $seat), BotDifficulty::Hard, new SeededRandom($seed * 101),
    ), range(1, $asked));
}

/** @param list<Action> $answers */
function agree(array $answers, callable $test): int
{
    return count(array_filter($answers, $test));
}

$passes = fn (Action $a) => $a->type === 'pass';

it('leaves the bazar to its partner holding a weak hand', function (array $said) use ($passes) {
    expect(agree(bazarAnswers(['7S', '8S', 'QS', '9H', '8D', 'JD', '7C', 'QC'], $said), $passes))->toBeGreaterThanOrEqual(4);
})->with([
    'partner opened hearts' => [[['bid', 9, 'H'], ['pass']]],
    'partner opened Boy' => [[['bid', 9, 'N'], ['pass']]],
    'partner outbid an opponent' => [[['pass'], ['bid', 8, 'C'], ['bid', 9, 'H'], ['pass'], ['pass']]],
]);

it('stays with its partner\'s Boy holding aces and no long suit', function () {
    $answers = bazarAnswers(['AS', 'TS', 'AD', 'KD', '9H', '8H', '8C', 'QC'], [['bid', 10, 'N'], ['pass']]);

    expect(agree($answers, fn (Action $a) => $a->type === 'pass' || $a->payload['suit'] === 'N'))->toBeGreaterThanOrEqual(4);
});

it('never changes the suit when it holds the top of its partner\'s trump', function () {
    $answers = bazarAnswers(['JH', '9H', '8H', 'AS', 'KS', '8D', '7C', 'QC'], [['bid', 8, 'H'], ['pass']]);

    expect(agree($answers, fn (Action $a) => $a->type === 'pass' || $a->payload['suit'] === 'H'))->toBeGreaterThanOrEqual(4);
});

it('outbids the opponents with a strong hand of its own', function () {
    $answers = bazarAnswers(['JH', '9H', 'AH', 'KH', 'QH', 'AS', 'AD', '7C'], [['bid', 8, 'C']]);

    expect(agree($answers, fn (Action $a) => $a->type === 'bid' && in_array($a->payload['suit'], ['H', 'N'], true)))->toBeGreaterThanOrEqual(4);
});

it('does not outbid a high number with an ordinary hand', function () {
    $answers = bazarAnswers(['JH', 'TH', '8H', 'AS', '9S', 'KD', '7C', 'QC'], [['bid', 15, 'S']]);

    expect(agree($answers, fn (Action $a) => $a->type === 'bid' || $a->type === 'kaput'))->toBeLessThanOrEqual(1);
});

it('says Quansh holding the top of the opponents\' trump and an ace', function () {
    $answers = bazarAnswers(['JS', '9S', 'AS', 'AD', 'AH', '8H', '7C', '8C'], [['bid', 14, 'S']]);

    expect(agree($answers, fn (Action $a) => $a->type === 'contra'))->toBeGreaterThanOrEqual(4);
});

it('never opens on nothing, and never passes a hand that should open', function () use ($passes) {
    expect(agree(bazarAnswers(['7S', '8S', 'QS', '9H', '8D', 'QD', '7C', 'QC'], []), $passes))->toBe(5)
        ->and(agree(bazarAnswers(['JH', '9H', 'AH', '8H', 'AS', 'KS', '8D', '7C'], []), $passes))->toBe(0);
});

it('opens Boy with four aces', function () {
    $answers = bazarAnswers(['AS', 'AH', 'AD', 'AC', 'TS', 'TH', '8D', '7C'], []);

    expect(agree($answers, fn (Action $a) => $a->type === 'bid' && $a->payload['suit'] === 'N'))->toBeGreaterThanOrEqual(4);
});

// ── What the bazar says about hands ──────────────────────────────────────────────────────────────────────

/** @param list<array<string, mixed>> $bids */
function readingOf(array $hand, int $seat, array $bids, int $me): float
{
    return (new BazarReading)->likelihood([$seat => $hand], ['seat' => $me, 'bids' => $bids]);
}

it('reads a pass over a partner\'s bid as "fine with me", not as a weak hand', function () {
    $strong = ['JH', '9H', 'AH', 'TH', 'AS', '8D', '7C', '8C'];
    $weak = ['7S', '8S', 'QS', '9H', '8D', 'JD', '7C', 'QC'];
    // Seat 2 passes over a bid of 9: its partner's (seat 0), or an opponent's (seat 1).
    $odds = fn (int $bidder) => readingOf($strong, 2, [['seat' => $bidder, 'type' => 'bid', 'value' => 9, 'suit' => 'C'], ['seat' => 2, 'type' => 'pass']], $bidder)
        / readingOf($weak, 2, [['seat' => $bidder, 'type' => 'bid', 'value' => 9, 'suit' => 'C'], ['seat' => 2, 'type' => 'pass']], $bidder);

    expect($odds(0))->toBeGreaterThan(2 * $odds(1));
});

it('reads the suit a player names: spades are likelier with the spades', function () {
    $bid = [['seat' => 1, 'type' => 'bid', 'value' => 9, 'suit' => 'S']];
    $spades = readingOf(['JS', '9S', 'AS', 'TS', 'AH', '8D', '7C', '8C'], 1, $bid, 0);
    $hearts = readingOf(['JH', '9H', 'AH', 'TH', 'AS', '8D', '7C', '8C'], 1, $bid, 0);

    expect($spades)->toBeGreaterThan(5 * $hearts);
});

it('expects a Quansh from the top of the trump, and silence from weak hands', function () {
    $reading = new BazarReading;
    $weak = ['7S', '8S', 'QC', '9H', '8D', 'JD', '7C', '8C'];
    $contract = ['seat' => 0, 'team' => 0, 'value' => 14, 'suit' => 'S', 'kaput' => false, 'doubled' => 0];
    $ends = function (array $second) use ($reading, $weak, $contract) {
        $hands = [$weak, $second, $weak, $weak];

        return $reading->goesOn($contract, 1, 0, $hands, array_map(fn (array $h) => $reading->strengths($h), $hands), new SeededRandom(4));
    };

    expect($ends(['JS', '9S', 'AS', 'AD', 'AH', '8H', '7H', '9C'])['doubled'])->toBe(1)
        ->and($ends($weak))->toBe($contract);
});
