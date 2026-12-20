<?php

namespace App\CQRS\Domains\Groups\Queries\ListGroups;

use App\Models\Group;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Elenca gli insiemi ordinati per posizione.
 */
class ListGroupsQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListGroupsQuery $query Query senza parametri.
     *
     * @return Collection<int, Group>
     */
    public function handle(ListGroupsQuery $query): Collection
    {
        return Group::query()
            ->orderBy('position')
            ->orderBy('id')
            ->get();
    }
}
