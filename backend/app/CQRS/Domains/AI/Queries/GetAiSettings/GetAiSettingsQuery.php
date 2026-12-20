<?php

namespace App\CQRS\Domains\AI\Queries\GetAiSettings;

use App\CQRS\Contracts\Attributes\DoNotLog;
use TheCorps\LaravelCqrs\Contracts\Attributes\Queries\QueryHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryInterface;

/**
 * Query delle impostazioni AI dell'utente (senza la chiave in chiaro).
 */
#[DoNotLog]
#[QueryHandler(GetAiSettingsQueryHandler::class)]
readonly class GetAiSettingsQuery implements QueryInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     */
    public function __construct(
        public int $userId,
    ) {}
}
