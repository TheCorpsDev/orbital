<?php

namespace App\CQRS\Domains\Tasks\Queries\GetBoardTasks;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query della Kanban: colonne della board con il totale dei task e solo la prima pagina
 * di ciascuna (le colonne si allungano su richiesta con "Mostra altri").
 */
#[DoNotLog]
#[QueryHandler(GetBoardTasksQueryHandler::class)]
readonly class GetBoardTasksQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $projectId Board di un progetto, null per quella generale.
     * @param array<string, mixed> $filters Filtri dei task (insieme, priorità, ricerca).
     * @param int $perColumn Task per colonna di default.
     * @param array<int, int> $limits Task richiesti per singola colonna (id colonna → quanti).
     * @param int|null $areaId Area (al posto del progetto).
     */
    public function __construct(
        public ?int $projectId,
        public array $filters,
        public int $perColumn,
        public array $limits = [],
        public ?int $areaId = null,
    ) {}
}
