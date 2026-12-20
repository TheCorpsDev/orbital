<?php

namespace App\CQRS\Domains\Auth\Queries\GetCurrentUser;

use App\Models\User;
use App\Models\Group;
use App\Models\Repository;
use App\Data\Auth\CurrentUserData;
use App\Models\GitHubInstallation;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce l'utente con i contatori che il frontend usa per guidare il primo avvio.
 */
class GetCurrentUserQueryHandler implements QueryHandlerInterface
{
    /**
     * Carica l'utente e lo stato di configurazione dell'app.
     *
     * @param GetCurrentUserQuery $query Utente autenticato.
     *
     * @return CurrentUserData
     */
    public function handle(GetCurrentUserQuery $query): CurrentUserData
    {
        return new CurrentUserData(
            user: User::findOrFail($query->userId),
            hasInstallation: GitHubInstallation::query()->exists(),
            followedRepositoriesCount: Repository::followed()->count(),
            groupsCount: Group::query()->count(),
        );
    }
}
