<?php

namespace App\CQRS\Domains\Tasks\Commands\DeleteChecklistItem;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che elimina una voce della checklist.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(DeleteChecklistItemCommandHandler::class)]
readonly class DeleteChecklistItemCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $itemId Voce da eliminare.
     */
    public function __construct(
        public int $itemId,
    ) {}
}
