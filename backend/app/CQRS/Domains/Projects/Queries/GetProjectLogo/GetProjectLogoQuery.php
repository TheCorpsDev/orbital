<?php

namespace App\CQRS\Domains\Projects\Queries\GetProjectLogo;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query del progetto di cui servire il logo.
 */
#[DoNotLog]
#[QueryHandler(GetProjectLogoQueryHandler::class)]
readonly class GetProjectLogoQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $projectId Progetto.
     */
    public function __construct(
        public int $projectId,
    ) {}
}
