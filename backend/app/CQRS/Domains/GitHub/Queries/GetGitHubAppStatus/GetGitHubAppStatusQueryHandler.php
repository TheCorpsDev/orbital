<?php

namespace App\CQRS\Domains\GitHub\Queries\GetGitHubAppStatus;

use App\Models\GitHubInstallation;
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
        $configured = (bool) config('github.app.id')
            && (bool) $slug
            && is_readable(base_path((string) config('github.app.private_key_path')));

        return new GitHubAppStatusData(
            configured: $configured,
            installUrl: $slug ? "https://github.com/apps/{$slug}/installations/new" : null,
            installations: GitHubInstallation::query()->withCount('repositories')->orderBy('account_login')->get(),
        );
    }
}
