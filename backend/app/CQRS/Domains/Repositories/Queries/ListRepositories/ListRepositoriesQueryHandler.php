<?php

namespace App\CQRS\Domains\Repositories\Queries\ListRepositories;

use App\Models\Repository;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Elenca i repository: prima i seguiti, poi per ultimo push.
 */
class ListRepositoriesQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la ricerca dei repository.
     *
     * @param ListRepositoriesQuery $query Filtri della ricerca.
     *
     * @return Collection<int, Repository>
     */
    public function handle(ListRepositoriesQuery $query): Collection
    {
        return Repository::query()
            ->with('project.groups', 'role')
            ->when($query->search, fn (Builder $q, string $search) => $q->where('full_name', 'like', '%' . $search . '%'))
            ->when($query->followed !== null, fn (Builder $q) => $q->where('is_followed', $query->followed))
            ->when($query->groupId, fn (Builder $q, int $groupId) => $q->whereHas('project.groups', fn (Builder $g) => $g->whereKey($groupId)))
            ->orderByDesc('is_followed')
            ->orderByDesc('pushed_at')
            ->orderBy('full_name')
            ->get();
    }
}
