<?php

namespace App\CQRS\Domains\Roles\Commands\CreateRole;

use App\Models\RepositoryRole;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Crea il ruolo in fondo all'elenco.
 */
class CreateRoleCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param CreateRoleCommand $command Dati del ruolo.
     *
     * @return RepositoryRole
     */
    public function handle(CreateRoleCommand $command): RepositoryRole
    {
        return RepositoryRole::create([
            'name' => $command->name,
            'color' => $command->color,
            'icon' => $command->icon,
            'description' => $command->description,
            'position' => (int) RepositoryRole::query()->max('position') + 1,
        ])->loadCount('repositories');
    }
}
