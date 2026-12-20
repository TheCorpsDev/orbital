<?php

namespace App\CQRS\Domains\Boards\Commands\UpdateColumn;

use App\Enums\GroupColor;
use App\Enums\TaskStatus;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che rinomina una colonna o ne cambia il significato (e lo stato dei suoi task).
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(UpdateColumnCommandHandler::class)]

readonly class UpdateColumnCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $columnId Colonna.
     * @param string|null $name Nuovo nome, null per non cambiarlo.
     * @param TaskStatus|null $category Nuovo significato, null per non cambiarlo.
     * @param GroupColor|null $color Nuovo colore, null per non cambiarlo.
     * @param bool $autoColor Se true torna al colore del significato.
     */
    public function __construct(
        public int $columnId,
        public ?string $name = null,
        public ?TaskStatus $category = null,
        public ?GroupColor $color = null,
        public bool $autoColor = false,
    ) {}
}
