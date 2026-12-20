<?php

namespace App\CQRS\Domains\Projects\Queries\GetProjectLogo;

use App\Models\Project;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Trova il progetto solo se ha un logo.
 */
class GetProjectLogoQueryHandler implements QueryHandlerInterface
{
    /**
     * Esegue la query.
     *
     * @param GetProjectLogoQuery $query Progetto richiesto.
     *
     * @return Project
     */
    public function handle(GetProjectLogoQuery $query): Project
    {
        return Project::query()->whereNotNull('logo_path')->findOrFail($query->projectId);
    }
}
