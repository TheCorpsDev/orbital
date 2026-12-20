<?php

namespace App\CQRS\Domains\Boards\Commands\UpdateColumn;

use App\Models\Task;
use App\Models\BoardColumn;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Esegue: Comando che rinomina una colonna o ne cambia il significato (e lo stato dei suoi task).
 */
class UpdateColumnCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param UpdateColumnCommand $command Dati del comando.
     *
     * @return BoardColumn
     */
    public function handle(UpdateColumnCommand $command): BoardColumn
    {
        $column = BoardColumn::findOrFail($command->columnId);
        $column->update(array_filter(['name' => $command->name, 'category' => $command->category, 'color' => $command->color], fn ($v) => $v !== null));

        if ($command->autoColor) {
            $column->update(['color' => null]);
        }

        if ($command->category !== null) {
            $done = $command->category->isCompleted();
            Task::query()->where('board_column_id', $column->id)->update(['status' => $command->category, 'completed_at' => $done ? now() : null]);
        }

        return $column;
    }
}
