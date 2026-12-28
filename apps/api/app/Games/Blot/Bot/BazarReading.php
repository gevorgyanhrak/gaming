<?php

namespace App\Games\Blot\Bot;

use App\Gameplay\Random\RandomSource;
use App\Games\Blot\Engine\BlotCards;
use App\Games\Blot\Engine\BlotEngine;

/**
 * What the bazar says about hands, and how a bazar is likely to go on. Fitted to the AI's own self-play
 * (docs/games/blot-ai.md, "Reading the bazar"): how often a hand of a given strength (BlotBot::strength)
 * bids, by who holds the contract, and which suit it names. A pass over a partner's contract mostly means
 * "fine with me", so it says much less about the hand than a pass over an opponents' one.
 */
final class BazarReading
{
    /** Who holds the contract => [worth over the lowest number (× 10) at which half the hands bid, spread, share that bids anyway]. */
    private const BIDS = ['none' => [16.0, 4.0, 0.0], 'partner' => [28.0, 15.0, 0.05], 'opponents' => [6.0, 8.0, 0.0]];

    /** How clearly the named suit is the hand's best one, and what Boy (which pays double) gains over a suit. */
    private const SUIT_SPREAD = 4.0;

    private const NO_TRUMP = 5.0;

    /** People don't bid like the AI: nothing the bazar says is ever taken as impossible. */
    private const DOUBT = 0.04;

    /**
     * A hand's strength in every suit and Boy.
     *
     * @param  list<string>  $hand
     * @return array<string, float>
     */
    public function strengths(array $hand): array
    {
        $strengths = [];
        foreach (BlotEngine::BID_SUITS as $suit) {
            $strengths[$suit] = self::worth($hand, $suit);
        }

        return $strengths;
    }

    /**
     * The points a pair takes on average when this hand names $suit (N: Boy): fitted by least squares to
     * 20,000 random deals played out (declarations, blot and the last trick included).
     *
     * @param  list<string>  $hand
     */
    public static function worth(array $hand, string $suit): float
    {
        $ranks = ['S' => '', 'H' => '', 'D' => '', 'C' => ''];
        foreach ($hand as $card) {
            $ranks[$card[1]] .= $card[0];
        }
        $declared = array_sum(array_column(BlotCards::declarations($hand, $suit === 'N' ? null : $suit), 'points'));
        if ($suit === 'N') {
            $worth = 62.9 + $declared;
            $aces = 0;
            foreach ($ranks as $held) {
                [$ace, $ten, $king] = [str_contains($held, 'A'), str_contains($held, 'T'), str_contains($held, 'K')];
                $aces += $ace ? 1 : 0;
                $worth += ($ace ? 14.2 : 0) + ($ten ? 5.4 : 0) + ($king ? 2.4 : 0) + ($ace && $ten ? 1.1 : 0) - ($ace && $ten && $king ? 2.1 : 0);
            }

            return $worth + 0.6 * $aces ** 2;
        }
        $trumps = $ranks[$suit];
        $has = fn (string $rank) => str_contains($trumps, $rank);
        $length = strlen($trumps);
        $worth = 58.3 + 0.9 * $declared + ($has('K') && $has('Q') ? 21.1 : 0)
            + ($has('J') ? 21.8 : 0) + ($has('9') ? 11.4 : 0) + ($has('A') ? 7.8 : 0) + ($has('T') ? 4.7 : 0) + ($has('J') && $has('9') ? 1.4 : 0)
            + ($length >= 2 ? 4.9 : 0) + ($length >= 3 ? 7.7 : 0) + ($length >= 4 ? 9.3 : 0) + ($length >= 5 ? 6.5 : 0) + 11.6 * max(0, $length - 5);
        foreach ($ranks as $side => $held) {
            if ($side === $suit) {
                continue;
            }
            [$ace, $ten] = [str_contains($held, 'A'), str_contains($held, 'T')];
            $worth += ($ace ? 10.0 : 0) + ($ten ? 1.3 : 0) - ($ace && $ten ? 1.6 : 0);
            if ($length > 0) {
                $worth += ['' => 6.9, 1 => 1.3][$held === '' ? '' : strlen($held)] ?? 0;
            }
        }

        return $worth;
    }

    /** The chance a hand of $strength bids at $value, by who holds the contract (none, partner, opponents). */
    public function bids(float $strength, int $value, string $holder, bool $saidAnyway = true): float
    {
        [$half, $spread, $anyway] = self::BIDS[$holder];
        $anyway = $saidAnyway ? $anyway : 0.0;

        return $anyway + (1 - $anyway) / (1 + exp(-($strength - $value * 10 - $half) / $spread));
    }

