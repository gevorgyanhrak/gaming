<?php

namespace App\Filament\Resources\BotProfiles\Schemas;

use App\Enums\BotDifficulty;
use App\Enums\BotPersonality;
use App\Filament\Resources\Games\Schemas\GameForm;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;

class BotProfileForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->columns(3)
            ->components([
                Section::make('Bot')
                    ->columnSpan(1)
                    ->schema([
                        TextInput::make('name')
                            ->required()->maxLength(30)->unique(ignoreRecord: true)
                            ->helperText('Shown to players together with a “Bot” badge.'),
                        FileUpload::make('avatar_path')->label('Avatar')
                            ->image()->avatar()->acceptedFileTypes(GameForm::IMAGE_TYPES)->maxSize(1024)
                            ->disk('public')->directory('avatars/bots')->visibility('public'),
                        TextInput::make('level')
                            ->numeric()->integer()->required()->minValue(10)->maxValue(100)
                            ->default(fn () => random_int(18, 57))
                            ->helperText('Shown next to the bot like a player’s level. Fixed: bots earn no XP and no rewards.'),
                        Select::make('personality')
                            ->required()
                            ->options(collect(BotPersonality::cases())->mapWithKeys(fn ($p) => [$p->value => ucfirst($p->value)]))
                            ->default(BotPersonality::Steady->value)
                            ->helperText('Pace and style (poker bluffing and raising, blackjack bet size) — never strength.'),
                        Select::make('home_game_id')->label('Home game')
                            ->relationship('homeGame', 'name')
                            ->helperText('The only game this AI player plays and is ranked in (also in the AI arena). List that game under Games too, with its level.'),
                        Toggle::make('is_enabled')->label('Enabled')->default(true),
                    ]),
                Section::make('Games')
                    ->columnSpan(2)
                    ->description('How strongly this bot plays its home game. Other games listed here count only while it has no home game.')
                    ->schema([
                        Repeater::make('gameProfiles')
                            ->relationship()
                            ->hiddenLabel()
                            ->columns(3)
                            ->defaultItems(0)
                            ->addActionLabel('Add game')
                            ->schema([
                                Select::make('game_id')->label('Game')
                                    ->relationship('game', 'slug')
                                    ->getOptionLabelFromRecordUsing(fn ($record) => $record->name)
                                    ->required()
                                    ->distinct()
                                    ->disableOptionsWhenSelectedInSiblingRepeaterItems(),
                                Select::make('difficulty')
                                    ->required()
                                    ->options(collect(BotDifficulty::cases())->mapWithKeys(fn ($d) => [$d->value => ucfirst($d->value)])),
                                Toggle::make('is_enabled')->label('Enabled')->default(true)->inline(false),
                            ]),
                    ]),
            ]);
    }
}
