<?php

namespace App\CQRS\Domains\Tasks\Commands\ReorderChecklist;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che salva il nuovo ordine delle voci della checklist (trascinamento).
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(ReorderChecklistCommandHandler::class)]
#[CommandValidator(ReorderChecklistCommandValidator::class)]
readonly class ReorderChecklistCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $taskId Task.
     * @param list<int> $itemIds Tutte le voci del task nel nuovo ordine.
     */
    public function __construct(
        public int $taskId,
        public array $itemIds,
    ) {}
}
