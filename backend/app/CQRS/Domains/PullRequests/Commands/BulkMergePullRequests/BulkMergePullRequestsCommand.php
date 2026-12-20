<?php

namespace App\CQRS\Domains\PullRequests\Commands\BulkMergePullRequests;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che mergia più pull request insieme (centro Dependabot, Panoramica).
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: ogni merge aggiorna la propria riga, e un rollback riaprirebbe PR già mergiate su GitHub.
 */
#[WithoutTransaction]
#[CommandHandler(BulkMergePullRequestsCommandHandler::class)]
readonly class BulkMergePullRequestsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int> $pullRequestIds Pull request da mergiare.
     * @param bool $deleteBranch Elimina i branch dopo il merge.
     */
    public function __construct(
        public array $pullRequestIds,
        public bool $deleteBranch = false,
    ) {}
}
