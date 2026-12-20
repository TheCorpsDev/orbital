<?php

namespace App\CQRS\Domains\Auth\Commands\RevokeSession;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che chiude una sessione attiva di un altro dispositivo.
 */
#[CommandHandler(RevokeSessionCommandHandler::class)]
readonly class RevokeSessionCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     * @param int $tokenId Token da revocare.
     */
    public function __construct(
        public int $userId,
        public int $tokenId,
    ) {}
}
