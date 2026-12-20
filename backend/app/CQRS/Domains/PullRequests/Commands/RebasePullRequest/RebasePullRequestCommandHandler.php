<?php

namespace App\CQRS\Domains\PullRequests\Commands\RebasePullRequest;

use App\Support\GitHub\GitHubRepositoryClient;
use App\CQRS\Domains\PullRequests\Support\EnsureOpenPullRequest;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Chiede il rebase delle PR aperte; le altre vengono saltate.
 */
class RebasePullRequestCommandHandler implements CommandHandlerInterface
{
    /** Comando che fa ricreare a Dependabot il branch sulla base aggiornata. */
    private const string DEPENDABOT_REBASE = '@dependabot rebase';

    /**
     * Crea una nuova istanza.
     *
     * @param GitHubRepositoryClient $github Client dei repository.
     */
    public function __construct(
        private GitHubRepositoryClient $github,
    ) {}

    /**
     * Esegue le richieste.
     *
     * @param RebasePullRequestCommand $command PR da riallineare.
     *
     * @return int Numero di PR riallineate.
     */
    public function handle(RebasePullRequestCommand $command): int
    {
        $count = 0;

        foreach ($command->pullRequestIds as $id) {
            $pullRequest = EnsureOpenPullRequest::check($id)->load('repository.installation');

            $pullRequest->is_dependabot
                ? $this->github->comment($pullRequest->repository, $pullRequest->number, self::DEPENDABOT_REBASE)
                : $this->github->updateBranch($pullRequest->repository, $pullRequest->number);
            $count++;
        }

        return $count;
    }
}
