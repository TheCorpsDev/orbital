<?php

namespace App\CQRS\Domains\AI\Queries\GetTaskDraft;

use App\Models\TaskDraft;
use App\Enums\TaskDraftStatus;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Trova la bozza dell'utente ancora da confermare e non scaduta.
 */
class GetTaskDraftQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetTaskDraftQuery $query Utente e bozza.
     *
     * @return TaskDraft
     */
    public function handle(GetTaskDraftQuery $query): TaskDraft
    {
        return TaskDraft::query()
            ->where('user_id', $query->userId)
            ->where('status', TaskDraftStatus::Pending)
            ->where('expires_at', '>', now())
            ->findOrFail($query->draftId);
    }
}
