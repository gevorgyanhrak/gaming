<?php

namespace App\Gameplay\Actions;

use App\Enums\ParticipantResult;
use App\Gameplay\Contracts\DecidesTimeouts;
use App\Gameplay\Contracts\HandlesDepartures;
use App\Gameplay\Contracts\HandlesTimeouts;
use App\Gameplay\Contracts\HasOutOfTurnActions;
use App\Gameplay\Contracts\PausesBetweenRounds;
use App\Gameplay\Contracts\PlaysForChips;
use App\Gameplay\Contracts\PlaysInTeams;
use App\Gameplay\Contracts\ValidatesActions;
use App\Gameplay\Engine\Action;
use App\Gameplay\Engine\ActionResult;
use App\Gameplay\Engine\Outcome;
use App\Gameplay\Engine\Transition;
use App\Gameplay\Exceptions\IllegalAction;
use App\Gameplay\Exceptions\RoomNotActive;
use App\Gameplay\Exceptions\VersionConflict;
use App\Gameplay\Lifecycle\AiTakeover;
use App\Gameplay\Lifecycle\GameFinisher;
use App\Gameplay\Lifecycle\GameScheduler;
use App\Gameplay\Lifecycle\TimeControl;
use App\Gameplay\Random\RecordingRandom;
use App\Gameplay\Random\SecureRandom;
use App\Gameplay\Rooms\RoomStakes;
use App\Gameplay\Rooms\RoomState;
use App\Gameplay\Rooms\RoomStates;
use App\Gameplay\Rooms\RoomStateStore;
use App\Models\GameMove;
use App\Models\GameParticipant;
use App\Models\GameRoom;
use Illuminate\Support\Facades\DB;

/**
 * The single write path for gameplay: every move, resignation and timeout, from humans and bots.
 *
 * Under the room lock: idempotency (client_action_id) → room active → version check → turn check →
 * legal action → DB transaction (move log + game end) → state store → after commit, timers, bots and
 * notifications. The move log's unique (room, seq) and (room, client_action_id) are the last line of
 * defence against duplicates.
 */
class GameActionService
{
    public function __construct(
        private readonly RoomStateStore $store,
        private readonly RoomStates $states,
        private readonly GameFinisher $finisher,
        private readonly GameScheduler $scheduler,
        private readonly RoomEvents $events,
        private readonly RoomStakes $stakes,
        private readonly AiTakeover $takeover,
    ) {}

