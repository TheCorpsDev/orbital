<?php

namespace App\CQRS\Domains\Tasks\Commands\UpdateTask;

use App\Models\Task;
use App\Models\Issue;
use App\Models\BoardColumn;
use App\Models\PullRequest;
use App\Support\Tasks\Boards;
use App\Enums\TaskActivityType;
use App\Support\Tasks\BoardOwner;
use App\CQRS\Domains\Tasks\Support\TaskRules;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Applica le modifiche e registra in cronologia stato, priorità, scadenza e collegamento.
 */
class UpdateTaskCommandHandler implements CommandHandlerInterface
{
    /**
     * Aggiorna il task.
     *
     * @param UpdateTaskCommand $command Task e modifiche.
     *
     * @return Task
     */
    public function handle(UpdateTaskCommand $command): Task
    {
        $task = Task::findOrFail($command->taskId);
        $changes = $command->changes;

        // Progetto oppure area: scegliere l'uno toglie l'altro (e un'area non ha collegamenti).
        if (isset($changes['area_id'])) {
            $changes = [...$changes, 'project_id' => null, 'pull_request_id' => null, 'issue_id' => null];
        } elseif (isset($changes['project_id'])) {
            $changes['area_id'] = null;
        }

        // Un solo collegamento: impostarne uno toglie l'altro.
        if (($changes['pull_request_id'] ?? null) !== null) {
            $changes['issue_id'] = null;
        }
        if (($changes['issue_id'] ?? null) !== null) {
            $changes['pull_request_id'] = null;
        }

        $column = $this->targetColumn($task, $changes);
        unset($changes['board_column_id'], $changes['status']);

        if ($column !== null && $column->id !== $task->board_column_id) {
            $changes = [...$changes, ...TaskRules::placeIn($task, $column)];
        }

        $before = $task->replicate();
        $task->update($changes);
        $this->logChanges($before, $task);

        if ($command->applyToGroup && $task->task_group_id !== null) {
            $shared = array_intersect_key($changes, array_flip(['title', 'description', 'priority', 'type']));
            if ($shared !== []) {
                Task::query()->where('task_group_id', $task->task_group_id)->whereKeyNot($task->id)->update($shared);
            }
        }

        return $task;
    }

    /**
     * Colonna di arrivo: quella scelta, quella del nuovo stato o, cambiando progetto,
     * quella con lo stesso significato nella board del nuovo progetto.
     *
     * @param Task $task Task attuale.
     * @param array<string, mixed> $changes Modifiche richieste.
     *
     * @return BoardColumn|null
     */
    private function targetColumn(Task $task, array $changes): ?BoardColumn
    {
        $owner = array_key_exists('project_id', $changes) || array_key_exists('area_id', $changes)
            ? BoardOwner::from($changes['project_id'] ?? null, $changes['area_id'] ?? null)
            : BoardOwner::of($task);

        if (isset($changes['board_column_id'])) {
            return Boards::resolve($owner, BoardColumn::findOrFail($changes['board_column_id']));
        }

        if (isset($changes['status']) && $changes['status'] !== $task->status) {
            return Boards::columnFor($owner, $changes['status']);
        }

        if (! $owner->is(BoardOwner::of($task))) {
            return $task->column ? Boards::resolve($owner, $task->column) : Boards::columnFor($owner, $task->status);
        }

        return null;
    }

    /**
     * Registra le modifiche significative.
     *
     * @param Task $before Stato precedente.
     * @param Task $after Stato aggiornato.
     *
     * @return void
     */
    private function logChanges(Task $before, Task $after): void
    {
        if ($before->board_column_id !== $after->board_column_id) {
            TaskRules::log($after, TaskActivityType::StatusChanged, ['status' => BoardColumn::query()->whereKey($after->board_column_id)->value('name') ?? $after->status->label()]);
        }

        if ($before->priority !== $after->priority) {
            TaskRules::log($after, TaskActivityType::PriorityChanged, ['priority' => $after->priority->label()]);
        }

        if ($after->pull_request_id !== null && $before->pull_request_id !== $after->pull_request_id) {
            TaskRules::log($after, TaskActivityType::Linked, ['link' => 'PR #' . PullRequest::findOrFail($after->pull_request_id)->number]);
        }

        if ($after->issue_id !== null && $before->issue_id !== $after->issue_id) {
            TaskRules::log($after, TaskActivityType::Linked, ['link' => 'issue #' . Issue::findOrFail($after->issue_id)->number]);
        }
    }
}
