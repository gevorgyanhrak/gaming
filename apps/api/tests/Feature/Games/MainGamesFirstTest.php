<?php

use Database\Seeders\GameSeeder;
use Illuminate\Support\Facades\DB;

use function Pest\Laravel\getJson;
use function Pest\Laravel\seed;

it('lists Blot, Poker and Durak first, in that order', function () {
    seed(GameSeeder::class);

    $slugs = collect(getJson('/api/v1/games')->assertOk()->json('data'))->pluck('slug');

    expect($slugs->take(3)->all())->toBe(['blot', 'poker', 'durak']);
});

it('moves only places still as seeded, and back', function () {
    seed(GameSeeder::class);
    $places = fn (): array => DB::table('games')->whereIn('slug', ['blot', 'poker', 'durak'])->pluck('sort_order', 'slug')->all();
    $migration = require database_path('migrations/2026_12_29_100000_main_games_first.php');

    DB::table('games')->where('slug', 'blot')->update(['sort_order' => 70]);
    DB::table('games')->where('slug', 'poker')->update(['sort_order' => 50]);
    // An administrator's own choice stays.
    DB::table('games')->where('slug', 'durak')->update(['sort_order' => 33]);
    $migration->up();
    expect($places())->toMatchArray(['blot' => 1, 'poker' => 2, 'durak' => 33]);

    $migration->down();
    expect($places())->toMatchArray(['blot' => 70, 'poker' => 50, 'durak' => 33]);
});
