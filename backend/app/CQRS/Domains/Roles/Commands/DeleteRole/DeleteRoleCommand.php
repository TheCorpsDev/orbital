<?php

namespace App\CQRS\Domains\Roles\Commands\DeleteRole;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che elimina un ruolo, spostando i suoi repository su un altro.
 */
#[CommandHandler(DeleteRoleCommandHandler::class)]
#[CommandValidator(DeleteRoleCommandValidator::class)]
readonly class DeleteRoleCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param int $roleId Ruolo da eliminare.
     * @param int|null $moveTo Ruolo che riceve i repository (obbligatorio se il ruolo è in uso).
     */
    public function __construct(
        public int $roleId,
        public ?int $moveTo = null,
    ) {}
}