    /**
     * @throws RoomNotActive|VersionConflict|IllegalAction
     */
    public function submit(GameRoom $room, GameParticipant $actor, Action $action, ?int $expectedVersion = null, ?string $clientActionId = null): ActionResult
    {
        return $this->store->locked($room, function () use ($room, $actor, $action, $expectedVersion, $clientActionId) {
            $room->refresh()->load(['game', 'participants']);
            $actor = $room->participants->firstWhere('id', $actor->id) ?? $actor;

            if ($clientActionId !== null) {
                $previous = $room->moves()->where('client_action_id', $clientActionId)->first();
                if ($previous !== null) {
                    return new ActionResult($room->state_version, replayed: true);
                }
            }

            $current = $this->guard($room, $expectedVersion);

            // Resigning is allowed at any time, not only on your turn.
            if ($action->type === GameMove::RESIGN) {
                if (! $actor->is_active) {
                    throw new RoomNotActive(__('platform.play.not_in_progress'));
                }

                return match (true) {
                    $this->takeover->takesLeaversSeat($room, $actor) => $this->leaveToAi($room, $current, $actor),
                    $this->othersPlayOn($room, $actor) => $this->depart($room, $current, $actor, $clientActionId),
                    default => $this->end($room, $current, $actor, GameMove::RESIGN, $clientActionId),
                };
            }

            // Someone who left plays no more: AI has their seat (AiTakeover). Only the server's own move for a seat AI
            // took over goes through (BotTurnJob marks it with the AUTO prefix); a person's request never does.
            $aiMove = $actor->ai_controlled && $clientActionId !== null && str_starts_with($clientActionId, GameMove::AUTO_PREFIX);
            if (! $actor->is_active && ! $aiMove) {
                throw new RoomNotActive(__('platform.play.not_in_progress'));
            }
            $engine = $this->states->engine($room);
            if (! in_array($actor->seat, $current->seatsToAct, true)) {
                // Some actions belong to no turn (Blot's Quansh, a blackjack tip): the engine says which, and when. A
                // range (a tip of 1…n) is offered as {min, max} and sent as {amount}: an engine that validates its own
                // actions judges those.
                $offered = $engine instanceof HasOutOfTurnActions ? $engine->outOfTurnActions($current->state, $actor->seat) : [];
                $outOfTurn = $engine instanceof ValidatesActions
                    ? collect($offered)->contains(fn (Action $a) => $a->type === $action->type) && $engine->isLegal($current->state, $actor->seat, $action)
                    : collect($offered)->contains(fn (Action $a) => $a->equals($action));
                if (! $outOfTurn) {
                    throw new IllegalAction(__('platform.play.not_your_turn'));
                }

                return $this->play($room, $current, $actor, $action, $clientActionId);
            }
            // A move from a player AI stood in for: they are back, the seat is theirs again.
            if ($actor->ai_controlled && $actor->user_id !== null && ($clientActionId === null || ! str_starts_with($clientActionId, GameMove::AUTO_PREFIX))) {
                $actor->forceFill(['ai_controlled' => false])->save();
            }

            $time = TimeControl::for($room);

            // A move after the clock ran out (beyond the lag allowance) loses on time.
            if ($current->clock !== null && $time->left($current->clock, $actor->seat, now()->getTimestampMs()) < -TimeControl::GRACE_MS) {
                return $this->end($room, $current, $actor, GameMove::TIMEOUT, $clientActionId);
            }

            $legal = $engine instanceof ValidatesActions
                ? $engine->isLegal($current->state, $actor->seat, $action)
                : collect($engine->legalActions($current->state, $actor->seat))->contains(fn (Action $a) => $a->equals($action));

            if (! $legal) {
                throw new IllegalAction(__('platform.play.illegal_move'));
            }

            return $this->play($room, $current, $actor, $action, $clientActionId);
        });
    }

    /**
     * Acts for the seats to act if the turn scheduled at $version timed out: the engine's default
     * move where it has one, otherwise the seat loses.
     */
    public function timeOut(GameRoom $room, int $version): void
    {
        $this->store->locked($room, function () use ($room, $version) {
            $room->refresh()->load(['game', 'participants']);

            if (! $room->isActive() || $room->state_version !== $version) {
                return;
            }

            $current = $this->states->current($room);

            if ($current->deadline === null || $current->deadline > now()->getTimestamp()) {
                return;
            }

            $timedOut = $room->participants->firstWhere('seat', $current->seatsToAct[0] ?? -1);
            if ($timedOut === null) {
                return;
            }

            $engine = $this->states->engine($room);
            $default = $engine instanceof HandlesTimeouts ? $engine->timeoutAction($current->state, $timedOut->seat) : null;

            if ($default !== null) {
                // Marked as the server's, so it never counts as the player having played (ADR 0018).
                $this->play($room, $current, $timedOut, $default, GameMove::AUTO_PREFIX.$room->state_version);
            } else {
                $this->end($room, $current, $timedOut, GameMove::TIMEOUT, null);
            }
        });
    }

    /**
     * Ends the pause between rounds scheduled at $version (see PausesBetweenRounds).
     */
    public function resume(GameRoom $room, int $version): void
    {
        $this->store->locked($room, function () use ($room, $version) {
            $room->refresh()->load(['game', 'participants']);

            if (! $room->isActive() || $room->state_version !== $version) {
                return;
            }

            $current = $this->states->current($room);
            $engine = $this->states->engine($room);

            if (! $engine instanceof PausesBetweenRounds || $this->states->pauseMs($room, $current->state, $current->seatsToAct) === null) {
                return;
            }

            $random = new RecordingRandom;
            $transition = $engine->resume($current->state, $random);

            $this->record($room, $current, null, $transition, [
                'type' => GameMove::RESUME,
                'payload' => null,
                'rng' => $random->draws() ?: null,
                'client_action_id' => null,
            ], fn () => $current->clock);
        });
    }

