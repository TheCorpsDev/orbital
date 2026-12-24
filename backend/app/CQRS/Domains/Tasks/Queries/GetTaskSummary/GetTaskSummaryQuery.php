<?php

namespace App\CQRS\Domains\Tasks\Queries\GetTaskSummary;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query dei task per la Panoramica: quanti sono in ogni stato e solo i primi di ciascuno.
 */
#[DoNotLog]
#[QueryHandler(GetTaskSummaryQueryHandler::class)]
readonly class GetTaskSummaryQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $rows Task da restituire per ogni stato.
     */
    public function __construct(
        public int $rows,
    ) {}
}
