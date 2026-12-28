<?php

use App\Enums\BotDifficulty;
use App\Gameplay\Engine\Action;
use App\Gameplay\Engine\GameSetup;
use App\Gameplay\Exceptions\IllegalAction;
use App\Gameplay\Random\SecureRandom;
use App\Games\Blot\Bot\BlotBot;
use App\Games\Blot\Engine\BlotCards;
use App\Games\Blot\Engine\BlotEngine;

/*
 * Bazar Blot, per docs/games/blot-rules.md. Seat 3 deals in these tests, so seat 0 bids and leads first.
 */

function blot(array $options = []): array
{
    $state = (new BlotEngine)->initialState(new GameSetup(4, $options), new SecureRandom);
    // The deal is shown first; the bazar opens when it ends.
    $state = (new BlotEngine)->resume($state, new SecureRandom)->state;
    $state['dealer'] = 3;
    $state['to_act'] = 0;
    $state['leader'] = 0;

    return $state;
}

function blotAct(array $state, string $type, array $payload = [], ?int $seat = null): array
{
    return (new BlotEngine)->apply($state, $seat ?? $state['to_act'], new Action($type, $payload), new SecureRandom)->state;
}

function blotTypes(array $state, ?int $seat = null): array
{
    return array_map(fn (Action $a) => $a->type, (new BlotEngine)->legalActions($state, $seat ?? $state['to_act']));
}

/** Seat 0 bids $value in $suit (N = no-trump; 'kaput' for a kaput bid), then: three passes and seat 0's "OK" — or contra (seat 1) and an answer (seat 2). */
function blotContract(array $hands, string $suit = 'H', int|string $value = 8, int $doubled = 0): array
{
    $state = blot();
    $state['hands'] = $hands;
    $state = $value === 'kaput' ? blotAct($state, 'kaput', ['suit' => $suit, 'value' => 25]) : blotAct($state, 'bid', ['value' => $value, 'suit' => $suit]);
    if ($doubled === 0) {
        return blotAct(blotAct(blotAct(blotAct($state, 'pass'), 'pass'), 'pass'), 'pass');
    }
    $state = blotAct($state, 'contra');
    if ($doubled === 2) {
        return blotAct($state, 'recontra');
    }

    // Quansh only: both players of the contract pair pass (no Sur).
    return blotAct(blotAct($state, 'pass'), 'pass');
}

const HANDS = [
    ['JH', '9H', 'AH', 'TH', 'KH', 'QH', '8H', '7H'],
    ['AS', 'TS', 'KS', 'QS', 'JS', '9S', '8S', '7S'],
    ['AD', 'TD', 'KD', 'QD', 'JD', '9D', '8D', '7D'],
    ['AC', 'TC', 'KC', 'QC', 'JC', '9C', '8C', '7C'],
];

function cardsOf(array $state, ?int $seat = null): array
{
    $seat ??= $state['to_act'];

    return array_map(fn (Action $a) => $a->payload['card'], array_values(array_filter((new BlotEngine)->legalActions($state, $seat), fn (Action $a) => $a->type === 'play')));
}

/**
 * Jump to the last trick: one card each, these card points and tricks so far, no declarations or blot
 * unless given, everyone past their first card. Seat 0 leads it.
 */
function blotLastTrick(array $state, array $cards, array $points, array $tricks, array $declared = [[], [], [], []], ?int $belote = null): array
{
    $state['hands'] = array_map(fn (string $c) => [$c], $cards);
    $state['points'] = $points;
    $state['tricks'] = $tricks;
    $state['declared'] = $declared;
    $state['belote'] = $belote;
    $state['declarations_shown'] = true;
    $state['played_first'] = [true, true, true, true];
    $state['to_act'] = 0;
    foreach ($cards as $_) {
        $state = blotAct($state, 'play', ['card' => $state['hands'][$state['to_act']][0]]);
    }

    return $state;
}

/** A declaration as the server records it, for setting up comparisons. */
function decl(array $hand, ?string $trump, int $i = 0): array
{
    return BlotCards::declarations($hand, $trump)[$i];
}

// ── Cards and tricks ──────────────────────────────────────────────────────────────────────────────

it('values every card in trump, plain and no-trump games', function () {
    $trump = ['J' => 20, '9' => 14, 'A' => 11, 'T' => 10, 'K' => 4, 'Q' => 3, '8' => 0, '7' => 0];
    $plain = ['A' => 11, 'T' => 10, 'K' => 4, 'Q' => 3, 'J' => 2, '9' => 0, '8' => 0, '7' => 0];
    $noTrump = ['A' => 19, 'T' => 10, 'K' => 4, 'Q' => 3, 'J' => 2, '9' => 0, '8' => 0, '7' => 0];
    foreach ($trump as $rank => $points) {
        expect(BlotCards::points("{$rank}H", 'H'))->toBe($points)
            ->and(BlotCards::points("{$rank}S", 'H'))->toBe($plain[$rank])
            ->and(BlotCards::points("{$rank}S", null))->toBe($noTrump[$rank]);
    }
    // 152 card points in every kind of game.
    $deck = array_merge(...HANDS);
    expect(array_sum(array_map(fn ($c) => BlotCards::points($c, 'H'), $deck)))->toBe(152)
        ->and(array_sum(array_map(fn ($c) => BlotCards::points($c, null), $deck)))->toBe(152);
});

it('ranks trumps J 9 A 10 K Q 8 7 and other suits A 10 K Q J 9 8 7', function () {
    $trumpOrder = ['JH', '9H', 'AH', 'TH', 'KH', 'QH', '8H', '7H'];
    $plainOrder = ['AS', 'TS', 'KS', 'QS', 'JS', '9S', '8S', '7S'];
    for ($i = 0; $i < 7; $i++) {
        expect(BlotCards::strength($trumpOrder[$i], 'H', 'H'))->toBeGreaterThan(BlotCards::strength($trumpOrder[$i + 1], 'H', 'H'))
            ->and(BlotCards::strength($plainOrder[$i], 'S', 'H'))->toBeGreaterThan(BlotCards::strength($plainOrder[$i + 1], 'S', 'H'));
    }
});

it('gives the trick to the highest trump, or the highest card of the led suit', function () {
    expect(BlotCards::winning(['7S', 'AS', 'TS', 'KS'], 'H'))->toBe(1)
        ->and(BlotCards::winning(['7S', 'AS', '7H', 'KS'], 'H'))->toBe(2)
        ->and(BlotCards::winning(['AH', '9H', 'JH', 'TH'], 'H'))->toBe(2)
        ->and(BlotCards::winning(['TS', 'AD', 'KS', 'JS'], 'H'))->toBe(0)
        // No-trump: hearts are just another suit.
        ->and(BlotCards::winning(['7S', 'AS', 'JH', 'KS'], null))->toBe(1);
});

