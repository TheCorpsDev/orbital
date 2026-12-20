<?php

namespace App\CQRS\Domains\Roles\Commands\UpdateRole;

use App\Models\RepositoryRole;
use TheCorps\LaravelCqrs\Contracts\Interfaces\Commands\CommandHandlerInterface;

/**
 * Applica nome, aspetto, descrizione e ruolo principale.
 */
class UpdateRoleCommandHandler implements CommandHandlerInterface
{
    /**
     * Esegue il comando.
     *
     * @param UpdateRoleCommand $command Modifiche.
     *
     * @return RepositoryRole
     */
    public function handle(UpdateRoleCommand $command): RepositoryRole
    {
        $role = RepositoryRole::findOrFail($command->roleId);

        $role->fill(array_filter([
            'name' => $command->name,
            'color' => $command->color,
            'icon' => $command->icon,
        ], fn ($value) => $value !== null))->save();

        if ($command->changeDescription) {
            $role->update(['description' => $command->description]);
        }

        if ($command->makeMain) {
            RepositoryRole::query()->where('is_main', true)->update(['is_main' => false]);
            $role->update(['is_main' => true]);
        }

        return $role->loadCount('repositories');
    }
}
