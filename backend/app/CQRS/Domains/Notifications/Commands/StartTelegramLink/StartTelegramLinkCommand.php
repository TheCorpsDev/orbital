<?php

namespace App\CQRS\Domains\Notifications\Commands\StartTelegramLink;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che genera il codice da inviare al bot per collegare la chat.
 */
#[CommandHandler(StartTelegramLinkCommandHandler::class)]
readonly class StartTelegramLinkCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $userId Utente che collega la chat (il bot userà le sue impostazioni AI).
     */
    public function __construct(
        public ?int $userId = null,
    ) {}
}
