<?php

namespace App\CQRS\Domains\Boards\Commands\CreateArea;

use App\Enums\GroupColor;
use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che crea un'area: una board senza repository (es. VPS).
 */
#[BroadcastsChanges(RealtimeTopic::Boards, RealtimeTopic::Tasks)]
#[CommandHandler(CreateAreaCommandHandler::class)]
readonly class CreateAreaCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $name Nome dell'area.
     * @param GroupColor|null $color Colore.
     */
    public function __construct(
        public string $name,
        public ?GroupColor $color = null,
    ) {}
}
