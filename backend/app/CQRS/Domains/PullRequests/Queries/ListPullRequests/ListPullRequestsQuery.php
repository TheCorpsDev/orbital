<?php

namespace App\CQRS\Domains\PullRequests\Queries\ListPullRequests;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query delle pull request dei repository visibili (Dettaglio progetto, centro Dependabot).
 */
#[DoNotLog]
#[QueryHandler(ListPullRequestsQueryHandler::class)]
readonly class ListPullRequestsQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $repositoryId Solo un repository.
     * @param int|null $projectId Solo i repository di un progetto.
     * @param int|null $groupId Solo i repository di un insieme.
     * @param array<string, mixed> $filters Filtri specifici dell'elenco.
     * @param int $limit Numero massimo di elementi.
     */
    public function __construct(
        public ?int $repositoryId = null,
        public ?int $projectId = null,
        public ?int $groupId = null,
        public array $filters = [],
        public int $limit = 100,
    ) {}
}