it('adds 10 for the last trick, to the team that takes it', function () {
    $state = blotContract(HANDS, 'S', 8);
    $state = blotLastTrick($state, ['7D', 'AD', '8D', 'QD'], [100, 38], [5, 2]);

    // Seat 1 (team 1) wins A♦: 11 + 3 = 14, + 10 for the last trick.
    expect($state['last_trick'])->toMatchArray(['winner' => 1, 'points' => 24])
        ->and($state['last_hand']['card_points'])->toBe([100, 62])
        ->and($state['last_hand']['tricks'])->toBe([5, 3]);
});

it('rounds card points to sai, more than a half up', function () {
    expect(BlotCards::sai(15))->toBe(1)
        ->and(BlotCards::sai(16))->toBe(2)
        ->and(BlotCards::sai(38))->toBe(4)
        ->and(BlotCards::sai(124))->toBe(12)
        ->and(BlotCards::sai(125))->toBe(12)
        ->and(BlotCards::sai(126))->toBe(13)
        ->and(BlotCards::sai(162))->toBe(16);
});

// ── Play ──────────────────────────────────────────────────────────────────────────────────────────

it('makes players follow suit with any card of it', function () {
    $state = blotContract([
        ['AS', '7D', '8D', '9D', 'TD', 'JD', 'QD', 'KD'],
        ['9H', '7S', 'KS', '7C', '8C', '9C', 'TC', 'JC'],
        ['7H', 'JH', 'AC', 'AD', '8S', 'QS', '9S', 'TS'],
        ['8H', 'QH', 'KH', 'AH', 'TH', 'JS', 'KC', 'QC'],
    ], 'H');
    $state = blotAct($state, 'play', ['card' => 'AS']);

    expect(cardsOf($state))->toBe(['7S', 'KS']);
});

it('makes a player without the suit trump, beating the trump on the table when they can', function () {
    $hands = [
        ['AS', '7D', '8D', '9D', 'TD', 'JD', 'QD', 'KD'],
        ['9H', '7H', 'AD', '7C', '8C', '9C', 'TC', 'JC'],
        ['TH', 'JH', 'AC', 'KC', '8S', 'QS', '9S', 'TS'],
        ['8H', 'QH', 'KH', 'AH', '7S', 'JS', 'KS', 'QC'],
    ];
    $state = blotContract($hands, 'H');
    $state = blotAct($state, 'play', ['card' => 'AS']);
    // Seat 1 has no spades and an opponent wins: it must trump.
    expect(cardsOf($state))->toBe(['9H', '7H']);
    $state = blotAct($state, 'play', ['card' => '7H']);
    // Seat 2 follows spades.
    $state = blotAct($state, 'play', ['card' => '8S']);
    expect(cardsOf($state))->toBe(['7S', 'JS', 'KS']);

    // Without spades, seat 3's partner (seat 1) is winning: any card.
    $state['hands'][3] = ['8H', 'QH', 'QC'];
    expect(cardsOf($state))->toBe(['8H', 'QH', 'QC']);
});

// Seat 0 (seat 2's partner) leads, seat 1 (an opponent) plays, then seat 2 holds the hand; clubs are trumps.
dataset('trick cases', [
    // 1 · Following suit: any card of it, beating or not.
    'has the led suit: any card of it' => [['AS', '9C'], ['7S', 'KS', 'JC', '8D'], ['7S', 'KS']],
    'has the led suit, can\'t beat it: still any card of it' => [['AS', '7S'], ['8S', '9S', 'JC'], ['8S', '9S']],
    // 2 · Partner winning: anything.
    'partner winning, no led suit: any card' => [['AS', '7D'], ['JC', '8D', '7H'], ['JC', '8D', '7H']],
    // 3 · Opponent winning with a plain card: must trump, with any trump.
    'opponent winning with a plain card: any trump' => [['7S', 'AS'], ['7C', 'JC', '8D'], ['7C', 'JC']],
    'opponent winning, no trumps: any card' => [['7S', 'AS'], ['8D', '7H'], ['8D', '7H']],
    // 4 · Opponent winning with a trump: overtrump if possible, otherwise any trump (owner, 2026-12-28).
    'opponent trumped, holds a higher trump: must overtrump' => [['7S', '9C'], ['7C', 'JC', '8D'], ['JC']],
    'opponent trumped, two higher trumps: either' => [['7S', 'AC'], ['9C', 'JC', '7C', '8D'], ['9C', 'JC']],
    'opponent trumped, only lower trumps: still a trump' => [['7S', '9C'], ['7C', '8C', '8D'], ['7C', '8C']],
    'opponent trumped, no trumps: any card' => [['7S', '9C'], ['8D', '7H'], ['8D', '7H']],
    // 5 · A trump lead must be beaten when possible, the partner's trump too (owner, 2026-12-28; reblot.am, terz.am).
    'trump led: only the higher trumps' => [['QC', '7C'], ['8C', 'KC', 'AC', '8D'], ['KC', 'AC']],
    'trump led by the partner, still winning: the higher trump' => [['9C', 'AS'], ['7C', 'JC', '8D'], ['JC']],
    'trump led, already beaten by an opponent: over the best one' => [['QC', 'AC'], ['KC', '9C', '8D'], ['9C']],
    'trump led, nothing higher: any trump' => [['JC', '7C'], ['8C', '9C', '8D'], ['8C', '9C']],
    'trump led, no trumps: any card' => [['QC', 'AC'], ['8D', '7H'], ['8D', '7H']],
]);

/**
 * Seat 2's playable cards after seats 0 and 1 played $first and $second (clubs are trumps).
 *
 * @param  array{0: string, 1: string}  $plays
 * @param  list<string>  $hand
 * @param  list<string>  $playable
 */
it('lets the third player play exactly what the rules allow', function (array $plays, array $hand, array $playable) {
    $state = blotContract(HANDS, 'C');
    $state['hands'] = [[$plays[0]], [$plays[1]], $hand, ['QD']];
    $state = blotAct(blotAct($state, 'play', ['card' => $plays[0]]), 'play', ['card' => $plays[1]]);

    expect(cardsOf($state))->toBe($playable);
})->with('trick cases');

