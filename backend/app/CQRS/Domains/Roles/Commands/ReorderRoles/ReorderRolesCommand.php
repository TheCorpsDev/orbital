<?php

namespace App\CQRS\Domains\Roles\Commands\ReorderRoles;

use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandHandler;
use TheCorps\LaravelCqrs\Contracts\Attributes\Commands\CommandValidator;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandInterface;

/**
 * Comando che salva il nuovo ordine dei ruoli dei repository (trascinamento in Impostazioni).
 */
#[CommandHandler(ReorderRolesCommandHandler::class)]
#[CommandValidator(ReorderRolesCommandValidator::class)]
readonly class ReorderRolesCommand implements CommandInterface
{
    /**
     * Crea una nuova istanza.
     *
     * @param list<int> $roleIds Tutti i ruoli nel nuovo ordine.
     */
    public function __construct(
        public array $roleIds,
    ) {}
}
