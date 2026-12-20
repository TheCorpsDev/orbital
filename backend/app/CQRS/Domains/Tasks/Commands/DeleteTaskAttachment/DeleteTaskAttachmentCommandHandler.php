<?php

namespace App\CQRS\Domains\Tasks\Commands\DeleteTaskAttachment;

use App\Models\TaskAttachment;
use App\Support\Tasks\Attachments;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Elimina il file e la sua riga.
 */
class DeleteTaskAttachmentCommandHandler implements CommandHandlerInterface
{
    /**
     * Elimina l'allegato.
     *
     * @param DeleteTaskAttachmentCommand $command Task e allegato.
     *
     * @return void
     */
    public function handle(DeleteTaskAttachmentCommand $command): void
    {
        $attachment = TaskAttachment::query()->where('task_id', $command->taskId)->findOrFail($command->attachmentId);

        Attachments::disk()->delete($attachment->path);
        $attachment->delete();
    }
}
