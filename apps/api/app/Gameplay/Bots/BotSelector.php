<?php

namespace App\Gameplay\Bots;

use App\Enums\BotDifficulty;
use App\Models\BotProfile;
use App\Models\Game;
use Illuminate\Database\Eloquent\Builder;
use InvalidArgumentException;

/**
 * Picks an enabled bot that plays the game at the requested difficulty. Every AI player plays one game only,
 * its home game (owner, 2026-12-28): a Blot player is never met at a Nardi table. A bot without a home game
 * plays whatever its game settings list.
 */
class BotSelector
{
    /**
     * @param  list<int>  $exclude  Bot ids already in the room.
     */
    public function pick(Game $game, BotDifficulty $difficulty, array $exclude = []): BotProfile
    {
        $bot = $this->playersOf($game, $difficulty)
            ->whereNotIn('id', $exclude)
            ->inRandomOrder()
            ->first();

        return $bot ?? throw new InvalidArgumentException('No bot is available for this game and difficulty.');
    }

    /**
     * $count bots for one table, every one a different bot (so no two seats share a name). When too few
     * bots play the game at this difficulty, the game's other bots fill the seats; they still
     * play at the table's difficulty, which is set per seat. Only when the game has fewer bots than
     * seats does the same bot sit down more than once.
     *
     * @return list<BotProfile>
     *
     * @throws InvalidArgumentException when no bot plays the game at this difficulty
     */
    public function pickMany(Game $game, BotDifficulty $difficulty, int $count): array
    {
        $picked = [];

        for ($i = 0; $i < $count; $i++) {
            $seated = array_map(fn (BotProfile $b) => $b->id, $picked);
            try {
                $picked[] = $this->pick($game, $difficulty, $seated);
            } catch (InvalidArgumentException $e) {
                if ($picked === []) {
                    throw $e;
                }
                $picked[] = $this->anyFor($game, $seated) ?? $picked[$i % count($picked)];
            }
        }

        return $picked;
    }

    /**
     * Games and difficulties with fewer enabled bots than their biggest table needs, for the admin panel.
     *
     * @return list<array{game: string, difficulty: BotDifficulty, bots: int, needed: int}>
     */
    public function shortages(): array
    {
        $shortages = [];
        foreach (Game::query()->where('is_enabled', true)->orderBy('sort_order')->get() as $game) {
            $needed = max(1, $game->max_players - 1);
            foreach (BotDifficulty::cases() as $difficulty) {
                $bots = $this->playersOf($game, $difficulty)->count();
                if ($bots > 0 && $bots < $needed) {
                    $shortages[] = ['game' => $game->name, 'difficulty' => $difficulty, 'bots' => $bots, 'needed' => $needed];
                }
            }
        }

        return $shortages;
    }

    /**
     * Any enabled bot that plays the game, at whatever difficulty, other than those already seated.
     *
     * @param  list<int>  $exclude
     */
    private function anyFor(Game $game, array $exclude): ?BotProfile
    {
        return $this->playersOf($game)
            ->whereNotIn('id', $exclude)
            ->inRandomOrder()
            ->first();
    }

    /**
     * Difficulties at least one enabled bot plays for the game.
     *
     * @return list<BotDifficulty>
     */
    public function difficulties(Game $game): array
    {
        return collect(BotDifficulty::cases())
            ->filter(fn (BotDifficulty $d) => $this->playersOf($game, $d)->exists())
            ->values()
            ->all();
    }

    /**
     * The game's own enabled bots, at one difficulty or any.
     *
     * @return Builder<BotProfile>
     */
    private function playersOf(Game $game, ?BotDifficulty $difficulty = null): Builder
    {
        return BotProfile::query()
            ->where('is_enabled', true)
            ->where(fn ($q) => $q->where('home_game_id', $game->id)->orWhereNull('home_game_id'))
            ->whereHas('gameProfiles', fn ($q) => $q->where('game_id', $game->id)->where('is_enabled', true)
                ->when($difficulty !== null, fn ($q) => $q->where('difficulty', $difficulty)));
    }
}