    /**
     * The player left the game: they lose, or at a bigger table that goes on they are taken out.
     */
    public function abandon(GameRoom $room, GameParticipant $participant): void
    {
        $this->store->locked($room, function () use ($room, $participant) {
            $room->refresh()->load(['game', 'participants']);
            $leaver = $room->participants->firstWhere('id', $participant->id);

            if (! $room->isActive() || $leaver === null || ! $leaver->is_active) {
                return;
            }

            $current = $this->states->current($room);
            $this->othersPlayOn($room, $leaver)
                ? $this->depart($room, $current, $leaver, null, GameMove::ABANDON)
                : $this->end($room, $current, $leaver, GameMove::ABANDON, null);
        });
    }

    /**
     * The player disconnected and didn't come back in time (ADR 0028). `$due` is read under the room lock — a return
     * and the end of the window can't both win. With another person still playing (any table size), AI takes the
     * seat for the rest of the game and the player has left (abandoned); at a chip table, and when nobody else plays,
     * the usual abandonment (taken out with their chips, or the game ends). The seat can't be reclaimed after this.
     *
     * @param  callable(GameParticipant): bool  $due
     */
    public function replaceAway(GameRoom $room, GameParticipant $participant, callable $due): bool
    {
        return (bool) $this->store->locked($room, function () use ($room, $participant, $due) {
            $room->refresh()->load(['game', 'participants']);
            $seat = $room->participants->firstWhere('id', $participant->id);
            if (! $room->isActive() || $seat === null || ! $seat->is_active || $seat->replaced_at !== null
                || $seat->disconnected_at === null || ! $due($seat)) {
                return false;
            }

            $current = $this->states->current($room);
            $anotherPerson = $room->participants->contains(fn (GameParticipant $p) => $p->id !== $seat->id
                && $p->user_id !== null && $p->is_active && ! $p->ai_controlled);
            if ($anotherPerson && ! $this->states->engine($room) instanceof PlaysForChips) {
                DB::transaction(function () use ($room, $seat) {
                    $this->finisher->finishParticipant($seat, $room->game_id, ParticipantResult::Abandoned);
                    $seat->forceFill(['ai_controlled' => true, 'replaced_at' => now()])->save();
                });
                DB::afterCommit(fn () => $this->takeover->playNow($room));

                return true;
            }

            // Together or not at all: a seat marked as replaced in a game that failed to end would never be tried again.
            DB::transaction(function () use ($room, $current, $seat) {
                $seat->forceFill(['replaced_at' => now()])->save();
                $this->othersPlayOn($room, $seat)
                    ? $this->depart($room, $current, $seat, null, GameMove::ABANDON)
                    : $this->end($room, $current, $seat, GameMove::ABANDON, null);
            });

            return true;
        });
    }

    /**
     * Apply a legal action and record it.
     */
    private function play(GameRoom $room, RoomState $current, GameParticipant $actor, Action $action, ?string $clientActionId): ActionResult
    {
        $engine = $this->states->engine($room);
        $time = TimeControl::for($room);
        $nowMs = now()->getTimestampMs();

        $random = new RecordingRandom;
        $transition = $engine->apply($current->state, $actor->seat, $action, $random);

        return $this->record($room, $current, $actor, $transition, [
            'type' => $action->type,
            'payload' => $action->toArray(),
            'rng' => $random->draws() ?: null,
            'client_action_id' => $clientActionId,
        ], function (array $seats) use ($current, $time, $actor, $nowMs) {
            return $current->clock === null ? null : $time->afterMove($current->clock, $actor->seat, ! in_array($actor->seat, $seats, true), $nowMs);
        });
    }

