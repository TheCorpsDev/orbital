<?php

namespace App\CQRS\Domains\PullRequests\Commands\IgnoreDependabotVersion;

use App\Enums\UpdateType;
use App\Models\PullRequest;
use App\Support\GitHub\GitHubRepositoryClient;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Invia a Dependabot "ignore this major/minor version": Dependabot chiude la PR da solo.
 */
class IgnoreDependabotVersionCommandHandler implements CommandHandlerInterface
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
     * Invia i comandi.
     *
     * @param IgnoreDependabotVersionCommand $command PR di Dependabot.
     *
     * @return int Numero di PR aggiornate.
     */
    public function handle(IgnoreDependabotVersionCommand $command): int
    {
        foreach ($command->pullRequestIds as $id) {
            $pullRequest = PullRequest::with('repository.installation')->findOrFail($id);
            $scope = $pullRequest->update_type === UpdateType::Major ? 'major' : 'minor';
            $this->github->comment($pullRequest->repository, $pullRequest->number, "@dependabot ignore this {$scope} version");
        }

        return count($command->pullRequestIds);
    }
}