it('lets a player whose partner trumped play any card, never forcing an overtrump', function () {
    $state = blotContract(HANDS, 'C');
    // Seat 1 trumps seat 0's ace, seat 2 follows; seat 3 is seat 1's partner, whose trump is winning.
    $state['hands'] = [['AS'], ['9C'], ['8S'], ['JC', '7C', '8D']];
    $state = blotAct(blotAct(blotAct($state, 'play', ['card' => 'AS']), 'play', ['card' => '9C']), 'play', ['card' => '8S']);

    expect(cardsOf($state))->toBe(['JC', '7C', '8D']);
});

it('refuses a card the rules don\'t allow, for people and AI alike (one engine check)', function () {
    $state = blotContract(HANDS, 'C');
    $state['hands'] = [['7S'], ['9C'], ['7C', 'JC', '8D'], ['QD']];
    $state = blotAct(blotAct($state, 'play', ['card' => '7S']), 'play', ['card' => '9C']);

    expect((new BlotEngine)->isLegal($state, 2, new Action('play', ['card' => '8D'])))->toBeFalse()
        ->and((new BlotEngine)->isLegal($state, 2, new Action('play', ['card' => '7C'])))->toBeFalse()
        ->and((new BlotEngine)->isLegal($state, 2, new Action('play', ['card' => 'JC'])))->toBeTrue();
});

it('lets any card follow when the suit is missing in no-trump', function () {
    $state = blotContract(HANDS, 'N');
    $state['hands'] = [['AS'], ['9C', 'JH'], ['7C'], ['QD']];
    $state = blotAct($state, 'play', ['card' => 'AS']);

    expect(cardsOf($state))->toBe(['9C', 'JH']);
});

// ── Bazar ─────────────────────────────────────────────────────────────────────────────────────────

it('shows the deal before the bazar opens: nobody may act and no clock runs', function () {
    $engine = new BlotEngine;
    $state = $engine->initialState(new GameSetup(4), new SecureRandom);

    expect($state['phase'])->toBe('dealing')
        ->and($engine->seatsToAct($state))->toBe([])
        ->and($engine->legalActions($state, ($state['dealer'] + 1) % 4))->toBe([])
        ->and($engine->pauseMs($state))->toBe(3400)
        ->and($engine->viewFor($state, 0))->not->toHaveKey('deal_ms');

    $state = $engine->resume($state, new SecureRandom)->state;
    expect($state['phase'])->toBe('bidding')->and($engine->seatsToAct($state))->toBe([($state['dealer'] + 1) % 4]);
});

it('deals again, shown first, after four passes and after a deal is over', function () {
    $engine = new BlotEngine;
    $state = blot();
    for ($i = 0; $i < 4; $i++) {
        $state = blotAct($state, 'pass');
    }
    expect($state['phase'])->toBe('dealing');

    $over = blotLastTrick(blotContract(HANDS, 'S', 10), ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);
    $next = $engine->resume($over, new SecureRandom)->state;
    expect($next['phase'])->toBe('dealing')->and($next['hand_no'])->toBe(2);
});

it('opens the bidding left of the dealer with bids from 8, kaput and pass', function () {
    $state = (new BlotEngine)->initialState(new GameSetup(4), new SecureRandom);
    $state = (new BlotEngine)->resume($state, new SecureRandom)->state;
    $first = ($state['dealer'] + 1) % 4;

    expect(array_map('count', $state['hands']))->toBe([8, 8, 8, 8])
        ->and(array_unique(array_merge(...$state['hands'])))->toHaveCount(32)
        ->and((new BlotEngine)->seatsToAct($state))->toBe([$first])
        ->and((new BlotEngine)->legalActions($state, $first)[0]->toArray())->toBe(['type' => 'bid', 'max' => BlotEngine::MAX_BID, 'min' => 8])
        ->and(blotTypes($state, $first))->toBe(['bid', 'kaput', 'kaput', 'kaput', 'kaput', 'kaput', 'pass']);
});

it('takes only higher bids with a suit or no-trump, from anyone including a partner', function () {
    $engine = new BlotEngine;
    $state = blot();
    expect($engine->isLegal($state, 0, new Action('bid', ['value' => 7, 'suit' => 'S'])))->toBeFalse()
        ->and($engine->isLegal($state, 0, new Action('bid', ['value' => 81, 'suit' => 'S'])))->toBeFalse()
        ->and($engine->isLegal($state, 0, new Action('bid', ['value' => 80, 'suit' => 'S'])))->toBeTrue()
        ->and($engine->isLegal($state, 0, new Action('bid', ['value' => 9, 'suit' => 'X'])))->toBeFalse()
        ->and($engine->isLegal($state, 0, new Action('bid', ['value' => '9', 'suit' => 'S'])))->toBeFalse()
        ->and($engine->isLegal($state, 0, new Action('bid', ['value' => 9, 'suit' => 'N'])))->toBeTrue();

    $state = blotAct($state, 'bid', ['value' => 9, 'suit' => 'N']);
    expect($state['contract'])->toMatchArray(['seat' => 0, 'team' => 0, 'value' => 9, 'suit' => null, 'kaput' => false])
        ->and(fn () => blotAct($state, 'bid', ['value' => 9, 'suit' => 'H']))->toThrow(IllegalAction::class);
    $state = blotAct(blotAct($state, 'pass'), 'bid', ['value' => 11, 'suit' => 'S']);   // the partner raises
    expect($state['contract'])->toMatchArray(['seat' => 2, 'team' => 0, 'value' => 11]);
});

it('never starts on the others\' passes alone: the bazar comes back to the bidder, who may raise or say OK', function () {
    $state = blotAct(blot(), 'bid', ['value' => 8, 'suit' => 'H']);   // seat 0: "Heart 8"
    $state = blotAct(blotAct(blotAct($state, 'pass'), 'pass'), 'pass');   // seats 1, 2, 3: "OK"

    // Still the bazar, and seat 0's turn, with its controls: a higher bid or OK.
    expect($state['phase'])->toBe('bidding')
        ->and($state['to_act'])->toBe(0)
        ->and(blotTypes($state))->toContain('bid', 'kaput', 'pass')
        ->and((new BlotEngine)->isLegal($state, 0, new Action('bid', ['value' => 10, 'suit' => 'H'])))->toBeTrue()
        ->and((new BlotEngine)->isLegal($state, 0, new Action('bid', ['value' => 8, 'suit' => 'S'])))->toBeFalse();   // not lower or equal
});

