<?php

namespace App\CQRS\Domains\Actions\Queries\GetWorkflowRun;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query del Dettaglio esecuzione: job, step e artefatti.
 */
#[DoNotLog]
#[QueryHandler(GetWorkflowRunQueryHandler::class)]
readonly class GetWorkflowRunQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $runId Esecuzione (identificativo locale).
     */
    public function __construct(
        public int $runId,
    ) {}
}
