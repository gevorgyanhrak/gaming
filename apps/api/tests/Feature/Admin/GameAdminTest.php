<?php

use App\Enums\BotDifficulty;
use App\Filament\Resources\BotProfiles\Pages\CreateBotProfile;
use App\Filament\Resources\GameCategories\GameCategoryResource;
use App\Filament\Resources\GameCategories\Pages\CreateGameCategory;
use App\Filament\Resources\GameCategories\Pages\ListGameCategories;
use App\Filament\Resources\Games\Pages\EditGame;
use App\Models\AuditLog;
use App\Models\BotGameProfile;
use App\Models\BotProfile;
use App\Models\Game;
use App\Models\GameCategory;
use App\Models\GameMode;
use Database\Seeders\BotSeeder;
use Database\Seeders\ContentPageSeeder;
use Database\Seeders\GameModeSeeder;
use Database\Seeders\GameSeeder;
use Livewire\Livewire;

it('edits a game in every language and audits the change', function () {
    $admin = signInToAdmin('admin');
    $game = Game::factory()->create(['slug' => 'chess', 'name' => ['en' => 'Chess']]);

    Livewire::test(EditGame::class, ['record' => $game->getRouteKey()])
        ->assertSchemaStateSet(['name.en' => 'Chess'])
        ->fillForm(['name' => ['en' => 'Chess', 'ru' => 'Шахматы', 'hy' => ''], 'bot_fallback_mode' => 'off', 'bot_fallback_timeout_seconds' => 20])
        ->call('save')
        ->assertHasNoFormErrors();

    $game->refresh();
    expect($game->getTranslations('name'))->toBe(['en' => 'Chess', 'ru' => 'Шахматы'])
        ->and($game->bot_fallback_mode->value)->toBe('off')
        ->and($game->bot_fallback_timeout_seconds)->toBe(20);

    $log = AuditLog::query()->where('action', 'game.updated')->sole();
    expect($log->actor_id)->toBe($admin->id)->and($log->changes)->toHaveKey('bot_fallback_mode');
});

it('creates a game category and audits it; moderators cannot', function () {
    signInToAdmin('admin');

    Livewire::test(CreateGameCategory::class)
        ->fillForm(['slug' => 'dice', 'name' => ['en' => 'Dice games', 'ru' => 'Игры в кости', 'hy' => '']])
        ->call('create')
        ->assertHasNoFormErrors();

    $category = GameCategory::query()->where('slug', 'dice')->sole();
    expect($category->getTranslations('name'))->toBe(['en' => 'Dice games', 'ru' => 'Игры в кости'])
        ->and($category->sort_order)->toBe(20)
        ->and(AuditLog::query()->where('action', 'like', '%created')->where('changes', 'like', '%dice%')->exists())->toBeTrue();

    Livewire::test(ListGameCategories::class)->call('reorderTable', [(string) $category->id, (string) GameCategory::query()->where('slug', 'card')->value('id'), (string) GameCategory::query()->where('slug', 'board')->value('id')]);
    expect($category->fresh()->sort_order)->toBe(1)
        ->and(AuditLog::query()->where('action', 'game_category.reordered')->exists())->toBeTrue();

    signInToAdmin('moderator');
    $this->get(GameCategoryResource::getUrl('index'))->assertForbidden();
});

it('lets admins switch a game to playable only once its engine exists', function () {
    signInToAdmin('admin');
    $game = Game::factory()->create(['is_enabled' => false]);

    Livewire::test(EditGame::class, ['record' => $game->getRouteKey()])
        ->fillForm(['is_enabled' => true])
        ->call('save');

    expect($game->refresh()->is_enabled)->toBeFalse();

    $mode = ticTacToe();
    $registered = $mode->game()->firstOrFail();
    $registered->forceFill(['is_enabled' => false])->save();

    Livewire::test(EditGame::class, ['record' => $registered->getRouteKey()])
        ->fillForm(['is_enabled' => true])
        ->call('save')
        ->assertHasNoFormErrors();

    expect($registered->refresh()->is_enabled)->toBeTrue();
});

it('creates a bot with game assignments', function () {
    signInToAdmin('admin');
    $game = Game::factory()->create();

    Livewire::test(CreateBotProfile::class)
        ->fillForm([
            'name' => 'Ani',
            'is_enabled' => true,
            'gameProfiles' => [['game_id' => $game->id, 'difficulty' => 'hard', 'is_enabled' => true]],
        ])
        ->call('create')
        ->assertHasNoFormErrors();

    $bot = BotProfile::query()->where('name', 'Ani')->sole();
    expect($bot->gameProfiles()->sole()->difficulty->value)->toBe('hard');
});

it('requires unique bot names', function () {
    signInToAdmin('admin');
    BotProfile::factory()->create(['name' => 'Aram']);

    Livewire::test(CreateBotProfile::class)
        ->fillForm(['name' => 'Aram'])
        ->call('create')
        ->assertHasFormErrors(['name' => 'unique']);
});

it('lists enabled modes on the public game page', function () {
    $game = Game::factory()->create(['slug' => 'chess']);
    GameMode::factory()->for($game)->create(['slug' => 'blitz', 'name' => ['en' => 'Blitz'], 'sort_order' => 1]);
    GameMode::factory()->for($game)->create(['slug' => 'hidden', 'is_enabled' => false]);

    $this->getJson('/api/v1/games/chess')
        ->assertOk()
        ->assertJsonCount(1, 'data.modes')
        ->assertJsonPath('data.modes.0.slug', 'blitz')
        ->assertJsonPath('data.modes.0.name', 'Blitz');
});

