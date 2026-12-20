<?php

namespace App\CQRS\Domains\Roles\Commands\UpdateRole;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che modifica nome, aspetto e descrizione di un ruolo o lo rende quello principale.
 */
#[CommandHandler(UpdateRoleCommandHandler::class)]
#[CommandValidator(UpdateRoleCommandValidator::class)]
readonly class UpdateRoleCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $roleId Ruolo.
     * @param string|null $name Nuovo nome, null per non cambiarlo.
     * @param GroupColor|null $color Nuovo colore, null per non cambiarlo.
     * @param LabelIcon|null $icon Nuova icona, null per non cambiarla.
     * @param bool $changeDescription Se cambiare la descrizione.
     * @param string|null $description Nuova descrizione (null per toglierla).
     * @param bool $makeMain Se renderlo il ruolo principale (quello del repository di riferimento del progetto).
     */
    public function __construct(
        public int $roleId,
        public ?string $name = null,
        public ?GroupColor $color = null,
        public ?LabelIcon $icon = null,
        public bool $changeDescription = false,
        public ?string $description = null,
        public bool $makeMain = false,
    ) {}
}
