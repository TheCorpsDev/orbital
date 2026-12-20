<?php

namespace App\CQRS\Domains\Roles\Commands\CreateRole;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che crea un ruolo per i repository.
 */
#[CommandHandler(CreateRoleCommandHandler::class)]
#[CommandValidator(CreateRoleCommandValidator::class)]
readonly class CreateRoleCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $name Nome del ruolo.
     * @param GroupColor $color Colore della tessera.
     * @param LabelIcon $icon Icona della tessera.
     * @param string|null $description Descrizione facoltativa.
     */
    public function __construct(
        public string $name,
        public GroupColor $color = GroupColor::Gray,
        public LabelIcon $icon = LabelIcon::Layers,
        public ?string $description = null,
    ) {}
}
