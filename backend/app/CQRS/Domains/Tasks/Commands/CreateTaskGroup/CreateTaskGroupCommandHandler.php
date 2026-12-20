<?php

namespace App\CQRS\Domains\Tasks\Commands\CreateTaskGroup;

use App\Models\Task;
use App\Models\TaskGroup;
use TheCorps\LaravelCqrs\Facades\CommandBus;
use App\CQRS\Domains\Tasks\Commands\CreateTask\CreateTaskCommand;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Crea il gruppo e una copia del task per ogni progetto (stessa colonna per significato, stessa checklist).
 */
class CreateTaskGroupCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param CreateTaskGroupCommand $command Progetti e dati del task.
     *
     * @return list<Task>
     */
    public function handle(CreateTaskGroupCommand $command): array
    {
        $group = TaskGroup::create();

        return array_map(fn (int $projectId) => CommandBus::dispatch(new CreateTaskCommand(
            projectId: $projectId,
            title: $command->title,
            description: $command->description,
            status: $command->status,
            priority: $command->priority,
            type: $command->type,
            checklist: $command->checklist,
            boardColumnId: $command->boardColumnId,
            groupId: $group->id,
        )), array_values(array_unique($command->projectIds)));
    }
}
