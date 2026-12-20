<?php

namespace App\Support\Tasks;

use App\Models\Task;
use Illuminate\Support\Collection;

/**
 * Riepilogo dei gruppi di task creati per più progetti: posizione della copia ("1 di 6") e avanzamento.
 */
final class TaskGroups
{
    /**
     * Aggiunge a ogni task di un gruppo l'attributo group_summary {id, index, total, done}.
     *
     * @param iterable<Task> $tasks Task già caricati.
     *
     * @return void
     */
    public static function annotate(iterable $tasks): void
    {
        $tasks = collect($tasks);
        $groupIds = $tasks->pluck('task_group_id')->filter()->unique()->values();

        if ($groupIds->isEmpty()) {
            return;
        }

        /** @var Collection<int, Collection<int, Task>> $members */
        $members = Task::query()->whereIn('task_group_id', $groupIds)->orderBy('id')
            ->get(['id', 'task_group_id', 'status'])
            ->groupBy('task_group_id');

        foreach ($tasks as $task) {
            $group = $members->get((int) $task->task_group_id);
            if ($task->task_group_id === null || $group === null) {
                continue;
            }

            $task->setAttribute('group_summary', [
                'id' => $task->task_group_id,
                'index' => $group->search(fn (Task $t) => $t->id === $task->id) + 1,
                'total' => $group->count(),
                'done' => $group->filter(fn (Task $t) => $t->status->isCompleted())->count(),
            ]);
        }
    }
}
