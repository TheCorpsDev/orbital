<?php

namespace App\CQRS\Domains\Auth\Queries\ListSessions;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query delle sessioni attive (token Sanctum dell'utente).
 */
#[DoNotLog]
#[QueryHandler(ListSessionsQueryHandler::class)]
readonly class ListSessionsQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     * @param int $currentTokenId Token della richiesta (per "Questo browser").
     */
    public function __construct(
        public int $userId,
        public int $currentTokenId,
    ) {}
}
