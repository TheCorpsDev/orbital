<?php

namespace App\CQRS\Domains\Boards\Commands\ReorderColumns;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che salva il nuovo ordine delle colonne di una board.
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(ReorderColumnsCommandHandler::class)]
#[CommandValidator(ReorderColumnsCommandValidator::class)]
readonly class ReorderColumnsCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $projectId Progetto, null per la board generale.
     * @param list<int> $columnIds Tutte le colonne della board nel nuovo ordine.
     * @param int|null $areaId Area; null se progetto o generale.
     */
    public function __construct(
        public ?int $projectId,
        public array $columnIds,
        public ?int $areaId = null,
    ) {}
}
