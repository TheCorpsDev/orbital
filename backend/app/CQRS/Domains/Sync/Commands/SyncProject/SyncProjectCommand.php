<?php

namespace App\CQRS\Domains\Sync\Commands\SyncProject;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Sincronizza subito tutti i repository di un progetto.
 */
#[CommandHandler(SyncProjectCommandHandler::class)]
readonly class SyncProjectCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $projectId Progetto da sincronizzare.
     */
    public function __construct(
        public int $projectId,
    ) {}
}
