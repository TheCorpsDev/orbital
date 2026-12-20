<?php

namespace App\CQRS\Domains\PullRequests\Commands\MergePullRequest;

use App\Models\PullRequest;
use App\Enums\PullRequestState;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Mergia la PR su GitHub e aggiorna subito lo stato locale.
 */
class MergePullRequestCommandHandler implements CommandHandlerInterface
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
     * Esegue il merge.
     *
     * @param MergePullRequestCommand $command PR e opzioni.
     *
     * @return PullRequest
     */
    public function handle(MergePullRequestCommand $command): PullRequest
    {
        $pullRequest = PullRequest::with('repository.installation')->findOrFail($command->pullRequestId);
        $repository = $pullRequest->repository;
        $method = $command->method ?? $repository->merge_method;

        $this->github->merge($repository, $pullRequest->number, $method->value, $pullRequest->head_sha);

        // Si elimina solo il branch del repository stesso: in una PR da fork il nome indica un branch altrui.
        if ($command->deleteBranch && $pullRequest->head_repo === $repository->full_name) {
            $this->github->deleteBranch($repository, $pullRequest->head_ref);
        }

        $pullRequest->update(['state' => PullRequestState::Merged, 'merged_at' => now(), 'closed_at' => now()]);

        return $pullRequest;
    }
}
