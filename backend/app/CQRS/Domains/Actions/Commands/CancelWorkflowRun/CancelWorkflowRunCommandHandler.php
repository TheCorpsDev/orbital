<?php

namespace App\CQRS\Domains\Actions\Commands\CancelWorkflowRun;

use App\Models\WorkflowRun;
use App\Jobs\SyncRepositoryJob;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Annulla l'esecuzione su GitHub; lo stato finale arriva con la sincronizzazione.
 */
class CancelWorkflowRunCommandHandler implements CommandHandlerInterface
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
     * Annulla l'esecuzione.
     *
     * @param CancelWorkflowRunCommand $command Esecuzione.
     *
     * @return WorkflowRun
     */
    public function handle(CancelWorkflowRunCommand $command): WorkflowRun
    {
        $run = WorkflowRun::with('repository.installation')->findOrFail($command->runId);
        $this->github->cancel($run->repository, $run->github_id);
        SyncRepositoryJob::dispatch($run->repository_id);

        return $run;
    }
}