    /**
     * The player leaves a game that goes on without them: they lose, and the engine takes them out.
     */
    private function depart(GameRoom $room, RoomState $current, GameParticipant $leaver, ?string $clientActionId, string $type = GameMove::RESIGN): ActionResult
    {
        $engine = $this->states->engine($room);
        assert($engine instanceof HandlesDepartures);
        $random = new RecordingRandom;
        $transition = $engine->depart($current->state, $leaver->seat, $random);

        return $this->record($room, $current, $leaver, $transition, [
            'type' => $type,
            'payload' => ['type' => $type, 'departed' => true],
            'rng' => $random->draws() ?: null,
            'client_action_id' => $clientActionId,
        ], fn () => $current->clock, function () use ($room, $leaver, $type, $transition) {
            $this->finisher->finishParticipant($leaver, $room->game_id, $type === GameMove::ABANDON ? ParticipantResult::Abandoned : ParticipantResult::Loss);
            // A game played for chips goes on without them: their chips go back to their wallet.
            $this->stakes->cashOut($room, $leaver, $transition->state);
        });
    }

    /**
     * Leaving a table of 3+ that plays on: the leaver loses, and AI plays their seat to the end, so the
     * others' game carries on unchanged (AiTakeover). Nothing changes in the game itself.
     */
    private function leaveToAi(GameRoom $room, RoomState $current, GameParticipant $leaver): ActionResult
    {
        DB::transaction(function () use ($room, $leaver) {
            $this->finisher->finishParticipant($leaver, $room->game_id, ParticipantResult::Loss);
            $leaver->forceFill(['ai_controlled' => true])->save();
        });
        DB::afterCommit(fn () => $this->takeover->playNow($room));

        return new ActionResult($current->version);
    }

    /**
     * Log a move, finish the game if the engine says it's over, store the new state and notify.
     * $actor is null for steps nobody took (the end of a pause).
     *
     * @param  array<string, mixed>  $move  game_moves columns
     * @param  callable(list<int>): (array{remaining: list<int>, since: int}|null)  $nextClock
     * @param  (callable(): void)|null  $alsoInTransaction
     */
    private function record(GameRoom $room, RoomState $current, ?GameParticipant $actor, Transition $transition, array $move, callable $nextClock, ?callable $alsoInTransaction = null): ActionResult
    {
        $engine = $this->states->engine($room);
        $outcome = $engine->outcome($transition->state);
        $version = $current->version + 1;
        $seats = $outcome === null ? $engine->seatsToAct($transition->state) : [];
        $clock = $nextClock($seats);

        DB::transaction(function () use ($room, $actor, $move, $version, &$outcome, $clock, $alsoInTransaction, $transition, $engine) {
            $room->moves()->create([...$move, 'seq' => $version, 'participant_id' => $actor?->id]);
            $room->forceFill(['state_version' => $version, 'clock' => $clock])->save();

            if ($alsoInTransaction !== null) {
                $alsoInTransaction();
            }
            if ($outcome === null && $engine instanceof PlaysForChips) {
                $outcome = $this->retireBusted($room, $engine, $transition->state);
            }
            if ($outcome !== null) {
                $this->finisher->finish($room, $outcome, 'completed');
                $this->stakes->settle($room, $transition->state);
            }
        });

        if ($outcome !== null) {
            $seats = [];
        }
        $deadline = $room->isActive() ? $this->states->deadline($room, $transition->state, $seats, now()->getTimestampMs()) : null;
        $state = new RoomState($version, $transition->state, $seats, $deadline, $clock);
        $this->store->put($room, $state);

        $this->afterChange($room, $state, $transition->events);

        return new ActionResult($version);
    }

    /**
     * At a table played for chips, a person left with no chips is out: their game is over (a loss) while
     * the others play on. When only bots are left, the game ends with them — nobody would watch it.
     *
     * @param  array<string, mixed>  $state
     */
    private function retireBusted(GameRoom $room, PlaysForChips $engine, array $state): ?Outcome
    {
        $people = $room->participants->filter(fn (GameParticipant $p) => $p->user_id !== null && $p->is_active);
        $busted = $people->filter(fn (GameParticipant $p) => $engine->chipsOf($state, $p->seat) === 0);
        foreach ($busted as $participant) {
            $this->finisher->finishParticipant($participant, $room->game_id, ParticipantResult::Loss);
        }
        if ($busted->isEmpty() || $busted->count() < $people->count()) {
            return null;
        }

        $winners = $room->participants
            ->filter(fn (GameParticipant $p) => $p->is_active && $engine->chipsOf($state, $p->seat) > 0)
            ->pluck('seat')->values()->all();

        return new Outcome($winners, 'last_standing');
    }

