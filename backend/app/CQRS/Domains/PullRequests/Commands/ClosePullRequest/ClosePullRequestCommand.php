<?php

namespace App\CQRS\Domains\PullRequests\Commands\ClosePullRequest;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che chiude una pull request senza mergiarla.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: dopo la chiamata a GitHub aggiorna una sola riga.
 */
#[WithoutTransaction]
#[CommandHandler(ClosePullRequestCommandHandler::class)]
#[CommandValidator(ClosePullRequestCommandValidator::class)]
readonly class ClosePullRequestCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $pullRequestId Pull request da chiudere.
     */
    public function __construct(
        public int $pullRequestId,
    ) {}
}
