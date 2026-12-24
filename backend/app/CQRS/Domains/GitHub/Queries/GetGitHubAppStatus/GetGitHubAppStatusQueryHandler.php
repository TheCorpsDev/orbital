<?php

namespace App\CQRS\Domains\GitHub\Queries\GetGitHubAppStatus;

use App\Models\GitHubInstallation;
use App\Support\GitHub\GitHubAppConfig;
use App\Data\GitHub\GitHubAppStatusData;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Restituisce configurazione e installazioni della GitHub App.
 */
class GetGitHubAppStatusQueryHandler implements QueryHandlerInterface
{
    /**
     * Calcola lo stato dell'app.
     *
     * @param GetGitHubAppStatusQuery $query Query senza parametri.
     *
     * @return GitHubAppStatusData
     */
    public function handle(GetGitHubAppStatusQuery $query): GitHubAppStatusData
    {
        $slug = config('github.app.slug');

        return new GitHubAppStatusData(
            configured: GitHubAppConfig::configured(),
            installUrl: $slug ? "https://github.com/apps/{$slug}/installations/new" : null,
            installations: GitHubInstallation::query()->withCount('repositories')->orderBy('account_login')->get(),
        );
    }
}
