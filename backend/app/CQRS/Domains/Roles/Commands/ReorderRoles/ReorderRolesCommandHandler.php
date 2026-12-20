<?php

namespace App\CQRS\Domains\Roles\Commands\ReorderRoles;

use App\Models\RepositoryRole;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Assegna a ogni ruolo la posizione ricevuta.
 */
class ReorderRolesCommandHandler implements CommandHandlerInterface
{
    /**
     * Salva l'ordine.
     *
     * @param ReorderRolesCommand $command Nuovo ordine.
     *
     * @return void
     */
    public function handle(ReorderRolesCommand $command): void
    {
        foreach ($command->roleIds as $position => $roleId) {
            RepositoryRole::query()->whereKey($roleId)->update(['position' => $position]);
        }
    }
}