it('lets the bidder raise after the others passed; then the others answer again before play', function () {
    $state = blotAct(blot(), 'bid', ['value' => 8, 'suit' => 'H']);
    $state = blotAct(blotAct(blotAct($state, 'pass'), 'pass'), 'pass');
    $state = blotAct($state, 'bid', ['value' => 10, 'suit' => 'H']);   // seat 0 changes its bid

    expect($state['contract'])->toMatchArray(['seat' => 0, 'value' => 10, 'suit' => 'H'])
        ->and($state['phase'])->toBe('bidding')->and($state['to_act'])->toBe(1);

    $state = blotAct(blotAct(blotAct($state, 'pass'), 'pass'), 'pass');
    expect($state['phase'])->toBe('bidding')->and($state['to_act'])->toBe(0);
});

it('starts play only on the bidder\'s own OK', function () {
    $state = blotAct(blot(), 'bid', ['value' => 8, 'suit' => 'H']);
    $state = blotAct(blotAct(blotAct(blotAct($state, 'pass'), 'pass'), 'pass'), 'pass');   // the fourth: the bidder's OK

    expect($state['phase'])->toBe('playing')
        ->and($state['contract'])->toMatchArray(['seat' => 0, 'value' => 8, 'suit' => 'H']);
});

it('gives the bazar back to whoever bid last, not to its opener', function () {
    $state = blotAct(blot(), 'bid', ['value' => 8, 'suit' => 'H']);   // seat 0
    $state = blotAct($state, 'bid', ['value' => 9, 'suit' => 'S']);   // seat 1 outbids
    $state = blotAct(blotAct(blotAct($state, 'pass'), 'pass'), 'pass');   // seats 2, 3, 0

    expect($state['phase'])->toBe('bidding')->and($state['to_act'])->toBe(1);
    expect(blotAct($state, 'pass')['phase'])->toBe('playing');
});

it('has AI players confirm or raise their own bid the same way, and the deal goes on', function () {
    $engine = new BlotEngine;
    $state = blotAct(blot(), 'bid', ['value' => 8, 'suit' => 'H']);
    $state = blotAct(blotAct(blotAct($state, 'pass'), 'pass'), 'pass');
    $action = (new BlotBot)->chooseAction($engine->viewFor($state, 0), $engine->legalActions($state, 0), BotDifficulty::Hard, new SecureRandom);

    expect($engine->isLegal($state, 0, $action))->toBeTrue()
        ->and($action->type)->toBeIn(['pass', 'bid', 'kaput']);
});

it('takes number bids above 24, and a kaput over any number', function () {
    $engine = new BlotEngine;
    $state = blotAct(blot(), 'bid', ['value' => 24, 'suit' => 'H']);
    expect($engine->isLegal($state, 1, new Action('bid', ['value' => 25, 'suit' => 'S'])))->toBeTrue();

    $state = blotAct($state, 'bid', ['value' => 30, 'suit' => 'S']);   // seat 1 goes on to 30
    expect($state['contract'])->toMatchArray(['seat' => 1, 'value' => 30, 'kaput' => false])
        ->and($engine->isLegal($state, 2, new Action('bid', ['value' => 30, 'suit' => 'H'])))->toBeFalse()
        ->and(blotTypes($state, 2))->toBe(['bid', 'kaput', 'kaput', 'kaput', 'kaput', 'kaput', 'pass', 'contra']);

    // Kaput is its own bid, not a number, and still beats the 30.
    $state = blotAct($state, 'kaput', ['suit' => 'H', 'value' => 25]);
    expect($state['contract'])->toMatchArray(['seat' => 2, 'team' => 0, 'value' => BlotEngine::KAPUT, 'kaput' => true, 'suit' => 'H']);
});

it('offers only kaput over an 80, the top number', function () {
    $state = blotAct(blot(), 'bid', ['value' => 80, 'suit' => 'C']);

    expect(blotTypes($state))->toBe(['kaput', 'kaput', 'kaput', 'kaput', 'kaput', 'pass', 'contra']);
});

it('takes after a kaput only another kaput, a pass or a contra', function () {
    $state = blotAct(blot(), 'kaput', ['suit' => 'D', 'value' => 25]);

    expect($state['contract'])->toMatchArray(['value' => 25, 'kaput' => true, 'suit' => 'D'])
        ->and(blotTypes($state))->toBe(['kaput', 'kaput', 'kaput', 'kaput', 'kaput', 'pass', 'contra'])
        ->and(fn () => blotAct($state, 'bid', ['value' => 26, 'suit' => 'S']))->toThrow(IllegalAction::class);

    $state = blotAct($state, 'kaput', ['suit' => 'N', 'value' => 26]);   // seat 1 over it
    expect($state['contract'])->toMatchArray(['seat' => 1, 'team' => 1, 'value' => 26, 'kaput' => true, 'suit' => null]);
});

it('ends the bidding with a contra, leaving the contract pair recontra or pass', function () {
    $state = blotAct(blot(), 'bid', ['value' => 8, 'suit' => 'S']);
    // Only opponents can contra; the partner (seat 2) can't.
    expect(blotTypes($state, 1))->toContain('contra');
    $passed = blotAct($state, 'pass');
    expect(blotTypes($passed, 2))->not->toContain('contra');

    $state = blotAct($state, 'contra');
    expect($state['phase'])->toBe('answer')
        ->and($state['contract']['doubled'])->toBe(1)
        ->and($state['to_act'])->toBe(2)
        ->and(blotTypes($state))->toBe(['recontra', 'pass']);
});

it('lets either player of the contract pair say Sur, in turn, and only them', function () {
    $engine = new BlotEngine;
    $state = blotAct(blotAct(blot(), 'bid', ['value' => 8, 'suit' => 'S']), 'contra');   // seat 0 bids, seat 1 Quansh
    expect($state['to_act'])->toBe(2)
        // Opponents can't say Sur, and nobody can bid any more.
        ->and($engine->legalActions($state, 1))->toBe([])
        ->and($engine->isLegal($state, 3, new Action('recontra')))->toBeFalse()
        ->and($engine->isLegal($state, 2, new Action('bid', ['value' => 9, 'suit' => 'S'])))->toBeFalse();

    // The partner passes: the bidder (seat 0) may still say Sur.
    $state = blotAct($state, 'pass');
    expect($state['phase'])->toBe('answer')->and($state['to_act'])->toBe(0)->and(blotTypes($state))->toBe(['recontra', 'pass']);
    $sur = blotAct($state, 'recontra');
    expect($sur['phase'])->toBe('playing')->and($sur['contract']['doubled'])->toBe(2)
        // Sur can't be said twice.
        ->and(blotTypes($sur))->not->toContain('recontra');

    // Both pass: the contract is played with Quansh (×2).
    $both = blotAct($state, 'pass');
    expect($both['phase'])->toBe('playing')->and($both['contract']['doubled'])->toBe(1);
});

