<?php

namespace App\CQRS\Domains\Tasks\Commands\MoveTask;

use App\Models\Task;
use App\Models\BoardColumn;
use App\Support\Tasks\Boards;
use App\Support\Tasks\BoardOwner;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Regole di dominio: il task non si sposta in una colonna che la sua board non può rappresentare.
 */
class MoveTaskCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica le regole.
     *
     * @param object $command Comando MoveTaskCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var MoveTaskCommand $command */
        $task = Task::findOrFail($command->taskId);
        $target = BoardColumn::findOrFail($command->boardColumnId);

        if (! Boards::accepts(BoardOwner::of($task), $target)) {
            throw ValidationException::withMessages(['board_column_id' => trans('boards.no_matching_column', ['column' => $target->name])]);
        }
    }
}
