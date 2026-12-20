<?php

namespace App\CQRS\Domains\Tasks\Commands\AddChecklistItem;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che aggiunge una voce in fondo alla checklist.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(AddChecklistItemCommandHandler::class)]
readonly class AddChecklistItemCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task.
     * @param string $text Testo della voce.
     */
    public function __construct(
        public int $taskId,
        public string $text,
    ) {}
}
