<?php

namespace App\CQRS\Domains\Tasks\Queries\GetTask;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query del Dettaglio task con checklist e attività.
 */
#[DoNotLog]
#[QueryHandler(GetTaskQueryHandler::class)]
readonly class GetTaskQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task richiesto.
     */
    public function __construct(
        public int $taskId,
    ) {}
}
