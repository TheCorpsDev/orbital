<?php

namespace App\CQRS\Domains\Tasks\Commands\UpdateChecklistItem;

use App\Enums\RealtimeTopic;
use App\CQRS\Contracts\Attributes\BroadcastsChanges;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che spunta o rinomina una voce della checklist.
 */
#[BroadcastsChanges(RealtimeTopic::Tasks)]
#[CommandHandler(UpdateChecklistItemCommandHandler::class)]
readonly class UpdateChecklistItemCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $itemId Voce.
     * @param bool|null $done Spuntata o no; null per non cambiarla.
     * @param string|null $text Nuovo testo; null per non cambiarlo.
     */
    public function __construct(
        public int $itemId,
        public ?bool $done = null,
        public ?string $text = null,
    ) {}
}
