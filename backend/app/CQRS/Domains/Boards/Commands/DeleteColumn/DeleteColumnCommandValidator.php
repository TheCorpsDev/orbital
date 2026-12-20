<?php

namespace App\CQRS\Domains\Boards\Commands\DeleteColumn;

use App\Models\BoardColumn;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Regole di dominio: Comando che elimina una colonna spostandone i task in un'altra colonna della stessa board.
 */
class DeleteColumnCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica le regole.
     *
     * @param object $command Comando DeleteColumnCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var DeleteColumnCommand $command */
        $column = BoardColumn::findOrFail($command->columnId);
        $target = BoardColumn::find($command->moveToColumnId);

        if (BoardColumn::query()->where('project_id', $column->project_id)->where('area_id', $column->area_id)->count() <= 1) {
            throw ValidationException::withMessages(['column' => trans('boards.last_column')]);
        }

        if ($target === null || $target->id === $column->id || $target->project_id !== $column->project_id || $target->area_id !== $column->area_id) {
            throw ValidationException::withMessages(['move_to' => trans('boards.target_invalid')]);
        }
    }
}
