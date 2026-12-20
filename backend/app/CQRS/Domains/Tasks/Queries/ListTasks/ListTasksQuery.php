<?php

namespace App\CQRS\Domains\Tasks\Queries\ListTasks;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query dei task della board (Kanban, Lista, Calendario).
 */
#[DoNotLog]
#[QueryHandler(ListTasksQueryHandler::class)]
readonly class ListTasksQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param array{project_id?: int, group_id?: int, priority?: string, status?: string, search?: string, limit?: int, offset?: int} $filters Filtri (con limit: una pagina).
     */
    public function __construct(
        public array $filters = [],
    ) {}
}