    /**
     * How well dealt hands fit the bazar so far (the seat's own bids say nothing new).
     *
     * @param  array<int, list<string>>  $hands  as dealt
     * @param  array<string, mixed>  $view
     */
    public function likelihood(array $hands, array $view, bool $readPasses = true): float
    {
        $me = (int) $view['seat'];
        $weight = 1.0;
        $lowest = BlotEngine::MIN_BID;
        $contract = null;
        $strengths = [];
        foreach ($view['bids'] ?? [] as $bid) {
            $who = (int) $bid['seat'];
            $isBid = $bid['type'] === 'bid' || $bid['type'] === 'kaput';
            if ($who !== $me) {
                $holder = $contract === null ? 'none' : ($who % 2 === $contract['seat'] % 2 ? 'partner' : 'opponents');
                if ($isBid) {
                    $strengths[$who] ??= $this->strengths($hands[$who]);
                    $value = $bid['type'] === 'kaput' ? BlotEngine::KAPUT - 5 : (int) $bid['value'];
                    $chance = $this->bids($strengths[$who][$bid['suit']], $value, $holder) * $this->names($strengths[$who], (string) $bid['suit']);
                    $weight *= self::DOUBT + (1 - self::DOUBT) * $chance;
                } elseif ($bid['type'] === 'pass' && $readPasses && ($contract === null || ($contract['seat'] !== $who && $contract['doubled'] === 0))) {
                    // The bidder's "OK" to their own bid, and an answer to a Quansh, tell nothing here.
                    $strengths[$who] ??= $this->strengths($hands[$who]);
                    $weight *= self::DOUBT + (1 - self::DOUBT) * (1 - $this->bids(max($strengths[$who]), $lowest, $holder));
                } elseif ($bid['type'] === 'contra' && $contract !== null && $contract['suit'] !== 'N') {
                    // A Quansh is said holding defence in their trump.
                    $trump = $contract['suit'];
                    $top = count(array_intersect(['J'.$trump, '9'.$trump, 'A'.$trump, 'T'.$trump], $hands[$who]));
                    $weight *= [0.15, 0.4, 0.8, 1.0, 1.0][$top];
                }
            }
            if ($isBid) {
                $lowest = ($bid['type'] === 'kaput' ? BlotEngine::KAPUT : (int) $bid['value']) + 1;
                $contract = ['seat' => $who, 'suit' => (string) $bid['suit'], 'doubled' => 0];
            } elseif ($bid['type'] === 'contra' && $contract !== null) {
                $contract['doubled'] = 1;
            }
        }

        return $weight;
    }

    /**
     * The rest of a bazar as the four hands would likely speak it: each in turn bids the lowest number in its
     * best suit, says Quansh holding the top of the opponents' trump, or passes.
     *
     * @param  array<string, mixed>|null  $contract  team, seat, value, suit (null: Boy), kaput, doubled
     * @param  array<int, list<string>>  $hands
     * @param  array<int, array<string, float>>  $strengths  per seat
     * @return array<string, mixed>|null the final contract (null: everyone passed)
     */
    public function goesOn(?array $contract, int $next, int $passes, array $hands, array $strengths, RandomSource $random): ?array
    {
        for ($steps = 0; $passes < 4 && $steps < 40; $steps++, $next = ($next + 1) % 4) {
            if ($contract !== null && $contract['seat'] === $next) {
                $passes++;   // "OK" to their own bid

                continue;
            }
            $ours = $contract !== null && $contract['team'] === $next % 2;
            if ($contract !== null && ! $ours && $this->defends($hands[$next], $contract)) {
                $contract['doubled'] = 1;

                return $contract;
            }
            $value = ($contract['value'] ?? BlotEngine::MIN_BID - 1) + 1;
            $suit = $this->best($strengths[$next]);
            $chance = $contract !== null && $contract['kaput'] ? 0.0
                : $this->bids($strengths[$next][$suit], $value, $contract === null ? 'none' : ($ours ? 'partner' : 'opponents'));
            if ($random->int(1, 1000) <= (int) round($chance * 1000)) {
                $contract = ['seat' => $next, 'team' => $next % 2, 'value' => $value, 'suit' => $suit === 'N' ? null : $suit, 'kaput' => false, 'doubled' => 0];
                $passes = 0;
            } else {
                $passes++;
            }
        }

        return $contract;
    }

    /**
     * A hand that says Quansh at sight: the top of their trump, more of it the lower the number.
     *
     * @param  list<string>  $hand
     * @param  array<string, mixed>  $contract
     */
    private function defends(array $hand, array $contract): bool
    {
        $trump = $contract['suit'];
        if ($trump === null) {
            return count(array_filter($hand, fn (string $c) => $c[0] === 'A')) >= ($contract['value'] >= 11 ? 2 : 3);
        }
        $top = count(array_intersect(['J'.$trump, '9'.$trump, 'A'.$trump], $hand));
        $aces = count(array_filter($hand, fn (string $c) => $c[0] === 'A' && $c[1] !== $trump));

        return $contract['kaput'] ? in_array('J'.$trump, $hand, true) || $top + $aces >= 2
            : $top >= 3 || ($top >= 2 && $contract['value'] >= 12 && $aces >= 1);
    }

    /**
     * @param  array<string, float>  $strengths
     */
    private function best(array $strengths): string
    {
        $strengths['N'] += self::NO_TRUMP;

        return (string) array_search(max($strengths), $strengths, true);
    }

    /**
     * The chance a bidder names $suit rather than another.
     *
     * @param  array<string, float>  $strengths
     */
    private function names(array $strengths, string $suit): float
    {
        $strengths['N'] += self::NO_TRUMP;
        $sum = 0.0;
        foreach ($strengths as $strength) {
            $sum += exp(($strength - $strengths[$suit]) / self::SUIT_SPREAD);
        }

        return 1 / $sum;
    }
}
