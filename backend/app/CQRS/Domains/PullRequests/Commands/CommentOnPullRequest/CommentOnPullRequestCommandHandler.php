<?php

namespace App\CQRS\Domains\PullRequests\Commands\CommentOnPullRequest;

use App\Models\PullRequest;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Pubblica il commento e aggiorna il contatore locale.
 */
class CommentOnPullRequestCommandHandler implements CommandHandlerInterface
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
     * Pubblica il commento.
     *
     * @param CommentOnPullRequestCommand $command PR e testo.
     *
     * @return array<string, mixed> Commento creato su GitHub.
     */
    public function handle(CommentOnPullRequestCommand $command): array
    {
        $pullRequest = PullRequest::with('repository.installation')->findOrFail($command->pullRequestId);
        $comment = $this->github->comment($pullRequest->repository, $pullRequest->number, $command->body);
        $pullRequest->increment('comments_count');

        return $comment;
    }
}
