<?php

namespace App\CQRS\Domains\Tasks\Commands\DeleteTask;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che elimina un task con checklist e cronologia.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(DeleteTaskCommandHandler::class)]
readonly class DeleteTaskCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task da eliminare.
     */
    public function __construct(
        public int $taskId,
    ) {}
}
