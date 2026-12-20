<?php

namespace App\CQRS\Domains\Tasks\Commands\ReorderChecklist;

use App\Models\TaskChecklistItem;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Assegna a ogni voce la posizione ricevuta.
 */
class ReorderChecklistCommandHandler implements CommandHandlerInterface
{
    /**
     * Salva l'ordine.
     *
     * @param ReorderChecklistCommand $command Nuovo ordine.
     *
     * @return void
     */
    public function handle(ReorderChecklistCommand $command): void
    {
        foreach ($command->itemIds as $position => $itemId) {
            TaskChecklistItem::query()->where('task_id', $command->taskId)->whereKey($itemId)->update(['position' => $position]);
        }
    }
}
