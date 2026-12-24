<?php

namespace App\CQRS\Domains\Tasks\Queries\GetTaskSummary;

use App\Models\Task;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\Support\Tasks\TaskGroups;
use Illuminate\Support\Collection;
use Illuminate\Database\Eloquent\Builder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Conta i task per stato nel database e carica i dati completi solo dei primi di ogni stato:
 * il numero di query e la memoria usata non dipendono da quanti task ci sono.
 */
class GetTaskSummaryQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetTaskSummaryQuery $query Righe per stato.
     *
     * @return array{counts: array<string, int>, tasks: array<string, list<Task>>, next: list<Task>}
     */
    public function handle(GetTaskSummaryQuery $query): array
    {
        $totals = Task::query()->toBase()->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');
        $statuses = collect(TaskStatus::cases())->keyBy(fn (TaskStatus $status) => $status->value);

        $first = $statuses->map(fn (TaskStatus $status) => $this->ids(Task::query()->where('status', $status), $query->rows));
        $next = $this->ids($this->byPriority(Task::query()->where('status', TaskStatus::Todo)), $query->rows);

        $loaded = Task::query()->withCardData()->whereKey($first->flatten()->merge($next)->unique()->all())->get()->keyBy('id');
        TaskGroups::annotate($loaded);
        $load = fn (Collection $ids): array => $ids->map(fn (int $id) => $loaded[$id])->values()->all();

        return [
            'counts' => $statuses->map(fn (TaskStatus $status) => (int) ($totals[$status->value] ?? 0))->all(),
            'tasks' => $first->map($load)->all(),
            'next' => $load($next),
        ];
    }

    /**
     * Id dei primi task della query, nell'ordine della board.
     *
     * @param Builder<Task> $tasks Task tra cui scegliere, già ordinati se serve un criterio che viene prima della posizione.
     * @param int $rows Quanti task.
     *
     * @return Collection<int, int>
     */
    private function ids(Builder $tasks, int $rows): Collection
    {
        return $tasks->orderBy('position')->orderBy('id')->limit($rows)->pluck('id');
    }

    /**
     * Ordina i task dalla priorità più alta.
     *
     * @param Builder<Task> $tasks Task da ordinare.
     *
     * @return Builder<Task>
     */
    private function byPriority(Builder $tasks): Builder
    {
        $cases = collect(TaskPriority::cases());

        return $tasks->orderByRaw(
            'CASE priority ' . str_repeat('WHEN ? THEN ? ', $cases->count()) . 'END',
            $cases->flatMap(fn (TaskPriority $priority) => [$priority->value, $priority->rank()])->all(),
        );
    }
}
