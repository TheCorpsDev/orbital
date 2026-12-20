<?php

namespace App\CQRS\Domains\Agents\Queries\ListAgentTokens;

use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Chiavi degli agenti MCP di un utente, dalla più recente.
 */
#[QueryHandler(ListAgentTokensQueryHandler::class)]
readonly class ListAgentTokensQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Proprietario delle chiavi.
     */
    public function __construct(
        public int $userId,
    ) {}
}
