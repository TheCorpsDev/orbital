<?php

namespace App\CQRS\Domains\Boards\Commands\DeleteColumn;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che elimina una colonna spostandone i task in un'altra colonna della stessa board.
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(DeleteColumnCommandHandler::class)]
#[CommandValidator(DeleteColumnCommandValidator::class)]
readonly class DeleteColumnCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $columnId Colonna da eliminare.
     * @param int $moveToColumnId Colonna che riceve i task.
     */
    public function __construct(
        public int $columnId,
        public int $moveToColumnId,
    ) {}
}
