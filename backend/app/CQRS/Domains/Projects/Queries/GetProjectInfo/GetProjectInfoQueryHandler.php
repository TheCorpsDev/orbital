<?php

namespace App\CQRS\Domains\Projects\Queries\GetProjectInfo;

use App\Models\Repository;
use App\Models\RepositoryRole;
use App\Support\BusinessRules;
use Illuminate\Support\Facades\Cache;
use App\Support\GitHub\GitHubRepositoryClient;
use App\Exceptions\GitHub\GitHubAppNotConfiguredException;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Queries\QueryHandlerInterface;

/**
 * Raccoglie da GitHub descrizione, sito, argomenti, licenza, numeri, linguaggi, contributori e ultima release.
 * Le quattro letture partono in parallelo. La cache risponde subito anche oltre la scadenza: il dato
 * vecchio torna all'istante e quello nuovo si rilegge da GitHub dopo la risposta, così la scheda non aspetta.
 */
class GetProjectInfoQueryHandler implements QueryHandlerInterface
{
    /** Contributori mostrati nella scheda. */
    private const int TOP_CONTRIBUTORS = 8;

    /**
     * Crea una nuova istanza.
     *
     * @param GitHubRepositoryClient $github Client dei repository.
     */
    public function __construct(
        private GitHubRepositoryClient $github,
    ) {}

    /**
     * Esegue la query.
     *
     * @param GetProjectInfoQuery $query Progetto richiesto.
     *
     * @return array<string, mixed>
     */
    public function handle(GetProjectInfoQuery $query): array
    {
        $repository = Repository::with('installation')
            ->where('project_id', $query->projectId)
            ->when($query->repositoryId !== null, fn ($q) => $q->whereKey($query->repositoryId))
            ->orderByDesc(RepositoryRole::query()->select('is_main')->whereColumn('repository_roles.id', 'repositories.project_role_id'))
            ->orderBy('name')
            ->firstOrFail();
        $key = 'project-info:' . $repository->id;

        if ($query->fresh) {
            Cache::forget($key);
        }

        return Cache::flexible(
            $key,
            [BusinessRules::PROJECT_INFO_CACHE_SECONDS, BusinessRules::PROJECT_INFO_STALE_SECONDS],
            fn () => $this->collect($repository),
        );
    }

    /**
     * Legge i dati da GitHub; ciò che non arriva resta vuoto o ricade sui dati sincronizzati.
     *
     * @param Repository $repository Repository del progetto.
     *
     * @return array<string, mixed>
     */
    private function collect(Repository $repository): array
    {
        try {
            ['details' => $details, 'languages' => $languages, 'contributors' => $contributors, 'release' => $release] = $this->github->projectInfo($repository);
            $details ??= [];
        } catch (GitHubAppNotConfiguredException) {
            // In locale senza GitHub App: solo i dati già sincronizzati.
            [$details, $languages, $contributors, $release] = [[], [], [], null];
        }
        $totalBytes = array_sum($languages) ?: 1;

        return [
            'available' => $details !== [],
            'description' => $details['description'] ?? $repository->description,
            'homepage' => $this->safeUrl($details['homepage'] ?? null),
            'topics' => array_values((array) ($details['topics'] ?? [])),
            'license' => $details['license']['spdx_id'] ?? null,
            'license_name' => $details['license']['name'] ?? null,
            'stars' => (int) ($details['stargazers_count'] ?? 0),
            'forks' => (int) ($details['forks_count'] ?? 0),
            'watchers' => (int) ($details['subscribers_count'] ?? 0),
            'open_issues' => (int) ($details['open_issues_count'] ?? 0),
            'size_kb' => (int) ($details['size'] ?? 0),
            'default_branch' => $details['default_branch'] ?? $repository->default_branch,
            'visibility' => $details['visibility'] ?? ($repository->is_private ? 'private' : 'public'),
            'is_fork' => (bool) ($details['fork'] ?? false),
            'is_template' => (bool) ($details['is_template'] ?? false),
            'archived' => (bool) ($details['archived'] ?? $repository->is_archived),
            'created_at' => $details['created_at'] ?? null,
            'pushed_at' => $details['pushed_at'] ?? $repository->pushed_at?->toIso8601String(),
            'html_url' => $repository->html_url,
            'owner_avatar_url' => $details['owner']['avatar_url'] ?? null,
            'languages' => collect($languages)
                ->sortDesc()
                ->map(fn (int $bytes, string $name) => ['name' => $name, 'percent' => round($bytes * 100 / $totalBytes, 1)])
                ->values()
                ->all(),
            'contributors_count' => count($contributors),
            'contributors' => collect($contributors)
                ->filter(fn (array $c) => ($c['type'] ?? 'User') !== 'Bot')
                ->take(self::TOP_CONTRIBUTORS)
                ->map(fn (array $c) => [
                    'login' => (string) ($c['login'] ?? ''),
                    'avatar_url' => $c['avatar_url'] ?? null,
                    'html_url' => $c['html_url'] ?? null,
                    'contributions' => (int) ($c['contributions'] ?? 0),
                ])
                ->values()
                ->all(),
            'release' => $release ? [
                'tag' => (string) ($release['tag_name'] ?? ''),
                'name' => $release['name'] ?? null,
                'published_at' => $release['published_at'] ?? null,
                'html_url' => $release['html_url'] ?? null,
            ] : null,
            'fetched_at' => now()->toIso8601String(),
        ];
    }

    /**
     * Accetta solo indirizzi http(s): la homepage arriva da GitHub e finisce in un link cliccabile.
     *
     * @param mixed $url Valore ricevuto da GitHub.
     *
     * @return string|null
     */
    private function safeUrl(mixed $url): ?string
    {
        return is_string($url) && preg_match('#^https?://#i', $url) === 1 ? $url : null;
    }
}
