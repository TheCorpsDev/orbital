<?php

namespace App\CQRS\Domains\Boards\Commands\CustomizeProjectBoard;

use App\Models\Task;
use App\Models\BoardColumn;
use App\Support\Tasks\Boards;
use App\Support\Tasks\BoardOwner;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che dà a un progetto colonne proprie, copiando quelle generali.
 */
class CustomizeProjectBoardCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param CustomizeProjectBoardCommand $command Dati del comando.
     *
     * @return int Colonne create.
     */
    public function handle(CustomizeProjectBoardCommand $command): int
    {
        $owner = BoardOwner::from($command->projectId, $command->areaId);

        foreach (Boards::columns(null) as $general) {
            $copy = BoardColumn::create([
                'project_id' => $owner->projectId,
                'area_id' => $owner->areaId,
                'name' => $general->name,
                'category' => $general->category,
                'position' => $general->position,
            ]);
            $owner->scope(Task::query())->where('board_column_id', $general->id)->update(['board_column_id' => $copy->id]);
        }

        return Boards::columns($owner)->count();
    }
}
