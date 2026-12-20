<?php

namespace App\CQRS\Domains\Tasks\Commands\CreateTask;

use App\Enums\TaskType;
use App\Enums\TaskStatus;
use App\Enums\TaskPriority;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che crea un task, anche a partire da una PR, una issue o un errore della CI.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(CreateTaskCommandHandler::class)]
#[CommandValidator(CreateTaskCommandValidator::class)]
readonly class CreateTaskCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $projectId Progetto (null per un task di un'area).
     * @param string $title Titolo.
     * @param string|null $description Descrizione.
     * @param TaskStatus $status Colonna.
     * @param TaskPriority $priority Priorità.
     * @param TaskType $type Tipo (fix o feature).
     * @param int|null $pullRequestId PR collegata.
     * @param int|null $issueId Issue collegata.
     * @param list<string> $checklist Voci iniziali della checklist.
     * @param int|null $boardColumnId Colonna della board; se nulla si usa quella del significato $status.
     * @param int|null $areaId Area, al posto del progetto.
     * @param int|null $groupId Gruppo delle copie create per più progetti.
     */
    public function __construct(
        public ?int $projectId,
        public string $title,
        public ?string $description = null,
        public TaskStatus $status = TaskStatus::Todo,
        public TaskPriority $priority = TaskPriority::Medium,
        public TaskType $type = TaskType::Fix,
        public ?int $pullRequestId = null,
        public ?int $issueId = null,
        public array $checklist = [],
        public ?int $boardColumnId = null,
        public ?int $areaId = null,
        public ?int $groupId = null,
    ) {}
}
