<?php

namespace App\CQRS\Domains\Boards\Commands\DeleteArea;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che elimina un'area con le sue colonne e i suoi task.
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(DeleteAreaCommandHandler::class)]
#[CommandValidator(DeleteAreaCommandValidator::class)]
readonly class DeleteAreaCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $areaId Area da eliminare.
     */
    public function __construct(
        public int $areaId,
    ) {}
}
