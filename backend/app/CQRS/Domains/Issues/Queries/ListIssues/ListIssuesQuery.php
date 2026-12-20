<?php

namespace App\CQRS\Domains\Issues\Queries\ListIssues;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query delle issue dei repository visibili.
 */
#[DoNotLog]
#[QueryHandler(ListIssuesQueryHandler::class)]
readonly class ListIssuesQuery implements QueryInterface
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
