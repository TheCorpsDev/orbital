<?php

namespace App\CQRS\Domains\PullRequests\Commands\SetPullRequestAutoMerge;

use App\Models\PullRequest;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Attiva o disattiva l'auto-merge con il metodo predefinito del progetto.
 */
class SetPullRequestAutoMergeCommandHandler implements CommandHandlerInterface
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
     * Applica l'impostazione.
     *
     * @param SetPullRequestAutoMergeCommand $command PR e stato voluto.
     *
     * @return PullRequest
     */
    public function handle(SetPullRequestAutoMergeCommand $command): PullRequest
    {
        $pullRequest = PullRequest::with('repository.installation')->findOrFail($command->pullRequestId);
        $repository = $pullRequest->repository;

        $this->github->setAutoMerge($repository, (string) $pullRequest->node_id, $repository->merge_method->value, $command->enabled);
        $pullRequest->update(['auto_merge_enabled' => $command->enabled]);

        return $pullRequest;
    }
}
