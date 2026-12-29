<?php

namespace App\Gameplay\Lifecycle;

use App\Enums\ParticipantResult;
use App\Enums\RoomStatus;
use App\Enums\XpSource;
use App\Gameplay\Engine\Outcome;
use App\Models\GameMove;
use App\Models\GameParticipant;
use App\Models\GameRoom;
use App\Models\UserGameStat;
use App\Platform\Achievements\Achievements;
use App\Platform\Levels\Levels;
use App\Platform\Rankings\Rankings;
use App\Platform\Settings\Settings;
use App\Platform\Wins\GameWins;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Ends a room: results per seat, room status, players' statistics, XP and wins (GameWins, after commit). Called inside the transaction
 * that records the final move, so a game can never end twice.
 */
class GameFinisher
{
    public function __construct(
        private readonly Levels $levels,
        private readonly Settings $settings,
        private readonly GameWins $wins,
        private readonly Achievements $achievements,
        private readonly Rankings $rankings,
    ) {}

    /**
     * @param  list<int>  $abandonedSeats  Seats that lost by timing out or leaving.
     */
    public function finish(GameRoom $room, Outcome $outcome, string $endReason, array $abandonedSeats = []): void
    {
        $finishedAt = now();

        // AI players sit at many tables: always taking them in the same order keeps games that end together from
        // waiting for each other's ranking rows (a deadlock).
        foreach ($room->participants->sortBy(fn (GameParticipant $p) => [$p->bot_profile_id ?? 0, $p->user_id ?? 0]) as $participant) {
            // Players who left a game that went on already have their result.
            if (! $participant->is_active && $participant->result !== null) {
                continue;
            }
            $result = match (true) {
                in_array($participant->seat, $abandonedSeats, true) => ParticipantResult::Abandoned,
                $outcome->isDraw() => ParticipantResult::Draw,
                in_array($participant->seat, $outcome->winners, true) => ParticipantResult::Win,
                default => ParticipantResult::Loss,
            };

            $participant->forceFill([
                'result' => $result,
                'score' => $outcome->scores[$participant->seat] ?? null,
                'is_active' => false,
            ])->save();
            // Ranking points, people and AI alike (each game on its own; once per game and seat).
            $this->rankings->record($room, $participant, $result);

            if ($participant->user_id !== null) {
                $this->recordStats($participant, $room->game_id, $result);
                $this->awardXp($participant, $room, $result, $finishedAt->getTimestamp());
                // Once the game's payouts and cash-outs are all in the ledger (same transaction).
                DB::afterCommit(function () use ($room, $participant) {
                    $this->wins->record($room, $participant);
                    $this->achievements->afterGame((int) $participant->user_id, $room->game_id, $room->public_id);
                });
            }
        }

        $room->forceFill([
            'status' => RoomStatus::Finished,
            'end_reason' => $endReason,
            'finished_at' => $finishedAt,
        ])->save();

        Log::info('Game finished.', [
            'room' => $room->public_id,
            'game_id' => $room->game_id,
            'end_reason' => $endReason,
            'outcome' => $outcome->reason,
            'seconds' => $room->started_at?->diffInSeconds($finishedAt),
        ]);
    }

    /**
     * One player's game is over while it goes on for the others (they left a multi-player game).
     */
    public function finishParticipant(GameParticipant $participant, int $gameId, ParticipantResult $result): void
    {
        $participant->forceFill(['result' => $result, 'is_active' => false])->save();
        $this->rankings->record($participant->room, $participant, $result);

        if ($participant->user_id !== null) {
            $this->recordStats($participant, $gameId, $result);
            $this->awardXp($participant, $participant->room, $result, now()->getTimestamp());
            DB::afterCommit(function () use ($participant, $gameId) {
                $this->wins->record($participant->room, $participant);
                $this->achievements->afterGame((int) $participant->user_id, $gameId, $participant->room->public_id);
            });
        }
    }

    /**
     * XP for a game a person finished (ADR 0018): for taking part, plus a win or a draw. Nothing for an
     * abandoned game, one shorter than the minimum (no farming by resigning at once), or one the player
     * didn't really play (fewer moves of their own than the minimum: sat at a table, let the clock run
     * out, left). Once per room.
     */
    private function awardXp(GameParticipant $participant, GameRoom $room, ParticipantResult $result, int $finishedAt): void
    {
        if ($result === ParticipantResult::Abandoned || $participant->user_id === null) {
            return;
        }
        $seconds = $room->started_at === null ? 0 : $finishedAt - $room->started_at->getTimestamp();
        if ($seconds < (int) $this->settings->get('levels.min_game_seconds')) {
            return;
        }
        $played = GameMove::query()
            ->where('game_room_id', $room->id)
            ->where('participant_id', $participant->id)
            ->whereNotIn('type', [GameMove::RESIGN, GameMove::TIMEOUT, GameMove::ABANDON])
            ->where(fn ($moves) => $moves->whereNull('client_action_id')->orWhere('client_action_id', 'not like', GameMove::AUTO_PREFIX.'%'))
            ->count();
        if ($played < (int) $this->settings->get('levels.min_game_moves')) {
            return;
        }

        $xp = (int) $this->settings->get('levels.xp_game') + match ($result) {
            ParticipantResult::Win => (int) $this->settings->get('levels.xp_win'),
            ParticipantResult::Draw => (int) $this->settings->get('levels.xp_draw'),
            default => 0,
        };
        $this->levels->award($participant->user_id, $xp, XpSource::Game, "game:{$room->public_id}:{$participant->user_id}", 'game_room', $room->public_id);
    }

    private function recordStats(GameParticipant $participant, int $gameId, ParticipantResult $result): void
    {
        DB::table('user_game_stats')->insertOrIgnore([
            'user_id' => $participant->user_id,
            'game_id' => $gameId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        /** @var UserGameStat $stats */
        $stats = UserGameStat::query()
            ->where('user_id', $participant->user_id)
            ->where('game_id', $gameId)
            ->lockForUpdate()
            ->firstOrFail();

        $streak = $result === ParticipantResult::Win ? $stats->current_streak + 1 : 0;

        UserGameStat::query()
            ->where('user_id', $participant->user_id)
            ->where('game_id', $gameId)
            ->update([
                'played' => $stats->played + 1,
                'wins' => $stats->wins + ($result === ParticipantResult::Win ? 1 : 0),
                'losses' => $stats->losses + ($result === ParticipantResult::Loss ? 1 : 0),
                'draws' => $stats->draws + ($result === ParticipantResult::Draw ? 1 : 0),
                'abandoned' => $stats->abandoned + ($result === ParticipantResult::Abandoned ? 1 : 0),
                'current_streak' => $streak,
                'best_streak' => max($stats->best_streak, $streak),
                'last_played_at' => now(),
                'updated_at' => now(),
            ]);
    }
}
