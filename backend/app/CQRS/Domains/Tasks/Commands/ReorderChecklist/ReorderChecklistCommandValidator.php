<?php

namespace App\CQRS\Domains\Tasks\Commands\ReorderChecklist;

use App\Models\Task;
use Illuminate\Validation\ValidationException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\ValidatesCommandInterface;

/**
 * Il nuovo ordine deve contenere tutte le voci del task esattamente una volta.
 */
class ReorderChecklistCommandValidator implements ValidatesCommandInterface
{
    /**
     * Confronta gli identificativi ricevuti con quelli del task.
     *
     * @param object $command Comando ReorderChecklistCommand.
     *
     * @return void
     */
    public function validate(object $command): void
    {
        /** @var ReorderChecklistCommand $command */
        $existing = Task::findOrFail($command->taskId)->checklist()->pluck('id')->sort()->values()->all();
        $received = collect($command->itemIds)->sort()->values()->all();

        if ($existing !== $received) {
            throw ValidationException::withMessages(['item_ids' => trans('tasks.checklist_order_mismatch')]);
        }
    }
}
