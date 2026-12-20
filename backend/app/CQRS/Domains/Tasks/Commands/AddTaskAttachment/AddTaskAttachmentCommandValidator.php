<?php

namespace App\CQRS\Domains\Tasks\Commands\AddTaskAttachment;

use App\Models\Task;
use App\Support\BusinessRules;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Un task non può superare il numero massimo di allegati.
 */
class AddTaskAttachmentCommandValidator implements ValidatesCommandInterface
{
    /**
     * Verifica il limite di allegati.
     *
     * @param object $command Comando AddTaskAttachmentCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var AddTaskAttachmentCommand $command */
        $task = Task::findOrFail($command->taskId);

        if ($task->attachments()->count() >= BusinessRules::TASK_ATTACHMENTS_MAX) {
            throw ValidationException::withMessages(['file' => trans('tasks.attachments_limit', ['max' => BusinessRules::TASK_ATTACHMENTS_MAX])]);
        }
    }
}