    /** Whether the game can go on without $leaver: the engine supports it and another person still plays. */
    private function othersPlayOn(GameRoom $room, GameParticipant $leaver): bool
    {
        return $this->states->engine($room) instanceof HandlesDepartures
            && $room->participants->contains(fn (GameParticipant $p) => $p->id !== $leaver->id && $p->user_id !== null && $p->is_active);
    }

    /**
     * Resignation or timeout: the given seat loses (recorded as abandoned for a missed turn timer),
     * every other seat wins.
     */
    private function end(GameRoom $room, RoomState $current, GameParticipant $loser, string $type, ?string $clientActionId): ActionResult
    {
        $version = $current->version + 1;
        $engine = $this->states->engine($room);
        // In a partnership game the loser's partners lose with them.
        $losers = $engine instanceof PlaysInTeams ? $engine->teamOf($loser->seat, $room->seats) : [$loser->seat];
        $winners = $room->participants
            ->filter(fn (GameParticipant $p) => ! in_array($p->seat, $losers, true) && $p->is_active)
            ->pluck('seat')->values()->all();
        // Alone at the table (a game against the dealer): leaving still loses, it isn't a draw.
        $outcome = new Outcome($winners === [] ? [Outcome::HOUSE] : $winners, $type);
        if ($type === GameMove::TIMEOUT && $engine instanceof DecidesTimeouts) {
            $outcome = $engine->timeoutOutcome($current->state, $loser->seat);
        }

        // A game played for chips settles as if the player had left the table: chips they already put
        // into the hand stay in the pot for the others (see HandlesDepartures), only their stack goes back.
        $final = $engine instanceof PlaysForChips && $engine instanceof HandlesDepartures
            ? $engine->depart($current->state, $loser->seat, new SecureRandom)->state
            : $current->state;

        // Running out of a game clock (chess) is a plain loss on time; a missed per-turn timer counts as
        // walking away from the game.
        $abandoned = $type === GameMove::ABANDON || ($type === GameMove::TIMEOUT && $current->clock === null);

        DB::transaction(function () use ($room, $loser, $type, $version, $clientActionId, $outcome, $abandoned, $final) {
            $room->moves()->create([
                'seq' => $version,
                'participant_id' => $loser->id,
                'type' => $type,
                'client_action_id' => $clientActionId,
            ]);
            $room->forceFill(['state_version' => $version])->save();

            $this->finisher->finish(
                $room,
                $outcome,
                $type,
                $abandoned && ! $outcome->isDraw() ? [$loser->seat] : [],
            );
            $this->stakes->settle($room, $final);
        });

        $state = new RoomState($version, $current->state, [], null, $current->clock);
        $this->store->put($room, $state);
        $this->afterChange($room, $state, [['type' => $type, 'seat' => $loser->seat]]);

        return new ActionResult($version);
    }

    private function guard(GameRoom $room, ?int $expectedVersion): RoomState
    {
        if (! $room->isActive()) {
            throw new RoomNotActive(__('platform.play.not_in_progress'));
        }

        if ($expectedVersion !== null && $expectedVersion !== $room->state_version) {
            throw new VersionConflict($room->state_version);
        }

        return $this->states->current($room);
    }

    /**
     * @param  list<array<string, mixed>>  $events
     */
    private function afterChange(GameRoom $room, RoomState $state, array $events): void
    {
        DB::afterCommit(function () use ($room, $state, $events) {
            $this->events->changed($room, $state, $events);
            $this->scheduler->afterChange($room, $state);
        });
    }
}
