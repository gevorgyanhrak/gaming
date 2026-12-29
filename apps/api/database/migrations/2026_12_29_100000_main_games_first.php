<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Owner, 2026-12-29: Blot is the platform's main game, then Poker, then Durak. They lead the catalog, and the card
 * games lead the categories. Only places still as seeded move: an order an administrator chose stays.
 */
return new class extends Migration
{
    /** @var array<string, array{int, int}> slug => [seeded place, new place] */
    private const GAMES = ['blot' => [70, 1], 'poker' => [50, 2], 'durak' => [40, 3]];

    /** @var array<string, array{int, int}> */
    private const CATEGORIES = ['card' => [20, 3]];

    public function up(): void
    {
        $this->move(fn (array $place) => $place);
    }

    public function down(): void
    {
        $this->move(fn (array $place) => array_reverse($place));
    }

    /** @param callable(array{int, int}): array<int, int> $direction */
    private function move(callable $direction): void
    {
        foreach (['games' => self::GAMES, 'game_categories' => self::CATEGORIES] as $table => $places) {
            foreach ($places as $slug => $place) {
                [$from, $to] = $direction($place);
                DB::table($table)->where('slug', $slug)->where('sort_order', $from)->update(['sort_order' => $to]);
            }
        }
    }
};
