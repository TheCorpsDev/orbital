<?php

namespace App\CQRS\Domains\AI\Commands\SaveGroqKey;

use App\CQRS\Contracts\Attributes\Sensitive;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che verifica e salva (cifrata) la chiave Groq dell'utente.
 */
#[CommandHandler(SaveGroqKeyCommandHandler::class)]
readonly class SaveGroqKeyCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $userId Utente.
     * @param string $key Chiave API (censurata nel log).
     */
    public function __construct(
        public int $userId,
        #[Sensitive] public string $key,
    ) {}
}
