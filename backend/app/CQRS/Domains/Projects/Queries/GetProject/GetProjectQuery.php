<?php

namespace App\CQRS\Domains\Projects\Queries\GetProject;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query del Dettaglio progetto (intestazione, schede, raggruppamenti Dependabot e statistiche).
 */
#[DoNotLog]
#[QueryHandler(GetProjectQueryHandler::class)]
readonly class GetProjectQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $projectId Repository del progetto.
     */
    public function __construct(
        public int $projectId,
    ) {}
}
