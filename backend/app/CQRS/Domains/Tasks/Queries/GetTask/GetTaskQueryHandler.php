<?php

namespace App\CQRS\Domains\Tasks\Queries\GetTask;

use App\Models\Task;
use App\Support\Tasks\TaskGroups;
use Illuminate\Database\Eloquent\Builder;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Carica il task con tutte le relazioni del dettaglio.
 */
class GetTaskQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetTaskQuery $query Task richiesto.
     *
     * @return Task
     */
    public function handle(GetTaskQuery $query): Task
    {
        $task = Task::with(['project.groups', 'area', 'group.tasks.project', 'group.tasks.column', 'pullRequest:id,number,title,state,ci_status', 'issue:id,number,title', 'checklist', 'activities', 'attachments'])
            ->withCount(['checklist', 'checklist as checklist_done_count' => fn (Builder $q) => $q->where('done', true)])
            ->findOrFail($query->taskId);
        TaskGroups::annotate([$task]);

        return $task;
    }
}
