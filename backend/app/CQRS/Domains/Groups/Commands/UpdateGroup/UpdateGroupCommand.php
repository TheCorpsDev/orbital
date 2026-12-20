<?php

namespace App\CQRS\Domains\Groups\Commands\UpdateGroup;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che modifica nome, colore o descrizione di un tag.
 */
#[CommandHandler(UpdateGroupCommandHandler::class)]
#[CommandValidator(UpdateGroupCommandValidator::class)]
readonly class UpdateGroupCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $groupId Insieme da modificare.
     * @param string|null $name Nuovo nome, null per non cambiarlo.
     * @param GroupColor|null $color Nuovo colore, null per non cambiarlo.
     * @param LabelIcon|null $icon Nuova icona, null per non cambiarla.
     * @param bool $changeDescription Se cambiare la descrizione.
     * @param string|null $description Nuova descrizione (null per toglierla).
     */
    public function __construct(
        public int $groupId,
        public ?string $name = null,
        public ?GroupColor $color = null,
        public ?LabelIcon $icon = null,
        public bool $changeDescription = false,
        public ?string $description = null,
    ) {}
}
