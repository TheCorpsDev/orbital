<?php

namespace App\CQRS\Domains\Sync\Commands\SyncRepositoryActivity;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che scarica da GitHub PR aperte, esecuzioni Actions, issue, ultima release e
 * avvisi di sicurezza di un repository.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: legge da GitHub fuori transazione e apre transazioni brevi solo attorno alle scritture.
 */
#[WithoutTransaction]
#[CommandHandler(SyncRepositoryActivityCommandHandler::class)]
readonly class SyncRepositoryActivityCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $repositoryId Repository da sincronizzare.
     */
    public function __construct(
        public int $repositoryId,
    ) {}
}