it('plays a contra\'d and a recontra\'d contract', function () {
    $contra = blotContract(HANDS, 'S', 8, doubled: 1);
    expect($contra['phase'])->toBe('playing')->and($contra['contract']['doubled'])->toBe(1);

    $recontra = blotContract(HANDS, 'S', 8, doubled: 2);
    expect($recontra['phase'])->toBe('playing')->and($recontra['contract']['doubled'])->toBe(2);

    // After a contra nobody bids higher.
    $state = blotAct(blotAct(blot(), 'bid', ['value' => 8, 'suit' => 'S']), 'contra');
    expect(blotTypes($state))->toBe(['recontra', 'pass']);
});

it('redeals with the next dealer when everyone passes, and plays after three passes', function () {
    $state = blot();
    for ($i = 0; $i < 4; $i++) {
        $state = blotAct($state, 'pass');
    }
    expect($state['dealer'])->toBe(0)->and($state['hand_no'])->toBe(2)->and($state['to_act'])->toBe(1)->and($state['phase'])->toBe('dealing');

    $state = blotContract(HANDS, 'H');
    expect($state['phase'])->toBe('playing')->and($state['to_act'])->toBe(0)->and($state['belote'])->toBe(0);
});

// ── Declarations ──────────────────────────────────────────────────────────────────────────────────

it('finds terz, 50, 100 and four of a kind from the real cards', function () {
    $hand = ['7S', '8S', '9S', 'JD', 'QD', 'KD', 'AD', 'JH', 'JC', 'JS'];
    $found = BlotCards::declarations($hand, 'H');

    expect(array_column($found, 'points', 'kind'))->toBe(['terz' => 20, 'fifty' => 50, 'carre' => 200])
        ->and(BlotCards::declarations(['9H', 'TH', 'JH', 'QH', 'KH', 'AH'], 'S'))->toHaveCount(1)
        ->and(BlotCards::declarations(['9H', 'TH', 'JH', 'QH', 'KH', 'AH'], 'S')[0]['points'])->toBe(100)
        // Not a terz: a gap, or three cards of different suits.
        ->and(BlotCards::declarations(['7S', '8S', 'TS'], 'H'))->toBe([])
        ->and(BlotCards::declarations(['7S', '8H', '9S'], 'H'))->toBe([])
        ->and(BlotCards::declarations(['7H', '7S', '7D', '7C'], 'H'))->toBe([]);
});

it('values four of a kind by the kind of game', function () {
    $four = fn (string $rank, ?string $trump) => BlotCards::declarations(["{$rank}S", "{$rank}H", "{$rank}D", "{$rank}C"], $trump)[0]['points'] ?? 0;

    expect([$four('J', 'H'), $four('9', 'H'), $four('A', 'H'), $four('T', 'H'), $four('K', 'H'), $four('Q', 'H'), $four('8', 'H')])
        ->toBe([200, 140, 110, 100, 100, 100, 0])
        ->and([$four('A', null), $four('J', null), $four('T', null), $four('9', null)])->toBe([190, 100, 100, 0]);
});

it('lets a player declare only their own combinations, once each, before their first card', function () {
    $engine = new BlotEngine;
    $state = blotContract([
        ['7S', '8S', '9S', 'AH', 'KD', 'QC', 'TC', '7C'],
        ['AS', 'TS', 'KS', 'QS', 'JD', '9D', '8D', '7D'],
        ['JH', '9H', 'TH', 'KH', 'QH', 'AD', 'TD', 'JC'],
        ['8H', '7H', 'JS', 'QD', 'AC', 'KC', '9C', '8C'],
    ], 'H');

    expect(blotTypes($state))->toContain('declare')
        ->and($engine->viewFor($state, 0)['my_declarations'][0])->toMatchArray(['kind' => 'terz', 'points' => 20, 'declared' => false]);
    // A declaration that isn't in the hand (another seat's index or none) can't be made.
    expect(fn () => blotAct($state, 'declare', ['index' => 1]))->toThrow(IllegalAction::class);

    $state = blotAct($state, 'declare', ['index' => 0]);
    expect($state['declared'][0])->toHaveCount(1)
        ->and(blotTypes($state))->not->toContain('declare')
        ->and(fn () => blotAct($state, 'declare', ['index' => 0]))->toThrow(IllegalAction::class);

    // Seat 1 plays without declaring its 50: the chance is gone.
    $state = blotAct($state, 'play', ['card' => '7S']);
    expect(blotTypes($state))->toContain('declare');
    $state = blotAct($state, 'play', ['card' => 'AS']);
    expect($state['declared'][1])->toBe([])
        ->and(blotTypes($state))->toContain('declare');   // seat 2 still may
});

it('shows a declaration\'s exact cards to every player as soon as it is announced, and no other card', function () {
    $engine = new BlotEngine;
    $state = blotContract([
        ['7S', '8S', '9S', 'AH', 'KD', 'QC', 'TC', '7C'],
        ['AS', 'TS', 'KS', 'QS', 'JD', '9D', '8D', '7D'],
        ['JH', '9H', 'TH', 'KH', 'QH', 'AD', 'TD', 'JC'],
        ['8H', '7H', 'JS', 'QD', 'AC', 'KC', '9C', '8C'],
    ], 'H');
    $transition = $engine->apply($state, 0, new Action('declare', ['index' => 0]), new SecureRandom);
    $state = $transition->state;

    expect($transition->events[0])->toBe(['type' => 'declare', 'seat' => 0, 'kind' => 'terz', 'points' => 20, 'cards' => ['7S', '8S', '9S']]);
    foreach ([0, 1, 2, 3, null] as $seat) {
        $view = $engine->viewFor($state, $seat);
        expect($view['declared'][0])->toBe([['kind' => 'terz', 'points' => 20, 'cards' => ['7S', '8S', '9S']]])
            ->and($view)->not->toHaveKeys(['hands', 'available']);
        if ($seat !== 0) {
            // Nothing else from seat 0's hand.
            foreach (['AH', 'KD', 'QC', 'TC', '7C'] as $card) {
                expect(json_encode($view))->not->toContain("\"{$card}\"");
            }
        }
    }
    // Seat 1 hasn't declared its 50: nobody but seat 1 sees those cards.
    expect(json_encode($engine->viewFor($state, 2)))->not->toContain('"KS"');
});

