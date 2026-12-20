<?php

namespace App\CQRS\Domains\Notifications\Commands\MarkNotificationsRead;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che segna come lette alcune notifiche o tutte.
 */
#[CommandHandler(MarkNotificationsReadCommandHandler::class)]
readonly class MarkNotificationsReadCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int>|null $ids Notifiche da segnare; null per tutte.
     */
    public function __construct(
        public ?array $ids = null,
    ) {}
}
