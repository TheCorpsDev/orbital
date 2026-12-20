<?php

namespace App\CQRS\Domains\Roles\Queries\ListRoles;

use App\Models\RepositoryRole;
use Illuminate\Database\Eloquent\Collection;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce i ruoli in ordine di posizione, con quanti repository li usano.
 */
class ListRolesQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param ListRolesQuery $query Query senza parametri.
     *
     * @return Collection<int, RepositoryRole>
     */
    public function handle(ListRolesQuery $query): Collection
    {
        return RepositoryRole::query()->withCount('repositories')->orderBy('position')->orderBy('id')->get();
    }
}
