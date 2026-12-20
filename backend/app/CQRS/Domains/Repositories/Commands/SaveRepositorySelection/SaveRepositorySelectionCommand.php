<?php

namespace App\CQRS\Domains\Repositories\Commands\SaveRepositorySelection;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che salva in blocco quali repository seguire e in quali insiemi (Primo avvio · Continua).
 */
#[CommandHandler(SaveRepositorySelectionCommandHandler::class)]
readonly class SaveRepositorySelectionCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<array{id: int, is_followed: bool, group_ids: list<int>}> $items Scelte per ogni repository.
     */
    public function __construct(
        public array $items,
    ) {}
}
