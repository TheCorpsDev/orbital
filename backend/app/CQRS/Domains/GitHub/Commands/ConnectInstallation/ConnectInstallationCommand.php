<?php

namespace App\CQRS\Domains\GitHub\Commands\ConnectInstallation;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;
use TheCorps\LaravelCqrs\Contracts\Attributes\Transactions\WithoutTransaction;

/**
 * Comando che registra un'installazione della GitHub App e ne sincronizza i repository.
 *
 * Senza transazione (#[WithoutTransaction]) attorno alle chiamate HTTP a GitHub: upsert idempotente dell'installazione; la sincronizzazione dei repository apre la propria transazione.
 */
#[WithoutTransaction]
#[CommandHandler(ConnectInstallationCommandHandler::class)]
readonly class ConnectInstallationCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $githubInstallationId Identificativo dell'installazione su GitHub (parametro installation_id del ritorno).
     */
    public function __construct(
        public int $githubInstallationId,
    ) {}
}
