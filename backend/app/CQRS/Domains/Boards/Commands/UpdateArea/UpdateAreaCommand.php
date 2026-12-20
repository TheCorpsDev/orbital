<?php

namespace App\CQRS\Domains\Boards\Commands\UpdateArea;

use App\Enums\GroupColor;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che rinomina un'area o ne cambia il colore.
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(UpdateAreaCommandHandler::class)]
readonly class UpdateAreaCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $areaId Area.
     * @param string|null $name Nuovo nome, null per non cambiarlo.
     * @param bool $changeColor Se cambiare il colore.
     * @param GroupColor|null $color Nuovo colore.
     */
    public function __construct(
        public int $areaId,
        public ?string $name = null,
        public bool $changeColor = false,
        public ?GroupColor $color = null,
    ) {}
}
