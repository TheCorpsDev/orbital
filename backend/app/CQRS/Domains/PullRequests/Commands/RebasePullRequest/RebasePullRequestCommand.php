<?php

namespace App\CQRS\Domains\PullRequests\Commands\RebasePullRequest;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che riallinea una PR alla base: "@dependabot rebase" per Dependabot, update-branch per le altre.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: chiama GitHub, senza scritture.
 */
#[WithoutTransaction]
#[CommandHandler(RebasePullRequestCommandHandler::class)]

readonly class RebasePullRequestCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int> $pullRequestIds Pull request da riallineare.
     */
    public function __construct(
        public array $pullRequestIds,
    ) {}
}
