<?php

namespace App\CQRS\Domains\Projects\Queries\ListProjects;

use App\Models\Project;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce i progetti con almeno un repository seguito, nel loro ordine, con insiemi e repository seguiti.
 * Ci sono anche quelli rimasti senza repository (per esempio eliminato da GitHub): altrimenti non si potrebbe
 * ricollegarne uno né ritrovare i task. Restano nascosti quelli i cui repository non si seguono più.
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
            ->where(fn ($q) => $q
                ->whereHas('repositories', fn ($r) => $r->where('is_followed', true))
                ->orWhereDoesntHave('repositories'))
            ->with(['groups', 'repositories' => fn ($q) => $q->where('is_followed', true)])
            ->withCount('tasks')
            ->orderBy('position')
            ->orderBy('name')
            ->get();
    }
}
