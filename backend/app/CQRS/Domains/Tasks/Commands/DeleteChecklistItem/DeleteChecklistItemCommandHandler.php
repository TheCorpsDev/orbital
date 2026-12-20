<?php

namespace App\CQRS\Domains\Tasks\Commands\DeleteChecklistItem;

use App\Models\TaskChecklistItem;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Elimina la voce.
 */
class DeleteChecklistItemCommandHandler implements CommandHandlerInterface
{
    /**
     * Elimina la voce.
     *
     * @param DeleteChecklistItemCommand $command Voce.
     *
     * @return void
     */
    public function handle(DeleteChecklistItemCommand $command): void
    {
        TaskChecklistItem::findOrFail($command->itemId)->delete();
    }
}
