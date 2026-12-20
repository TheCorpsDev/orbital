<?php

namespace App\CQRS\Domains\Actions\Queries\GetWorkflowHealth;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query "Salute dei workflow": ultimo esito e successo a 30 giorni per progetto e workflow.
 */
#[DoNotLog]
#[QueryHandler(GetWorkflowHealthQueryHandler::class)]
readonly class GetWorkflowHealthQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $groupId Solo i repository di un insieme.
     */
    public function __construct(
        public ?int $groupId = null,
    ) {}
}