it('keeps blot secret until its holder plays the first of the king and queen', function () {
    $engine = new BlotEngine;
    $state = blotContract(HANDS, 'H');   // seat 0 holds K♥ and Q♥

    expect($engine->viewFor($state, 1)['belote'])->toBeNull()
        ->and($engine->viewFor($state, 0)['belote'])->toBe(0);
    $state['hands'][0] = array_values(array_diff($state['hands'][0], ['KH']));
    expect($engine->viewFor($state, 1)['belote'])->toBe(0);
});

it('calls Blot on the first of the trump king and queen and Reblot on the second', function () {
    $engine = new BlotEngine;
    $state = blotContract(HANDS, 'H');
    $state['hands'] = [['KH', 'QH'], ['AS', 'KS'], ['AD', 'KD'], ['AC', 'KC']];
    $state['played_first'] = [true, true, true, true];

    $first = $engine->apply($state, 0, new Action('play', ['card' => 'QH']), new SecureRandom);
    expect($first->events[1])->toBe(['type' => 'blot', 'seat' => 0, 'card' => 'QH']);
    $state = blotAct(blotAct(blotAct($first->state, 'play', ['card' => 'AS']), 'play', ['card' => 'AD']), 'play', ['card' => 'AC']);

    $second = $engine->apply($state, 0, new Action('play', ['card' => 'KH']), new SecureRandom);
    expect($second->events[1])->toBe(['type' => 'reblot', 'seat' => 0, 'card' => 'KH'])
        ->and(array_column(array_filter($second->state['log'], fn ($e) => in_array($e['type'], ['blot', 'reblot'], true)), 'type'))->toBe(['blot', 'reblot']);
});

it('logs chakhel only when a player trumps a trick of another suit', function () {
    $state = blotContract(HANDS, 'H');
    $state['hands'] = [['AS', '7D'], ['9H', '8D'], ['KS', '9D'], ['7H', 'JD']];
    $state['played_first'] = [true, true, true, true];
    $state = blotAct($state, 'play', ['card' => 'AS']);
    $state = blotAct($state, 'play', ['card' => '9H']);   // seat 1 has no spades: trumps

    $chakhel = array_values(array_filter($state['log'], fn ($e) => $e['type'] === 'chakhel'));
    expect($chakhel)->toBe([['type' => 'chakhel', 'seat' => 1, 'card' => '9H']]);

    // Leading a trump is not chakhel.
    $lead = blotContract(HANDS, 'H');
    $lead = blotAct($lead, 'play', ['card' => 'JH']);
    expect(array_filter($lead['log'], fn ($e) => $e['type'] === 'chakhel'))->toBe([]);
});

it('logs the bazar, who opened it, the contract, tricks and the last trick for everyone', function () {
    $engine = new BlotEngine;
    $state = blot();
    $state['hands'] = HANDS;
    $state = blotAct($state, 'pass');                                         // seat 0
    $state = blotAct($state, 'bid', ['value' => 9, 'suit' => 'S']);           // seat 1 opens
    $state = blotAct($state, 'bid', ['value' => 10, 'suit' => 'N']);          // seat 2
    $state = blotAct($state, 'contra');                                       // seat 3: Quansh
    $state = blotAct($state, 'recontra');                                     // seat 0: Sur

    expect($state['opener'])->toBe(1)
        ->and(array_column($state['log'], 'type'))->toBe(['pass', 'bid', 'bid', 'contra', 'recontra', 'contract'])
        ->and(end($state['log']))->toMatchArray(['type' => 'contract', 'seat' => 2, 'value' => 10, 'suit' => null, 'doubled' => 2]);

    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);
    $trick = array_values(array_filter($state['log'], fn ($e) => $e['type'] === 'trick'));
    expect(end($trick))->toMatchArray(['seat' => 0, 'last' => true])
        ->and(end($state['log'])['type'])->toBe('hand_over')
        ->and($engine->viewFor($state, 3)['log'])->toBe($state['log']);
});

it('keeps no hidden card in the log', function () {
    $engine = new BlotEngine;
    $state = blotContract(HANDS, 'H');
    $state = blotAct($state, 'play', ['card' => 'JH']);
    $log = json_encode($engine->viewFor($state, 1)['log']);

    foreach (['9H', 'AH', 'TH', 'KH', 'QH', '8H', '7H'] as $card) {
        expect($log)->not->toContain("\"{$card}\"");
    }
});

it('starts every deal with an empty log', function () {
    $state = blotContract(HANDS, 'S', 10);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);
    $next = (new BlotEngine)->resume($state, new SecureRandom)->state;

    expect($next['log'])->toBe([])->and($next['opener'])->toBeNull();
});

it('gives blot to the winners of a doubled deal, whoever held it', function (int $value, int $holder, array $scored) {
    // Team 0 takes 124 card points under a Quansh.
    $state = blotContract(HANDS, 'S', $value, doubled: 1);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2], belote: $holder);

    expect($state['last_hand']['scored'])->toBe($scored);
})->with([
    'made, the defenders held it' => [8, 1, [8 * 2 + 16 + 2, 0]],
    'failed, the bidders held it' => [16, 0, [0, 16 * 2 + 16 + 2]],
]);

it('takes a kaput over a kaput only with the next number, up to the top', function () {
    $engine = new BlotEngine;
    $state = blotAct(blot(), 'kaput', ['suit' => 'D', 'value' => 25]);
    expect($engine->isLegal($state, 1, new Action('kaput', ['suit' => 'S', 'value' => 25])))->toBeFalse()
        ->and($engine->isLegal($state, 1, new Action('kaput', ['suit' => 'S', 'value' => 26])))->toBeTrue();

    $state['contract']['value'] = BlotEngine::MAX_BID;
    expect(blotTypes($state))->toBe(['pass', 'contra']);
});

it('counts only the declarations of the pair with the best one', function (array $mine, array $theirs, int $winner) {
    $state = blotContract(HANDS, 'S', 8);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2], [$mine, $theirs, [], []]);

    $counted = array_values(array_unique(array_map(fn ($d) => $d['seat'] % 2, array_filter($state['last_hand']['declarations'], fn ($d) => $d['counted']))));
    expect($counted)->toBe([$winner]);
})->with([
    '50 beats terz' => [[decl(['7H', '8H', '9H'], 'S')], [decl(['7C', '8C', '9C', 'TC'], 'S')], 1],
    'four of a kind beats a 100' => [[decl(['QH', 'QS', 'QD', 'QC'], 'S')], [decl(['8C', '9C', 'TC', 'JC', 'QC'], 'S')], 0],
    'the higher top card' => [[decl(['8H', '9H', 'TH'], 'S')], [decl(['7C', '8C', '9C'], 'S')], 0],
    'the trump sequence' => [[decl(['8H', '9H', 'TH'], 'S')], [decl(['8S', '9S', 'TS'], 'S')], 1],
    'equal: the first from the dealer\'s left' => [[decl(['8H', '9H', 'TH'], 'S')], [decl(['8C', '9C', 'TC'], 'S')], 0],
    'jacks beat nines' => [[decl(['9H', '9S', '9D', '9C'], 'S')], [decl(['JH', 'JS', 'JD', 'JC'], 'S')], 1],
]);

