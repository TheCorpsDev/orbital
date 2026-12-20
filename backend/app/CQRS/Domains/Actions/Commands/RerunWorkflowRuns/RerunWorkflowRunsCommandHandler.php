<?php

namespace App\CQRS\Domains\Actions\Commands\RerunWorkflowRuns;

use App\Models\WorkflowRun;
use App\Jobs\SyncRepositoryJob;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Chiede a GitHub di rieseguire e segna le esecuzioni come in coda.
 */
class RerunWorkflowRunsCommandHandler implements CommandHandlerInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param GitHubRepositoryClient $github Client dei repository.
     */
    public function __construct(
        private GitHubRepositoryClient $github,
    ) {}

    /**
     * Esegue le riesecuzioni.
     *
     * @param RerunWorkflowRunsCommand $command Esecuzioni e modalità.
     *
     * @return int Numero di esecuzioni riavviate.
     */
    public function handle(RerunWorkflowRunsCommand $command): int
    {
        $runs = WorkflowRun::with('repository.installation')->whereKey($command->runIds)->get();

        foreach ($runs as $run) {
            $this->github->rerun($run->repository, $run->github_id, $command->failedOnly);
            $run->update(['status' => 'queued', 'conclusion' => null]);
            SyncRepositoryJob::dispatch($run->repository_id);
        }

        return $runs->count();
    }
}
