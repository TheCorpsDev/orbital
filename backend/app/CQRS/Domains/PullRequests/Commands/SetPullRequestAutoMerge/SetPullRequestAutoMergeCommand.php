<?php

namespace App\CQRS\Domains\PullRequests\Commands\SetPullRequestAutoMerge;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che attiva o disattiva l'auto-merge nativo di GitHub su una PR.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: dopo la chiamata a GitHub aggiorna una sola riga.
 */
#[WithoutTransaction]
#[CommandHandler(SetPullRequestAutoMergeCommandHandler::class)]
#[CommandValidator(SetPullRequestAutoMergeCommandValidator::class)]
readonly class SetPullRequestAutoMergeCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $pullRequestId Pull request.
     * @param bool $enabled Attiva o disattiva.
     */
    public function __construct(
        public int $pullRequestId,
        public bool $enabled,
    ) {}
}
