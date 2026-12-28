<?php

namespace App\Games\Blot\Bot;

use App\Gameplay\Engine\Action;
use App\Gameplay\Random\RandomSource;
use App\Games\Blot\Engine\BlotEngine;

/**
 * Bids by expected result, not by fixed rules. It deals the cards it can't see in ways that fit the bazar so
 * far (DealSampler), and for every bid it may make — and for passing — lets the bazar go on as those four
 * hands would likely speak it (BazarReading::goesOn: opponents outbid it or say Quansh, its partner raises),
 * then scores the contract the bazar ends in with the table's own scoring (BlotEngine::score), from that deal
 * played out with that trump (Simulator). It makes the best bid when it beats passing by a margin.
 */
final class BidPlanner
{
    /** How much better than passing a bid must look (sai). */
    private const MARGIN = 1.0;

    /** Taking the bazar off its partner must look clearly better: less is within the look-ahead's own noise. */
    private const PARTNER_MARGIN = 4.0;

    /**
     * It says what its partner will hear (BazarReading): no bid a hand like its own is read as (almost) never
     * making, and no pass on a hand that is read as (almost) always opening. Without this the look-ahead opened
     * on nothing to disturb the opponents and passed strong hands, and no partner could follow it.
     */
    private const HEARD = 0.05;

    /**
     * A kaput only when nearly every deal takes all eight tricks: the look-ahead plays every seat by the quick
     * card rules, which lose tricks a strong defender wouldn't (the arena saw 1 kaput made in 11 without this).
     */
    private const KAPUT_SURE = 0.9;

    /** Numbers above the lowest legal one worth pricing. */
    private const SPAN = 14;

    /** The raw chance (share of sampled deals) that the last chosen bid is made if it stands: self-play records it. */
    public float $chance = 0.0;

    private readonly DealSampler $sampler;

    private readonly Simulator $simulator;

    private readonly BazarReading $reading;

    /** @var array<string, array{points: array<int, int|float>, tricks: array<int, int|float>, decl: array<int, int|float>, belote: array<int, int|float>}> per deal, trump and pair: what each pair took */
    private array $played = [];

    public function __construct(BlotBot $bot = new BlotBot)
    {
        $this->sampler = new DealSampler;
        $this->simulator = new Simulator($bot);
        $this->reading = new BazarReading;
    }

    /**
     * @param  array<string, mixed>  $view
     * @param  array<string, Action>  $legal  by type (bid is a range, kaput by suit)
     * @param  list<Action>  $actions  all legal actions
     */
    public function choose(array $view, array $legal, array $actions, int $samples, RandomSource $random): Action
    {
        $plan = $this->plan($view, $legal, $actions, $samples, $random);
        $this->chance = $plan['chance'];

        $partners = $view['contract'] !== null && $view['contract']['team'] === (int) $view['seat'] % 2 && (int) $view['contract']['seat'] !== (int) $view['seat'];
        $margin = $partners ? self::PARTNER_MARGIN : self::MARGIN;

        return $plan['best'] !== null && ($plan['opens'] || $plan['value'] >= $plan['pass'] + $margin) ? $plan['best'] : $legal['pass'];
    }

    /**
     * Every option's expected result for the pair (sai): the best bid and its value, and what passing gives.
     *
     * @param  array<string, mixed>  $view
     * @param  array<string, Action>  $legal
     * @param  list<Action>  $actions
     * @return array{best: Action|null, value: float, pass: float, chance: float, opens: bool, options: array<string, float>}
     */
    public function plan(array $view, array $legal, array $actions, int $samples, RandomSource $random): array
    {
        $seat = (int) $view['seat'];
        $team = $seat % 2;
        $kaputs = array_values(array_filter($actions, fn (Action $a) => $a->type === 'kaput'));
        $range = $legal['bid'] ?? null;
        $deals = $this->sampler->samples(new CardMemory($view), $view, $samples, $random);
        $strengths = array_map(fn (array $hands) => array_map(fn (array $hand) => $this->reading->strengths($hand), $hands), $deals);
        $this->played = [];

        // What a contract leads to, on average: if it stands, and as the bazar would likely go on from it.
        $stands = fn (array $contract): float => $this->average($deals, fn (int $n, array $hands) => $this->score($view, $contract, $n, $hands, $team, $random));
        $goesOn = function (?array $contract, int $passes) use ($deals, $strengths, $seat, $team, $view, $random): float {
            return $this->average($deals, function (int $n, array $hands) use ($contract, $passes, $strengths, $seat, $team, $view, $random): float {
                $final = $this->reading->goesOn($contract, ($seat + 1) % 4, $passes, $hands, $strengths[$n], $random);

                return $final === null ? 0.0 : $this->score($view, $final, $n, $hands, $team, $random);
            });
        };
        $pass = (int) ($view['passes'] ?? 0) + 1;
        $passing = $pass >= 4 && $view['contract'] === null ? 0.0 : $goesOn($view['contract'], $pass);

        $holder = $view['contract'] === null ? 'none' : ($view['contract']['team'] === $team ? 'partner' : 'opponents');
        $mine = $this->reading->strengths(array_values($view['hand']));

        $options = [];
        $best = null;
        $bestValue = -INF;
        $chosen = null;
        foreach ($range !== null ? BlotEngine::BID_SUITS : array_map(fn (Action $a) => (string) $a->payload['suit'], $kaputs) as $suit) {
            $contract = ['seat' => $seat, 'team' => $team, 'value' => 0, 'suit' => $suit === 'N' ? null : $suit, 'kaput' => false, 'doubled' => 0];
            $prices = [];
            if ($range !== null) {
                $top = min((int) $range->payload['max'], (int) $range->payload['min'] + self::SPAN);
                foreach (range((int) $range->payload['min'], $top) as $value) {
                    if ($this->reading->bids($mine[$suit], $value, $holder, saidAnyway: false) < self::HEARD) {
                        break;
                    }
                    $prices[] = [new Action('bid', ['suit' => $suit, 'value' => $value]), [...$contract, 'value' => $value]];
                }
            }
            foreach ($kaputs as $kaput) {
                if ($kaput->payload['suit'] === $suit && $this->share($view, $deals, $contract, $random, fn (array $o) => $o['tricks'][$team] === 8) >= self::KAPUT_SURE) {
                    $prices[] = [$kaput, [...$contract, 'value' => (int) $kaput->payload['value'], 'kaput' => true]];
                }
            }
            foreach ($prices as [$action, $said]) {
                // The worse of the two: a bid never counts on the opponents rescuing it by bidding on (measured in
                // the arena: counting on it made the AI bid on nothing), but does count their Quansh.
                $value = min($stands($said), $goesOn($said, 0));
                $options[$action->type.':'.$suit.':'.($action->payload['value'] ?? 'K')] = $value;
                if ($value > $bestValue) {
                    [$best, $bestValue, $chosen] = [$action, $value, $said];
                }
            }
        }
        $chance = $chosen === null ? 0.0 : $this->share($view, $deals, $chosen, $random, fn (array $o) => $chosen['kaput']
            ? $o['tricks'][$team] === 8
            : $o['points'][$team] + $o['decl'][$team] + $o['belote'][$team] >= $chosen['value'] * 10);

        $opens = $holder === 'none' && $this->reading->bids(max($mine), BlotEngine::MIN_BID, $holder) > 1 - self::HEARD;

        return ['best' => $best, 'value' => $bestValue, 'pass' => $passing, 'chance' => $chance, 'opens' => $opens, 'options' => $options];
    }

