<?php

namespace App\CQRS\Domains\Tasks\Queries\GetTaskAttachment;

use App\Models\TaskAttachment;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Trova l'allegato solo se appartiene al task indicato.
 */
class GetTaskAttachmentQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetTaskAttachmentQuery $query Task e allegato.
     *
     * @return TaskAttachment
     */
    public function handle(GetTaskAttachmentQuery $query): TaskAttachment
    {
        return TaskAttachment::query()->where('task_id', $query->taskId)->findOrFail($query->attachmentId);
    }
}
