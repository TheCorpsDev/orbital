<?php

namespace App\CQRS\Domains\Tasks\Commands\AddTaskAttachment;

use App\Models\Task;
use App\Models\TaskAttachment;
use App\Support\Tasks\Attachments;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Salva il file sul disco privato e lo registra sul task.
 */
class AddTaskAttachmentCommandHandler implements CommandHandlerInterface
{
    /**
     * Salva l'allegato.
     *
     * @param AddTaskAttachmentCommand $command Task e file.
     *
     * @return TaskAttachment
     */
    public function handle(AddTaskAttachmentCommand $command): TaskAttachment
    {
        $task = Task::findOrFail($command->taskId);
        $file = $command->file;
        $path = $file->store(Attachments::folder($task->id), Attachments::DISK);

        return $task->attachments()->create([
            'name' => mb_substr($file->getClientOriginalName(), 0, 255),
            'path' => (string) $path,
            'mime' => (string) ($file->getMimeType() ?? 'application/octet-stream'),
            'size' => (int) $file->getSize(),
        ]);
    }
}
