<?php

namespace App\CQRS\Domains\Boards\Commands\RenameBoard;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che rinomina la board generale o quella di un progetto.
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(RenameBoardCommandHandler::class)]

readonly class RenameBoardCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $projectId Progetto, null per la board generale.
     * @param string $name Nuovo nome (vuoto per tornare al predefinito).
     * @param int|null $areaId Area da rinominare; null se progetto o generale.
     */
    public function __construct(
        public ?int $projectId,
        public string $name,
        public ?int $areaId = null,
    ) {}
}
