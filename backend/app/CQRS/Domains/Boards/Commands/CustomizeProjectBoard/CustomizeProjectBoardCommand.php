<?php

namespace App\CQRS\Domains\Boards\Commands\CustomizeProjectBoard;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che dà a un progetto colonne proprie, copiando quelle generali.
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(CustomizeProjectBoardCommandHandler::class)]
#[CommandValidator(CustomizeProjectBoardCommandValidator::class)]
readonly class CustomizeProjectBoardCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int|null $projectId Progetto.
     * @param int|null $areaId Area (al posto del progetto).
     */
    public function __construct(
        public ?int $projectId,
        public ?int $areaId = null,
    ) {}
}
