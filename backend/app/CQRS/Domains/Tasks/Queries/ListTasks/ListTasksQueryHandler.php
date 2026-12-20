<?php

namespace App\CQRS\Domains\Tasks\Queries\ListTasks;

use App\Models\Task;
use App\Support\Tasks\TaskGroups;
use App\Support\Tasks\TaskFilters;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Elenca i task per colonna e posizione.
 */
class ListTasksQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListTasksQuery $query Filtri.
     *
     * @return Collection<int, Task>
     */
    public function handle(ListTasksQuery $query): Collection
    {
        $f = $query->filters;

        $query = TaskFilters::apply(
            Task::query()
                ->with(['project.groups', 'area', 'pullRequest:id,number,title,state,ci_status', 'issue:id,number,title'])
                ->withCount(['checklist', 'checklist as checklist_done_count' => fn (Builder $q) => $q->where('done', true)]),
            $f,
        );

        $tasks = $query->orderBy('status')->orderBy('position')->orderBy('id')
            ->when(isset($f['limit']), fn (Builder $q) => $q->offset((int) ($f['offset'] ?? 0))->limit((int) $f['limit']))
            ->get();
        TaskGroups::annotate($tasks);

        return $tasks;
    }
}
