<?php

namespace App\CQRS\Domains\Groups\Commands\CreateGroup;

use App\Enums\LabelIcon;
use App\Enums\GroupColor;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che crea un nuovo insieme in coda agli esistenti.
 */
#[CommandHandler(CreateGroupCommandHandler::class)]
#[CommandValidator(CreateGroupCommandValidator::class)]
readonly class CreateGroupCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param string $name Nome dell'insieme.
     * @param GroupColor $color Colore dell'insieme.
     * @param string|null $description Descrizione facoltativa (solo nella gestione dei tag).
     * @param LabelIcon $icon Icona dell'insieme.
     */
    public function __construct(
        public string $name,
        public GroupColor $color,
        public ?string $description = null,
        public LabelIcon $icon = LabelIcon::Tag,
    ) {}
}
