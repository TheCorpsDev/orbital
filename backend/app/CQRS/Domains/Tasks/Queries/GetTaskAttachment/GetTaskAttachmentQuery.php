<?php

namespace App\CQRS\Domains\Tasks\Queries\GetTaskAttachment;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query di un allegato di un task (per servirne il file).
 */
#[DoNotLog]
#[QueryHandler(GetTaskAttachmentQueryHandler::class)]
readonly class GetTaskAttachmentQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task.
     * @param int $attachmentId Allegato richiesto.
     */
    public function __construct(
        public int $taskId,
        public int $attachmentId,
    ) {}
}
