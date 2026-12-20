<?php

namespace App\CQRS\Domains\Projects\Queries\ListProjects;

use App\Models\Project;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce i progetti con almeno un repository seguito, nel loro ordine, con insiemi e repository seguiti.
 */
class ListProjectsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListProjectsQuery $query Query senza parametri.
     *
     * @return Collection<int, Project>
     */
    public function handle(ListProjectsQuery $query): Collection
    {
        return Project::query()
            ->whereHas('repositories', fn ($q) => $q->where('is_followed', true))
            ->with(['groups', 'repositories' => fn ($q) => $q->where('is_followed', true)])
            ->withCount('tasks')
            ->orderBy('position')
            ->orderBy('name')
            ->get();
    }
}
