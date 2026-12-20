<?php

namespace App\CQRS\Domains\PullRequests\Queries\GetPullRequest;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query del Dettaglio pull request: controlli, file, attività e novità della versione.
 */
#[DoNotLog]
#[QueryHandler(GetPullRequestQueryHandler::class)]
readonly class GetPullRequestQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $pullRequestId Pull request richiesta.
     */
    public function __construct(
        public int $pullRequestId,
    ) {}
}
