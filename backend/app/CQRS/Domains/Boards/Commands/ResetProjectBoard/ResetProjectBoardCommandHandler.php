<?php

namespace App\CQRS\Domains\Boards\Commands\ResetProjectBoard;

use App\Models\Task;
use App\Models\Project;
use App\Models\BoardColumn;
use App\Support\Tasks\Boards;
use App\Support\Tasks\BoardOwner;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che riporta un progetto alle colonne generali, spostando i task per significato.
 */
class ResetProjectBoardCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param ResetProjectBoardCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(ResetProjectBoardCommand $command): void
    {
        $owner = BoardOwner::from($command->projectId, $command->areaId);
        $own = $owner->scope(BoardColumn::query())->get();
        $general = Boards::columns(null);

        foreach ($own as $column) {
            $target = $general->first(fn (BoardColumn $g) => $g->category === $column->category) ?? $general->first();
            Task::query()->where('board_column_id', $column->id)->update(['board_column_id' => $target?->id, 'status' => $target?->category ?? $column->category]);
        }

        $owner->scope(BoardColumn::query())->delete();
        if ($owner->projectId !== null) {
            Project::query()->whereKey($owner->projectId)->update(['board_name' => null]);
        }
    }
}
