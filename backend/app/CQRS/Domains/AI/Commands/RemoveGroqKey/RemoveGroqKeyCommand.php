<?php

namespace App\CQRS\Domains\AI\Commands\RemoveGroqKey;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che cancella la chiave Groq dell'utente.
 */
#[CommandHandler(RemoveGroqKeyCommandHandler::class)]
readonly class RemoveGroqKeyCommand implements CommandInterface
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
