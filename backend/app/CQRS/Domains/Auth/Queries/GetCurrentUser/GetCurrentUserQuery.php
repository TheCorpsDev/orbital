<?php

namespace App\CQRS\Domains\Auth\Queries\GetCurrentUser;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query dell'utente corrente con lo stato del primo avvio (chiamata a ogni apertura dell'app).
 */
#[DoNotLog]
#[QueryHandler(GetCurrentUserQueryHandler::class)]
readonly class GetCurrentUserQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente autenticato.
     */
    public function __construct(
        public int $userId,
    ) {}
}