it('gives blot to its holder\'s pair whatever happens to the contract', function () {
    $state = blotContract(HANDS, 'S', 16);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2], belote: 1);

    // Team 0 fails its 16; team 1 holds blot.
    expect($state['last_hand']['made'])->toBeFalse()
        ->and($state['last_hand']['belote_sai'])->toBe([0, 2])
        ->and($state['last_hand']['scored'])->toBe([0, 16 + 16 + 2]);
});

// ── Scoring a deal ────────────────────────────────────────────────────────────────────────────────

it('scores a made contract: bid + 16 less the defenders\' sai, the defenders their sai', function () {
    $state = blotContract(HANDS, 'S', 10);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);

    // Team 0 takes the last trick: 124 card points; defenders 38 → 4 sai.
    expect($state['last_hand'])->toMatchArray(['made' => true, 'card_points' => [124, 38], 'card_sai' => [12, 4], 'bid_sai' => 10, 'scored' => [22, 4], 'totals' => [22, 4]])
        ->and($state['phase'])->toBe('over')
        ->and($state['result'])->toBeNull();
});

it('counts the bidders\' declarations towards the contract and the score', function () {
    $terz = decl(['7H', '8H', '9H'], 'S');
    $state = blotContract(HANDS, 'S', 13);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [90, 48], [5, 2], [[$terz], [], [], []]);

    // 114 card points + 20 = 134 ≥ 130.
    expect($state['last_hand'])->toMatchArray(['made' => true, 'declaration_sai' => [2, 0], 'scored' => [13 + 16 - 5 + 2, 5]]);
});

it('gives everything to the defenders when the contract fails', function () {
    $state = blotContract(HANDS, 'S', 16);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2], [[], [decl(['7C', '8C', '9C'], 'S')], [], []]);

    expect($state['last_hand'])->toMatchArray(['made' => false, 'scored' => [0, 16 + 16 + 2]])
        ->and($state['scores'])->toBe([0, 34]);
});

it('multiplies the bid for contra, recontra and no-trump', function (string $suit, int $doubled, bool $made, array $scored) {
    $state = blotContract(HANDS, $suit, $made ? 8 : 16, $doubled);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);

    expect($state['last_hand']['scored'])->toBe($scored);
})->with([
    'contra, made: everything to the bidders' => ['S', 1, true, [8 * 2 + 16, 0]],
    'recontra, made' => ['S', 2, true, [8 * 4 + 16, 0]],
    'contra, failed' => ['S', 1, false, [0, 16 * 2 + 16]],
    'recontra, failed' => ['S', 2, false, [0, 16 * 4 + 16]],
    'no-trump, made' => ['N', 0, true, [8 * 2 + 16 - 4, 4]],
    'no-trump contra, made' => ['N', 1, true, [8 * 3 + 16, 0]],
    'no-trump recontra, failed' => ['N', 2, false, [0, 16 * 5 + 16]],
]);

it('counts 25 for taking every trick', function () {
    $state = blotContract(HANDS, 'S', 8);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [138, 0], [7, 0]);

    expect($state['last_hand'])->toMatchArray(['made' => true, 'kaput' => true, 'scored' => [8 + 25, 0]]);
});

it('scores a kaput contract: all eight tricks, or the defenders take 25 + 16', function () {
    $made = blotContract(HANDS, 'S', 'kaput');
    $made = blotLastTrick($made, ['AD', '8D', '7D', 'QD'], [138, 0], [7, 0]);
    expect($made['last_hand'])->toMatchArray(['made' => true, 'scored' => [25 + 25, 0]])
        ->and($made['result'])->toBeNull();

    $failed = blotContract(HANDS, 'S', 'kaput');
    $failed = blotLastTrick($failed, ['8D', 'AD', '7D', 'QD'], [138, 0], [7, 0]);
    expect($failed['last_hand'])->toMatchArray(['made' => false, 'scored' => [0, 25 + 16]]);
});

it('stops a kaput as soon as the defenders take a trick — Kaput didn\'t happen', function () {
    $engine = new BlotEngine;
    $state = blotContract(HANDS, 'N', 'kaput');   // Boy kaput by seat 0
    $state['hands'] = [['AS', 'KS'], ['7S', 'AH'], ['8S', 'KH'], ['TS', 'QH']];
    $state['tricks'] = [6, 0];
    $state['points'] = [120, 0];
    $state['played_first'] = [true, true, true, true];
    $state = blotAct(blotAct(blotAct($state, 'play', ['card' => 'KS']), 'play', ['card' => '7S']), 'play', ['card' => '8S']);
    $state = blotAct($state, 'play', ['card' => 'TS']);   // seat 3 (a defender) takes the trick with the 10

    expect($state['phase'])->toBe('over')
        ->and(array_column($state['log'], 'type'))->toContain('kaput_failed')
        // Kaput 25 × 2 (Boy) + 16 to the defenders; the deal's last trick was never played.
        ->and($state['last_hand'])->toMatchArray(['made' => false, 'stopped_early' => true, 'scored' => [0, 25 * 2 + 16]])
        ->and($engine->outcome($state))->toBeNull()
        ->and($engine->pauseMs($state))->toBe(6000);
    $next = $engine->resume($state, new SecureRandom)->state;
    expect($next['hand_no'])->toBe(2)->and($next['phase'])->toBe('dealing');
});

it('doesn\'t call it Tars kaput when a kaput is lost on the very first trick', function () {
    $state = blotContract(HANDS, 'S', 'kaput');
    $state['hands'] = [['7D', '7C'], ['AD', '8C'], ['8D', '9C'], ['9D', 'TC']];
    $state['belote'] = null;
    $state['played_first'] = [true, true, true, true];
    foreach (range(1, 4) as $_) {
        $state = blotAct($state, 'play', ['card' => $state['hands'][$state['to_act']][0]]);
    }

    expect($state['last_hand'])->toMatchArray(['made' => false, 'stopped_early' => true, 'scored' => [0, 25 + 16]])
        ->and($state['result'])->toBeNull();
});

