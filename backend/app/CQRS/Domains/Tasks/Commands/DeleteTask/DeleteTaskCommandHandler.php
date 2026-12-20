<?php

namespace App\CQRS\Domains\Tasks\Commands\DeleteTask;

use App\Models\Task;
use App\Support\Tasks\Attachments;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Elimina il task (checklist, attività e allegati seguono per cascata) e i suoi file.
 */
class DeleteTaskCommandHandler implements CommandHandlerInterface
{
    /**
     * Elimina il task.
     *
     * @param DeleteTaskCommand $command Task da eliminare.
     *
     * @return void
     */
    public function handle(DeleteTaskCommand $command): void
    {
        $task = Task::findOrFail($command->taskId);
        $task->delete();
        Attachments::purge($task);
    }
}
