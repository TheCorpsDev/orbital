<?php

namespace App\CQRS\Domains\Boards\Commands\ResetProjectBoard;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che riporta un progetto alle colonne generali, spostando i task per significato.
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(ResetProjectBoardCommandHandler::class)]
#[CommandValidator(ResetProjectBoardCommandValidator::class)]
readonly class ResetProjectBoardCommand implements CommandInterface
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
