<?php

namespace App\CQRS\Domains\Tasks\Queries\GetBoardTasks;

use App\Models\Task;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\Models\BoardColumn;
use App\Support\Tasks\Boards;
use App\Support\Tasks\BoardOwner;
use App\Support\Tasks\TaskGroups;
use App\Support\Tasks\TaskFilters;
use Illuminate\Database\Eloquent\Builder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Distribuisce i task nelle colonne mostrate (la propria se visibile, altrimenti quella
 * con lo stesso significato) leggendo solo i campi minimi, poi carica i dati completi
 * della sola pagina richiesta di ogni colonna. Le colonne Da fare sono ordinate per priorità
 * (dalla più alta) e, a parità, per posizione; le altre solo per posizione.
 */
class GetBoardTasksQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetBoardTasksQuery $query Board, filtri e pagine.
     *
     * @return list<array{column: BoardColumn, total: int, tasks: list<Task>}>
     */
    public function handle(GetBoardTasksQuery $query): array
    {
        $columns = Boards::columns(BoardOwner::from($query->projectId, $query->areaId))->values();

        if ($columns->isEmpty()) {
            return [];
        }

        $visible = $columns->keyBy('id');
        $byCategory = $columns->groupBy(fn (BoardColumn $c) => $c->category->value);
        $placeOf = fn (object $t) => $visible->has($t->board_column_id)
            ? $t->board_column_id
            : ($byCategory->get($t->status)?->first()->id ?? $columns->first()->id);

        // Per smistare i task bastano righe semplici: i modelli si creano solo per quelli mostrati.
        $all = TaskFilters::apply(Task::query(), [...$query->filters, 'project_id' => $query->projectId, 'area_id' => $query->areaId])
            ->orderBy('position')->orderBy('id')
            ->toBase()
            ->get(['id', 'board_column_id', 'status', 'priority']);
        $grouped = $all->groupBy($placeOf)->map(fn ($tasks, int $columnId) => $visible[$columnId]->category === TaskStatus::Todo
            ? $tasks->sortBy(fn (object $t) => TaskPriority::from($t->priority)->rank())->values()
            : $tasks);

        $pages = $columns->mapWithKeys(fn (BoardColumn $c) => [
            $c->id => ($grouped->get($c->id) ?? collect())->take($query->limits[$c->id] ?? $query->perColumn)->pluck('id'),
        ]);

        $loaded = Task::query()
            ->with(['project.groups', 'area', 'pullRequest:id,number,title,state,ci_status', 'issue:id,number,title'])
            ->withCount(['checklist', 'checklist as checklist_done_count' => fn (Builder $q) => $q->where('done', true)])
            ->whereKey($pages->flatten()->all())
            ->get()
            ->keyBy('id');
        TaskGroups::annotate($loaded);

        return $columns->map(fn (BoardColumn $c) => [
            'column' => $c,
            'total' => ($grouped->get($c->id) ?? collect())->count(),
            'tasks' => $pages[$c->id]->map(fn (int $id) => $loaded[$id])->values()->all(),
        ])->all();
    }
}
