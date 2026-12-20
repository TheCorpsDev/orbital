<?php

namespace App\CQRS\Domains\Tasks\Commands\AddChecklistItem;

use App\Models\Task;
use App\Models\TaskChecklistItem;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Aggiunge la voce in ultima posizione.
 */
class AddChecklistItemCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea la voce.
     *
     * @param AddChecklistItemCommand $command Task e testo.
     *
     * @return TaskChecklistItem
     */
    public function handle(AddChecklistItemCommand $command): TaskChecklistItem
    {
        $task = Task::findOrFail($command->taskId);

        return $task->checklist()->create([
            'text' => $command->text,
            'position' => (int) $task->checklist()->max('position') + 1,
        ]);
    }
}
