<?php

namespace App\CQRS\Domains\AI\Queries\GetTaskDraft;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query di una bozza dettata su Telegram, per completarla nel modulo dell'app.
 */
#[DoNotLog]
#[QueryHandler(GetTaskDraftQueryHandler::class)]
readonly class GetTaskDraftQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente (vede solo le proprie bozze).
     * @param string $draftId Bozza.
     */
    public function __construct(
        public int $userId,
        public string $draftId,
    ) {}
}
