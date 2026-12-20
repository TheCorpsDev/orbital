<?php

namespace App\CQRS\Domains\Projects\Queries\GetProjectInfo;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query della scheda Info di un progetto, con i dati letti da GitHub.
 */
#[DoNotLog]
#[QueryHandler(GetProjectInfoQueryHandler::class)]
readonly class GetProjectInfoQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $projectId Progetto.
     * @param int|null $repositoryId Repository del progetto da mostrare (null: quello di codice).
     * @param bool $fresh Ignora la cache e rilegge da GitHub.
     */
    public function __construct(
        public int $projectId,
        public ?int $repositoryId = null,
        public bool $fresh = false,
    ) {}
}