it('seeds modes, bots and draft pages without overwriting admin changes', function () {
    $this->seed([GameSeeder::class, GameModeSeeder::class, BotSeeder::class, ContentPageSeeder::class]);

    expect(GameMode::query()->count())->toBe(15)  // nardi long and short, chess blitz and rapid, checkers, durak, poker, blackjack, blot quick, standard and bazar, domino, ludo, pool, rummy
        ->and(BotProfile::query()->count())->toBe(count(BotSeeder::NAMES))
        ->and(BotProfile::query()->pluck('name')->all())->toContain('Armen', 'Levon', 'Sevak', 'Davtyan_D', 'Lusine', 'Andranik')
        ->not->toContain('Davo91') // renamed (BotSeeder::RENAMES)
        ->and(BotProfile::query()->where('name', 'Levon')->sole()->gameProfiles()->count())->toBe(11)
        ->and(BotGameProfile::query()->where('difficulty', '!=', BotDifficulty::Hard)->exists())->toBeFalse();

    BotProfile::query()->where('name', 'Armen')->update(['is_enabled' => false]);
    $this->seed([GameModeSeeder::class, BotSeeder::class, ContentPageSeeder::class]);

    expect(GameMode::query()->count())->toBe(15)  // nardi long and short, chess blitz and rapid, checkers, durak, poker, blackjack, blot quick, standard and bazar, domino, ludo, pool, rummy
        ->and(BotProfile::query()->count())->toBe(count(BotSeeder::NAMES))
        ->and(BotProfile::query()->where('name', 'Armen')->sole()->is_enabled)->toBeFalse();
});

it('teaches the sample bots a game added after them, and keeps admins\' removals', function () {
    $this->seed([GameSeeder::class, BotSeeder::class]);
    $blackjack = Game::query()->where('slug', 'blackjack')->sole();
    $poker = Game::query()->where('slug', 'poker')->sole();
    // As before Blackjack existed: no bot plays it. An admin took Levon off poker.
    BotGameProfile::query()->where('game_id', $blackjack->id)->delete();
    $levon = BotProfile::query()->where('name', 'Levon')->sole();
    $levon->gameProfiles()->where('game_id', $poker->id)->delete();

    $this->seed(BotSeeder::class);

    expect(BotGameProfile::query()->where('game_id', $blackjack->id)->count())->toBe(count(BotSeeder::NAMES))
        ->and($levon->gameProfiles()->where('game_id', $poker->id)->exists())->toBeFalse();
});

it('puts every bot at the strongest level, the only one AI is seated at', function () {
    $game = Game::factory()->create();
    $easy = BotProfile::factory()->create();
    $easy->gameProfiles()->create(['game_id' => $game->id, 'difficulty' => BotDifficulty::Easy]);

    (require database_path('migrations/2026_11_13_100000_every_bot_plays_at_the_strongest_level.php'))->up();

    expect($easy->gameProfiles()->sole()->difficulty)->toBe(BotDifficulty::Hard);
});

it('gives the seeded bots Armenian names, keeping names admins chose', function () {
    BotProfile::factory()->create(['name' => 'Alex']);
    BotProfile::factory()->create(['name' => 'Sergey']);
    BotProfile::factory()->create(['name' => 'Tigran']);    // an admin already took the name Sergey would get
    BotProfile::factory()->create(['name' => 'Mr. Smith']);

    (require database_path('migrations/2026_11_12_100000_armenian_bot_names.php'))->up();

    expect(BotProfile::query()->orderBy('id')->pluck('name')->all())->toBe(['Armen', 'Sergey', 'Tigran', 'Mr. Smith']);
});

it('brings Blot\'s seeded rules up to date, keeping rules an administrator rewrote', function () {
    $migration = require database_path('migrations/2026_11_14_110000_update_blot_rules.php');
    $old = (new ReflectionClassConstant($migration, 'OLD'))->getValue();
    $blot = Game::factory()->create(['slug' => 'blot', 'rules' => ['en' => $old]]);

    $migration->up();
    $blot->refresh();
    expect($blot->getTranslation('rules', 'en'))->toContain('the bazar comes back to the bidder')
        ->and($blot->getTranslation('rules', 'hy'))->toContain('Լավ ա')
        ->and($blot->getTranslation('rules', 'ru'))->not->toBe('');

    $blot->setTranslation('rules', 'en', 'House rules.')->save();
    $migration->up();
    expect($blot->refresh()->getTranslation('rules', 'en'))->toBe('House rules.');
});

it('brings Blot\'s rules to the owner\'s later decisions, keeping an administrator\'s other edits', function () {
    $migration = fn (string $name) => require database_path("migrations/{$name}.php");
    // The rules as the November migration left them, with a note an administrator added.
    $old = (new ReflectionClassConstant($migration('2026_11_14_110000_update_blot_rules'), 'OLD'))->getValue();
    $blot = Game::factory()->create(['slug' => 'blot', 'rules' => ['en' => $old]]);
    $migration('2026_11_14_110000_update_blot_rules')->up();
    $blot->refresh()->setTranslation('rules', 'en', 'Our note. '.$blot->getTranslation('rules', 'en'))->save();

    $migration('2026_12_28_150000_blot_rules_beat_a_trump_lead')->up();
    $migration('2026_12_28_160000_blot_rules_kaput_trump_and_blot')->up();
    $updated = $blot->refresh()->getTranslations('rules');
    $blot->delete();
    $this->seed(GameSeeder::class);

    // The same words the seeder gives a new installation.
    $seeded = Game::where('slug', 'blot')->sole()->getTranslations('rules');
    expect($updated)->toEqual([...$seeded, 'en' => 'Our note. '.$seeded['en']]);
});
