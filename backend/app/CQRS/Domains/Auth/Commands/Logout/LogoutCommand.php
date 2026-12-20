<?php

namespace App\CQRS\Domains\Auth\Commands\Logout;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando di uscita: revoca il token usato nella richiesta o, con "ovunque", tutti i token dell'utente.
 */
#[CommandHandler(LogoutCommandHandler::class)]
readonly class LogoutCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente che esce.
     * @param int $tokenId Token Sanctum da revocare.
     * @param bool $everywhere Se true revoca tutti i token (Esci ovunque).
     */
    public function __construct(
        public int $userId,
        public int $tokenId,
        public bool $everywhere = false,
    ) {}
}
