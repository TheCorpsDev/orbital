<?php

namespace App\CQRS\Domains\PullRequests\Commands\ClosePullRequest;

use App\Models\PullRequest;
use App\Enums\PullRequestState;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Chiude la PR su GitHub e in locale.
 */
class ClosePullRequestCommandHandler implements CommandHandlerInterface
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
     * Chiude la PR.
     *
     * @param ClosePullRequestCommand $command PR da chiudere.
     *
     * @return PullRequest
     */
    public function handle(ClosePullRequestCommand $command): PullRequest
    {
        $pullRequest = PullRequest::with('repository.installation')->findOrFail($command->pullRequestId);
        $this->github->closePullRequest($pullRequest->repository, $pullRequest->number);
        $pullRequest->update(['state' => PullRequestState::Closed, 'closed_at' => now()]);

        return $pullRequest;
    }
}
