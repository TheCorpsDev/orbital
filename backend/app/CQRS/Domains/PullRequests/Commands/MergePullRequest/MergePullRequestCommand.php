<?php

namespace App\CQRS\Domains\PullRequests\Commands\MergePullRequest;

use App\Enums\MergeMethod;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che mergia una pull request con il metodo scelto o quello del progetto.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: dopo il merge su GitHub aggiorna una sola riga.
 */
#[WithoutTransaction]
#[CommandHandler(MergePullRequestCommandHandler::class)]
#[CommandValidator(MergePullRequestCommandValidator::class)]
readonly class MergePullRequestCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $pullRequestId Pull request da mergiare.
     * @param MergeMethod|null $method Metodo; null usa quello predefinito del progetto.
     * @param bool $deleteBranch Elimina il branch dopo il merge.
     */
    public function __construct(
        public int $pullRequestId,
        public ?MergeMethod $method = null,
        public bool $deleteBranch = false,
    ) {}
}
