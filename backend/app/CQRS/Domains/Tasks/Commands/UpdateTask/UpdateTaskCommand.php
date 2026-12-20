<?php

namespace App\CQRS\Domains\Tasks\Commands\UpdateTask;

use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che modifica un task: si applicano solo le chiavi presenti in $changes.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(UpdateTaskCommandHandler::class)]
#[CommandValidator(UpdateTaskCommandValidator::class)]
readonly class UpdateTaskCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task da modificare.
     * @param array{project_id?: int, area_id?: int, title?: string, description?: string|null, status?: TaskStatus, priority?: TaskPriority, type?: TaskType, pull_request_id?: int|null, issue_id?: int|null, board_column_id?: int} $changes Modifiche.
     * @param bool $applyToGroup Applica titolo, descrizione, priorità e tipo anche alle altre copie del gruppo.
     */
    public function __construct(
        public int $taskId,
        public array $changes,
        public bool $applyToGroup = false,
    ) {}
}
