<?php

namespace App\CQRS\Domains\GitHub\Commands\SyncInstallationRepositories;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che allinea i repository salvati con quelli accessibili all'installazione.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: legge da GitHub fuori transazione e apre la transazione solo attorno alle scritture.
 */
#[WithoutTransaction]
#[CommandHandler(SyncInstallationRepositoriesCommandHandler::class)]
readonly class SyncInstallationRepositoriesCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $installationId Identificativo locale dell'installazione.
     */
    public function __construct(
        public int $installationId,
    ) {}
}
