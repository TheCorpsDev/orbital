<?php

namespace App\CQRS\Domains\Agents\Commands\RevokeAgentToken;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che revoca una chiave: l'agente che la usa perde subito l'accesso.
 */
#[CommandHandler(RevokeAgentTokenCommandHandler::class)]
#[CommandValidator(RevokeAgentTokenCommandValidator::class)]
readonly class RevokeAgentTokenCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente che revoca.
     * @param int $tokenId Chiave da revocare.
     */
    public function __construct(
        public int $userId,
        public int $tokenId,
    ) {}
}
