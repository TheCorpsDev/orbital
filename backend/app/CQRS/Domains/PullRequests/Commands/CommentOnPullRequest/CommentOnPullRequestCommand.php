<?php

namespace App\CQRS\Domains\PullRequests\Commands\CommentOnPullRequest;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che pubblica un commento su una pull request.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: dopo la chiamata a GitHub incrementa un contatore su una sola riga.
 */
#[WithoutTransaction]
#[CommandHandler(CommentOnPullRequestCommandHandler::class)]

readonly class CommentOnPullRequestCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $pullRequestId Pull request.
     * @param string $body Testo del commento.
     */
    public function __construct(
        public int $pullRequestId,
        public string $body,
    ) {}
}