    /**
     * @param  list<array<int, list<string>>>  $deals
     * @param  callable(int, array<int, list<string>>): float  $value
     */
    private function average(array $deals, callable $value): float
    {
        $total = 0.0;
        foreach ($deals as $n => $hands) {
            $total += $value($n, $hands);
        }

        return $total / count($deals);
    }

    /**
     * The share of the deals whose play-out in $contract passes $test.
     *
     * @param  array<string, mixed>  $view
     * @param  list<array<int, list<string>>>  $deals
     * @param  array<string, mixed>  $contract
     * @param  callable(array<string, mixed>): bool  $test
     */
    private function share(array $view, array $deals, array $contract, RandomSource $random, callable $test): float
    {
        $count = 0;
        foreach ($deals as $n => $hands) {
            $count += $test($this->outcome($view, $contract, $n, $hands, $random)) ? 1 : 0;
        }

        return $count / count($deals);
    }

    /**
     * What $contract is worth to $team on one deal (sai), the match included when the deal ends it.
     *
     * @param  array<string, mixed>  $view
     * @param  array<string, mixed>  $contract
     * @param  array<int, list<string>>  $hands
     */
    private function score(array $view, array $contract, int $n, array $hands, int $team, RandomSource $random): float
    {
        $o = $this->outcome($view, $contract, $n, $hands, $random);
        $bidders = (int) $contract['team'];
        $stopped = $contract['kaput'] && $o['tricks'][$bidders] < 8;
        [$scored, $made, , $noTricks] = BlotEngine::score($contract, $o['points'], $o['tricks'], $o['decl'], $o['belote'], $stopped);
        $value = $scored[$team] - $scored[1 - $team];
        $totals = [$view['scores'][0] + $scored[0], $view['scores'][1] + $scored[1]];
        $winner = match (true) {
            $noTricks => 1 - $bidders,
            $contract['kaput'] && $contract['doubled'] > 0 && $made => $bidders,
            max($totals) >= $view['target'] && $totals[0] !== $totals[1] && ($made || $totals[1 - $bidders] > $totals[$bidders]) => $totals[0] > $totals[1] ? 0 : 1,
            default => null,
        };

        return $value + ($winner === null ? 0 : ($winner === $team ? Simulator::MATCH : -Simulator::MATCH));
    }

    /**
     * What each pair took with this trump and this pair bidding, played out once per deal: the number bid
     * changes only the scoring.
     *
     * @param  array<string, mixed>  $view
     * @param  array<string, mixed>  $contract
     * @param  array<int, list<string>>  $hands
     * @return array{points: array<int, int|float>, tricks: array<int, int|float>, decl: array<int, int|float>, belote: array<int, int|float>}
     */
    private function outcome(array $view, array $contract, int $n, array $hands, RandomSource $random): array
    {
        $trump = $contract['suit'];
        $team = (int) $contract['team'];
        $key = $n.':'.($trump ?? 'N').':'.$team;
        if (isset($this->played[$key])) {
            return $this->played[$key];
        }
        // Four passes on the contract start the play. The bidder is any seat of the pair: play is the same.
        $state = $this->simulator->state($view, $hands);
        $state['contract'] = ['seat' => $team, 'team' => $team, 'value' => BlotEngine::MIN_BID, 'suit' => $trump, 'kaput' => false, 'doubled' => 0];
        [$state['phase'], $state['passes']] = ['bidding', 3];
        $last = $this->simulator->finish($state, $random)['last_hand'];
        $decl = [0, 0];
        foreach ($last['declarations'] as $declaration) {
            if ($declaration['counted']) {
                $decl[$declaration['seat'] % 2] += $declaration['points'];
            }
        }

        return $this->played[$key] = [
            'points' => $last['card_points'],
            'tricks' => $last['tricks'],
            'decl' => $decl,
            'belote' => [$last['belote_sai'][0] * 10, $last['belote_sai'][1] * 10],
        ];
    }
}
