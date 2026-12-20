<?php

namespace App\CQRS\Domains\Tasks\Commands\CreateTaskGroup;

use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che crea lo stesso task in più progetti: una copia per progetto, unite in un gruppo.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(CreateTaskGroupCommandHandler::class)]
readonly class CreateTaskGroupCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int> $projectIds Progetti (almeno due).
     * @param string $title Titolo.
     * @param string|null $description Descrizione.
     * @param TaskStatus $status Significato della colonna iniziale.
     * @param TaskPriority $priority Priorità.
     * @param TaskType $type Tipo (fix o feature).
     * @param list<string> $checklist Voci della checklist, copiate in ogni task.
     * @param int|null $boardColumnId Colonna scelta (ogni copia va nella colonna equivalente della sua board).
     */
    public function __construct(
        public array $projectIds,
        public string $title,
        public ?string $description = null,
        public TaskStatus $status = TaskStatus::Todo,
        public TaskPriority $priority = TaskPriority::Medium,
        public TaskType $type = TaskType::Fix,
        public array $checklist = [],
        public ?int $boardColumnId = null,
    ) {}
}
