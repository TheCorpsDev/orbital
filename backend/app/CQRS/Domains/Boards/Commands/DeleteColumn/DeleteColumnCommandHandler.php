<?php

namespace App\CQRS\Domains\Boards\Commands\DeleteColumn;

use App\Models\Task;
use App\Models\BoardColumn;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che elimina una colonna spostandone i task in un'altra colonna della stessa board.
 */
class DeleteColumnCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param DeleteColumnCommand $command Dati del comando.
     *
     * @return void
     */
    public function handle(DeleteColumnCommand $command): void
    {
        $column = BoardColumn::findOrFail($command->columnId);
        $target = BoardColumn::findOrFail($command->moveToColumnId);
        $next = (int) Task::query()->where('board_column_id', $target->id)->max('position') + 1;
        $done = $target->category->isCompleted();

        foreach (Task::query()->where('board_column_id', $column->id)->orderBy('position')->get() as $task) {
            $task->update([
                'board_column_id' => $target->id,
                'status' => $target->category,
                'position' => $next++,
                'completed_at' => $done ? ($task->completed_at ?? now()) : null,
            ]);
        }

        $column->delete();
    }
}
