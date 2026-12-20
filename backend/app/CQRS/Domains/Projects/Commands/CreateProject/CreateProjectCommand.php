<?php

namespace App\CQRS\Domains\Projects\Commands\CreateProject;

use App\Enums\GroupColor;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che crea un progetto vuoto, a cui poi si assegnano i repository.
 */
#[BroadcastsChanges(RealtimeTopic::Projects, RealtimeTopic::Boards)]
#[CommandHandler(CreateProjectCommandHandler::class)]
readonly class CreateProjectCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $name Nome del progetto.
     * @param GroupColor|null $color Colore.
     * @param list<int> $groupIds Insiemi.
     * @param list<int> $repositoryIds Repository da spostare subito nel progetto.
     */
    public function __construct(
        public string $name,
        public ?GroupColor $color = null,
        public array $groupIds = [],
        public array $repositoryIds = [],
    ) {}
}
