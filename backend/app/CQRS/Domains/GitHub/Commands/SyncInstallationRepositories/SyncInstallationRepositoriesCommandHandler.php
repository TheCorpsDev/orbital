<?php

namespace App\CQRS\Domains\GitHub\Commands\SyncInstallationRepositories;

use App\Models\Repository;
use App\Models\GitHubInstallation;
use Illuminate\Support\Facades\DB;
use App\Support\GitHub\GitHubAppClient;
use App\Data\GitHub\GitHubRepositoryData;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Scarica i repository dell'installazione, crea o aggiorna quelli presenti e
 * rimuove quelli non più accessibili. La scelta "seguito" e gli insiemi restano invariati.
 */
class SyncInstallationRepositoriesCommandHandler implements CommandHandlerInterface
{
    /** Crea una nuova istanza. */
    public function __construct(
        private GitHubAppClient $client,
    ) {}

    /**
     * Sincronizza i repository.
     *
     * @param SyncInstallationRepositoriesCommand $command Installazione da sincronizzare.
     *
     * @return int Numero di repository accessibili dopo la sincronizzazione.
     */
    public function handle(SyncInstallationRepositoriesCommand $command): int
    {
        $installation = GitHubInstallation::findOrFail($command->installationId);
        // Prima la chiamata a GitHub, fuori transazione: poi upsert e pulizia insieme, così l'elenco resta coerente.
        $remote = $this->client->listInstallationRepositories($installation->github_id);

        return DB::transaction(fn (): int => $this->store($installation, $remote));
    }

    /**
     * Salva i repository letti da GitHub e toglie quelli non più accessibili.
     *
     * @param GitHubInstallation $installation Installazione sincronizzata.
     * @param list<GitHubRepositoryData> $remote Repository accessibili secondo GitHub.
     *
     * @return int Numero di repository accessibili.
     */
    private function store(GitHubInstallation $installation, array $remote): int
    {
        $seen = [];

        foreach ($remote as $repo) {
            $seen[] = $repo->githubId;

            Repository::updateOrCreate(
                ['github_id' => $repo->githubId],
                [
                    'github_installation_id' => $installation->id,
                    'owner' => $repo->owner,
                    'name' => $repo->name,
                    'full_name' => $repo->fullName,
                    'description' => $repo->description,
                    'is_private' => $repo->isPrivate,
                    'is_archived' => $repo->isArchived,
                    'language' => $repo->language,
                    'default_branch' => $repo->defaultBranch,
                    'html_url' => $repo->htmlUrl,
                    'pushed_at' => $repo->pushedAt,
                ],
            );
        }

        $installation->repositories()->whereNotIn('github_id', $seen)->delete();
        $installation->update(['repositories_synced_at' => now()]);

        return count($seen);
    }
}
