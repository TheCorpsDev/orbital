<?php

namespace App\CQRS\Domains\Tasks\Commands\MoveTask;

use App\Models\Task;
use App\Models\BoardColumn;
use App\Support\Tasks\Boards;
use App\Enums\TaskActivityType;
use App\Support\Tasks\BoardOwner;
use App\CQRS\Domains\Tasks\Support\TaskRules;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Inserisce il task nella colonna, vicino ai task indicati, e rinumera i task con lo stesso significato.
 * La numerazione è comune perché la board generale mostra insieme le colonne di più board: rinumerare
 * la sola colonna del task ne scombinava l'ordine rispetto agli altri.
 */
class MoveTaskCommandHandler implements CommandHandlerInterface
{
    /**
     * Sposta il task.
     *
     * @param MoveTaskCommand $command Destinazione.
     *
     * @return Task
     */
    public function handle(MoveTaskCommand $command): Task
    {
        $task = Task::findOrFail($command->taskId);
        $column = $this->column($task, BoardColumn::findOrFail($command->boardColumnId));
        $changedColumn = $task->board_column_id !== $column->id;

        $others = Task::query()->where('status', $column->category)->whereKeyNot($task->id)
            ->orderBy('position')->orderBy('id')->get(['id', 'board_column_id', 'position']);
        $ids = $others->pluck('id')->all();
        $index = $this->index($command, $ids, $others->where('board_column_id', $column->id)->pluck('id')->all());
        array_splice($ids, $index, 0, [$task->id]);

        $current = $others->pluck('position', 'id');
        foreach ($ids as $position => $id) {
            if ($id !== $task->id && $current[$id] !== $position) {
                Task::query()->whereKey($id)->update(['position' => $position]);
            }
        }

        $task->update([
            'board_column_id' => $column->id,
            'status' => $column->category,
            'position' => $index,
            'completed_at' => $column->category->isCompleted() ? ($task->completed_at ?? now()) : null,
        ]);

        if ($changedColumn) {
            TaskRules::log($task, TaskActivityType::StatusChanged, ['status' => $column->name]);
        }

        return $task;
    }

    /**
     * Colonna di arrivo nella board del task. Riordinando nella vista generale (colonna di un'altra board
     * ma con lo stesso significato) il task resta nella colonna in cui è già.
     *
     * @param Task $task Task spostato.
     * @param BoardColumn $target Colonna su cui è stato rilasciato.
     *
     * @return BoardColumn
     */
    private function column(Task $task, BoardColumn $target): BoardColumn
    {
        $owner = BoardOwner::of($task);
        $column = Boards::resolve($owner, $target);

        if ($column->id === $target->id) {
            return $column;
        }

        return Boards::columns($owner)->first(fn (BoardColumn $c) => $c->id === $task->board_column_id && $c->category === $target->category) ?? $column;
    }

    /**
     * Punto di inserimento: prima o dopo il vicino indicato, altrimenti all'indice della colonna.
     *
     * @param MoveTaskCommand $command Destinazione.
     * @param list<int> $ids Task con lo stesso significato, in ordine.
     * @param list<int> $columnIds Quelli della colonna di arrivo, in ordine.
     *
     * @return int
     */
    private function index(MoveTaskCommand $command, array $ids, array $columnIds): int
    {
        $before = array_search($command->beforeId, $ids, true);
        if ($before !== false) {
            return $before;
        }

        $after = array_search($command->afterId, $ids, true);
        if ($after !== false) {
            return $after + 1;
        }

        if (isset($columnIds[$command->position])) {
            return (int) array_search($columnIds[$command->position], $ids, true);
        }

        return $columnIds === [] ? count($ids) : (int) array_search(end($columnIds), $ids, true) + 1;
    }
}
