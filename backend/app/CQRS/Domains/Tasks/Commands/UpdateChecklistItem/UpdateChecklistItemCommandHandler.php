<?php

namespace App\CQRS\Domains\Tasks\Commands\UpdateChecklistItem;

use App\Models\TaskActivity;
use App\Enums\TaskActivityType;
use App\Models\TaskChecklistItem;
use App\CQRS\Domains\Tasks\Support\TaskRules;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Aggiorna la voce; le spunte dello stesso giorno confluiscono in un'unica attività.
 */
class UpdateChecklistItemCommandHandler implements CommandHandlerInterface
{
    /**
     * Aggiorna la voce.
     *
     * @param UpdateChecklistItemCommand $command Voce e modifiche.
     *
     * @return TaskChecklistItem
     */
    public function handle(UpdateChecklistItemCommand $command): TaskChecklistItem
    {
        $item = TaskChecklistItem::with('task')->findOrFail($command->itemId);
        $completed = $command->done === true && ! $item->done;

        $item->update(array_filter(['done' => $command->done, 'text' => $command->text], fn ($v) => $v !== null));

        if ($completed) {
            $this->logCompleted($item);
        }

        return $item;
    }

    /**
     * Incrementa l'attività "N voci completate" di oggi o ne crea una nuova.
     *
     * @param TaskChecklistItem $item Voce appena spuntata.
     *
     * @return void
     */
    private function logCompleted(TaskChecklistItem $item): void
    {
        $today = TaskActivity::query()
            ->where('task_id', $item->task_id)
            ->where('type', TaskActivityType::ChecklistCompleted)
            ->where('created_at', '>=', now()->startOfDay())
            ->latest('id')
            ->first();

        if ($today !== null) {
            $today->update(['data' => ['count' => (int) ($today->data['count'] ?? 0) + 1]]);

            return;
        }

        TaskRules::log($item->task, TaskActivityType::ChecklistCompleted, ['count' => 1]);
    }
}