it('plays a kaput on while the bidders keep taking every trick', function () {
    $state = blotContract(HANDS, 'S', 'kaput');
    $state['hands'] = [['AD', 'AC'], ['8D', '8C'], ['9D', '9C'], ['7D', '7C']];
    $state['played_first'] = [true, true, true, true];
    foreach (range(1, 4) as $_) {
        $state = blotAct($state, 'play', ['card' => $state['hands'][$state['to_act']][0]]);
    }

    expect($state['phase'])->toBe('playing')->and($state['tricks'])->toBe([1, 0]);
});

it('ends the match when the bidders take no trick, against them', function () {
    $state = blotContract(HANDS, 'S', 8);
    $state = blotLastTrick($state, ['8D', 'AD', '7D', 'QD'], [0, 138], [0, 7]);

    expect($state['last_hand']['scored'])->toBe([0, 8 + 25])
        ->and((new BlotEngine)->outcome($state)?->winners)->toBe([1, 3])
        ->and((new BlotEngine)->outcome($state)?->reason)->toBe('reverse_kaput');
});

it('ends the match when a contra\'d kaput is made', function () {
    $state = blotContract(HANDS, 'S', 'kaput', doubled: 1);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [138, 0], [7, 0]);

    expect((new BlotEngine)->outcome($state)?->winners)->toBe([0, 2])
        ->and((new BlotEngine)->outcome($state)?->reason)->toBe('kaput_contra');
});

// ── The match ─────────────────────────────────────────────────────────────────────────────────────

it('never ends the match after the first deal, even the biggest one', function () {
    // Recontra'd no-trump 24, failed: 24 × 5 + 16 = 136 sai for the defenders — far from 301.
    $state = blotContract(HANDS, 'N', 24, doubled: 2);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);

    expect($state['scores'])->toBe([0, 136])
        ->and((new BlotEngine)->outcome($state))->toBeNull()
        ->and((new BlotEngine)->pauseMs($state))->toBe(6000);
});

it('adds the deals up and starts the next one with the next dealer', function () {
    $engine = new BlotEngine;
    $state = blotContract(HANDS, 'S', 10);
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);
    $next = $engine->resume($state, new SecureRandom)->state;

    expect($next['scores'])->toBe([22, 4])
        ->and($next['hand_no'])->toBe(2)
        ->and($next['dealer'])->toBe(0)
        ->and($next['phase'])->toBe('dealing')
        ->and($next['contract'])->toBeNull()
        ->and($next['declared'])->toBe([[], [], [], []]);
});

it('ends at the target with the higher score, and plays on through a tie', function () {
    $engine = new BlotEngine;
    $state = blotContract(HANDS, 'S', 10);
    $state['scores'] = [285, 290];
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);
    // 285 + 22 = 307 against 290 + 4 = 294.
    expect($engine->outcome($state)?->winners)->toBe([0, 2])
        ->and($engine->outcome($state)?->scores)->toBe([307, 294, 307, 294]);

    $tie = blotContract(HANDS, 'S', 10);
    $tie['scores'] = [285, 303];
    $tie = blotLastTrick($tie, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);
    expect($tie['scores'])->toBe([307, 307])->and($engine->outcome($tie))->toBeNull();

    $short = blotContract(HANDS, 'S', 10);
    $short['scores'] = [100, 290];
    $short = blotLastTrick($short, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);
    // Team 1 reaches 294 < 301: the match goes on.
    expect($engine->outcome($short))->toBeNull();
});

it('never lets a pair win the match by failing its own contract, even when its blot reaches the target', function () {
    // Team 0 fails its 16 but holds blot: 299 + 2 = 301 against 0 + 32. The match goes on (reblot.am).
    $state = blotContract(HANDS, 'S', 16);
    $state['scores'] = [299, 0];
    $on = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2], belote: 0);
    expect($on['scores'])->toBe([301, 32])->and((new BlotEngine)->outcome($on))->toBeNull();

    // With the opponents ahead after the failed deal, they win it.
    $state['scores'] = [299, 290];
    $lost = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2], belote: 0);
    expect((new BlotEngine)->outcome($lost)?->winners)->toBe([1, 3]);
});

it('lets the target be set per table', function () {
    $state = blotContract(HANDS, 'S', 10);
    $state['target'] = 101;
    $state['scores'] = [80, 0];
    $state = blotLastTrick($state, ['AD', '8D', '7D', 'QD'], [100, 38], [5, 2]);

    expect((new BlotEngine)->outcome($state)?->winners)->toBe([0, 2]);
});

// ── Other ─────────────────────────────────────────────────────────────────────────────────────────

it('knows the partnerships', function () {
    expect((new BlotEngine)->teamOf(0, 4))->toBe([0, 2])->and((new BlotEngine)->teamOf(3, 4))->toBe([1, 3]);
});

it('passes or plays a playable card for a player who runs out of time', function () {
    $engine = new BlotEngine;
    expect($engine->timeoutAction(blot(), 0)->type)->toBe('pass');

    $state = blotContract(HANDS, 'H');
    expect($engine->isLegal($state, 0, $engine->timeoutAction($state, 0)))->toBeTrue();
});

it('lets bots of every difficulty play whole matches over many deals', function (BotDifficulty $difficulty) {
    $engine = new BlotEngine;
    $bot = new BlotBot;
    $random = new SecureRandom;
    $state = $engine->initialState(new GameSetup(4, ['target' => 301]), $random);

    for ($step = 0; $step < 20000 && $engine->outcome($state) === null; $step++) {
        if ($engine->pauseMs($state) !== null) {
            $state = $engine->resume($state, $random)->state;

            continue;
        }
        $seat = $engine->seatsToAct($state)[0];
        $action = $bot->chooseAction($engine->viewFor($state, $seat), $engine->legalActions($state, $seat), $difficulty, $random);
        expect($engine->isLegal($state, $seat, $action))->toBeTrue();
        $state = $engine->apply($state, $seat, $action, $random)->state;
    }

    $outcome = $engine->outcome($state);
    expect($outcome)->not->toBeNull();
    if ($outcome->reason === 'target_reached') {
        expect($state['hand_no'])->toBeGreaterThan(1)
            ->and(max($state['scores']))->toBeGreaterThanOrEqual(301);
    }
})->with([BotDifficulty::Easy, BotDifficulty::Medium, BotDifficulty::Hard]);
