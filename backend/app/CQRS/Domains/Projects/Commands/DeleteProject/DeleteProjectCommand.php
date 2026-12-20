<?php

namespace App\CQRS\Domains\Projects\Commands\DeleteProject;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che elimina un progetto vuoto (senza repository) con la sua board e i suoi task.
 */
#[BroadcastsChanges(RealtimeTopic::Projects, RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(DeleteProjectCommandHandler::class)]
#[CommandValidator(DeleteProjectCommandValidator::class)]
readonly class DeleteProjectCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $projectId Progetto da eliminare.
     */
    public function __construct(
        public int $projectId,
    ) {}
}
